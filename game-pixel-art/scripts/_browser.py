"""Local preview and Chromium session shared by the test and capture commands."""
import asyncio
import base64
import functools
import http.server
import re
import threading
from pathlib import Path
from urllib.parse import unquote_plus, urlsplit

from playwright.async_api import async_playwright

ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]


class GameError(Exception):
    pass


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
    def __init__(self, html, size=(1280, 720), touch=False, live=False, offline=False):
        self.html, self.size, self.touch = html, size, touch
        self.live, self.offline = live, offline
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

    async def __aenter__(self):
        self.server, url = serve(self.html)
        self.origin = urlsplit(url).netloc
        try:
            self.pw = await async_playwright().start()
            self.browser = await self.pw.chromium.launch(args=ARGS)
            self.pg = await self.browser.new_page(viewport=dict(width=self.size[0], height=self.size[1]),
                                                  has_touch=self.touch, is_mobile=self.touch)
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
        if hasattr(self, "browser"):
            await self.browser.close()
        if hasattr(self, "pw"):
            await self.pw.stop()
        self.server.shutdown()
        self.server.server_close()
