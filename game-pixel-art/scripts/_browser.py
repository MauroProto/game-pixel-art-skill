"""Local preview and Chromium session shared by the test and capture commands.

Only one session runs per user at a time. Others wait, so parallel commands cannot exhaust the machine.
"""
import asyncio
import base64
import functools
import http.server
import os
import re
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import unquote_plus, urlsplit

from playwright.async_api import async_playwright

ARGS = ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]
GPU = ["--enable-gpu"]
SOFTWARE = ["--use-gl=angle", "--use-angle=swiftshader"]
RENDERER = """() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return '';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
}"""
TIMEOUT = 180
MAX_WAIT = 900
# SwiftShader uses every core by default. Leave half for the rest of the computer.
THREADS = max(1, (os.cpu_count() or 2) // 2)


class GameError(Exception):
    pass


def add_options(parser):
    parser.add_argument("--software", action="store_true", help="skip the GPU, for example with a faulty driver")
    parser.add_argument("--timeout", type=float, default=TIMEOUT, metavar="SECONDS",
                        help="close the browser after this long (default %(default)s)")


def try_lock(file):
    """Take the browser slot. The system releases it if this process dies."""
    try:
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(file.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(file, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return True
    except OSError:
        return False


def modules(folder):
    for start in (Path(folder).resolve(), Path.cwd()):
        for parent in (start, *start.parents):
            if (parent / "node_modules/three").is_dir():
                return parent / "node_modules"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(html):
    html = Path(html).resolve(strict=True)
    root = html.parent
    for script in html.parent.glob("*.js"):
        for path in re.findall(r"""from\s*['"]((?:\.\./)+)""", script.read_text("utf8")):
            folder = (html.parent / path).resolve()
            if folder in root.parents:
                root = folder
    handler = functools.partial(QuietHandler, directory=str(root))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}/{html.relative_to(root).as_posix()}"


class GamePage:
    def __init__(self, html, size=(1280, 720), touch=False, live=False, offline=False,
                 software=False, timeout=TIMEOUT):
        self.html, self.size, self.touch = html, size, touch
        self.live, self.offline = live, offline
        self.software, self.timeout, self.expired = software, timeout, False
        self.errors, self.external = [], []
        self.local = modules(Path(html).parent)

    async def route(self, route):
        url = route.request.url
        parts = urlsplit(url)
        if parts.netloc == self.origin:
            return await route.continue_()
        self.external.append(url)
        if self.offline:
            return await route.abort()
        if self.local and parts.hostname == "cdn.jsdelivr.net":
            match = re.fullmatch(r"/npm/three@0\.170\.0/build/(three\.module(?:\.min)?\.js)", parts.path)
            if match:
                path = self.local / "three/build" / match[1]
                if path.is_file():
                    return await route.fulfill(path=str(path), content_type="text/javascript",
                                               headers={"access-control-allow-origin": "*"})
        if self.local and parts.hostname == "fonts.googleapis.com":
            css = []
            for family in re.findall(r"family=([^:&]+)", parts.query):
                name = unquote_plus(family)
                if not re.fullmatch(r"[\w -]+", name):
                    continue
                slug = name.lower().replace(" ", "-")
                font = self.local / f"@fontsource/{slug}/files/{slug}-latin-400-normal.woff2"
                if font.is_file():
                    data = base64.b64encode(font.read_bytes()).decode()
                    css.append(f"@font-face{{font-family:'{name}';src:url(data:font/woff2;base64,{data})}}")
            return await route.fulfill(body="".join(css), content_type="text/css")
        return await route.continue_()

    async def wait_turn(self):
        self.lock = open(Path(tempfile.gettempdir()) / f"game-pixel-art-{getattr(os, 'getuid', int)()}.lock", "a")
        start = time.monotonic()
        while not try_lock(self.lock):
            if time.monotonic() - start > MAX_WAIT:
                raise GameError("Another test or capture is still running. Close it and try again.")
            if not self.waiting:
                print("Waiting for another test or capture to finish.", flush=True)
                self.waiting = True
            await asyncio.sleep(.5)

    def expire(self, task):
        self.expired = True
        # The interrupted call fails when the browser closes. The timeout message is enough.
        asyncio.get_running_loop().set_exception_handler(lambda loop, context: None)
        task.cancel()

    async def launch(self):
        # SwiftShader reads its settings from the directory where the browser starts.
        self.folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        Path(self.folder.name, "SwiftShader.ini").write_text(f"[Processor]\nThreadCount={THREADS}\n")
        previous = os.getcwd()
        os.chdir(self.folder.name)
        try:
            self.pw = await async_playwright().start()
        finally:
            os.chdir(previous)
        for mode in ([SOFTWARE] if self.software else [GPU, SOFTWARE]):
            self.browser = await self.pw.chromium.launch(args=mode + ARGS)
            page = await self.browser.new_page()
            name = await page.evaluate(RENDERER)
            await page.close()
            if name:
                break
            await self.browser.close()
        else:
            raise GameError("WebGL 2 is unavailable with the GPU and with software rendering.")
        if re.search("swiftshader|llvmpipe|basic render", name, re.I):
            print(f"Rendering without a GPU on up to {THREADS} CPU threads. Expect slower runs.", flush=True)

    async def __aenter__(self):
        self.waiting = False
        try:
            await self.wait_turn()
            self.timer = asyncio.get_running_loop().call_later(self.timeout, self.expire, asyncio.current_task())
            self.server, url = serve(self.html)
            self.origin = urlsplit(url).netloc
            await self.launch()
            self.pg = await self.browser.new_page(viewport=dict(width=self.size[0], height=self.size[1]),
                                                  has_touch=self.touch, is_mobile=self.touch)
            self.pg.set_default_timeout(self.timeout * 1000)
            self.pg.on("pageerror", lambda error: self.errors.append(str(error)))
            self.pg.on("console", lambda msg: self.errors.append(msg.text[:900])
                       if msg.type == "error" and "favicon" not in msg.text else None)
            await self.pg.route(re.compile("^https?://"), self.route)
            if not self.live:
                await self.pg.add_init_script("window.__manual=1;")
            await self.pg.goto(url, wait_until="domcontentloaded")
            self.ready = False
            for _ in range(250):
                if await self.pg.evaluate("!!window.__game"):
                    self.ready = not await self.js("__game.error || 0")
                    break
                if self.errors:
                    break
                await asyncio.sleep(.1)
            return self
        except BaseException:
            await self.__aexit__()
            raise

    async def js(self, code):
        try:
            return await self.pg.evaluate("""code => {
                const r = (0, eval)(code);
                return r && typeof r === 'object' ? JSON.parse(JSON.stringify(r)) : r;
            }""", code)
        except Exception as exc:
            raise GameError(str(exc)[:700]) from None

    async def __aexit__(self, *args):
        if hasattr(self, "timer"):
            self.timer.cancel()
        try:
            if hasattr(self, "browser"):
                await asyncio.wait_for(self.browser.close(), 15)
        except Exception as error:
            print(f"The browser did not close cleanly. {type(error).__name__}", flush=True)
        finally:
            try:
                if hasattr(self, "pw"):
                    await self.pw.stop()
            finally:
                if hasattr(self, "server"):
                    self.server.shutdown()
                    self.server.server_close()
                if hasattr(self, "folder"):
                    self.folder.cleanup()
                self.lock.close()
        if self.expired:
            raise GameError(f"Stopped after {self.timeout:g} seconds. Look for an endless loop, "
                            "or raise --timeout on a slow computer.")
