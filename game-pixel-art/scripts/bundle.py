"""Build one HTML file with esbuild. Use --light to keep CDN imports and readable code."""
import argparse
import base64
import json
import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import unquote_plus


def find_package(name, folder):
    for root in (folder, Path.cwd()):
        for parent in (root, *root.parents):
            path = parent / "node_modules" / name
            if path.is_dir():
                return path


def notice(folder):
    for name in ("LICENSE", "LICENSE.md", "LICENSE.txt", "OFL.txt"):
        path = folder / name
        if path.is_file():
            return path.read_text("utf8").replace("*/", "* /")
    raise SystemExit(f"Missing license in {folder}. Check the package contents.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--light", action="store_true")
    args = parser.parse_args()
    src = args.html.resolve()
    if src == args.output.resolve():
        parser.error("Choose a different output path to preserve the source HTML.")
    html = src.read_text("utf8")
    tag = re.search(r'<script\s+type="module"\s+src="([^"]+)"\s*></script>', html)
    imports = re.search(r'<script type="importmap">(.*?)</script>\s*', html, re.S)
    if not tag or not imports:
        parser.error("Expected the template module script and Three.js import map.")
    url = json.loads(imports[1])["imports"]["three"]
    esbuild = find_package("esbuild", src.parent)
    three = find_package("three", src.parent)
    if esbuild and shutil.which("node"):
        cmd = ["node", str(esbuild / "bin/esbuild")]
        # Some platforms replace the JS launcher with a native executable.
        with (esbuild / "bin/esbuild").open("rb") as stream:
            if stream.read(2) != b"#!":
                cmd = cmd[1:]
    elif shutil.which("esbuild"):
        cmd = [shutil.which("esbuild")]
    else:
        parser.error("Missing esbuild. Run npm install esbuild three@0.170.0 in the project.")
    flags = ["--bundle", "--format=esm", "--target=es2022", "--charset=utf8", "--log-level=warning"]
    if args.light:
        flags += ["--external:three"]
    else:
        if not three:
            parser.error("Install three@0.170.0 in the project for offline builds.")
        flags += [f"--alias:three={three / 'build/three.module.js'}", "--minify", "--legal-comments=inline"]
    result = subprocess.run([*cmd, str(src.parent / tag[1]), *flags], capture_output=True, encoding="utf8")
    if result.returncode:
        raise SystemExit(result.stderr)
    js = result.stdout
    html = html.replace(imports[0], "")
    if args.light:
        js = re.sub(r'from\s*"three"', f'from "{url}"', js)
    else:
        def font_link(match):
            css = []
            for family in re.findall(r'family=([^:&"]+)', match[0]):
                name = unquote_plus(family)
                if not re.fullmatch(r"[\w -]+", name):
                    parser.error(f"Unsupported font name {name!r}")
                slug = name.lower().replace(" ", "-")
                package = find_package("@fontsource/" + slug, src.parent)
                file = package and package / f"files/{slug}-latin-400-normal.woff2"
                if not file or not file.is_file():
                    print(f"Using fallback for {name}. To embed it, install @fontsource/{slug}.")
                    continue
                data = base64.b64encode(file.read_bytes()).decode()
                css.append(f"/* {notice(package)} */\n@font-face{{font-family:'{name}';"
                           f"src:url(data:font/woff2;base64,{data})}}")
            return "<style>\n" + "\n".join(css) + "</style>"
        html = re.sub(r"<link[^>]+fonts\.googleapis[^>]*>", font_link, html)
        js = "/* " + notice(three) + " */\n" + js
    inline = '<script type="module">\n' + js.replace("</script", r"<\/script") + "\n</script>"
    args.output.write_text(html.replace(tag[0], inline), encoding="utf8")
    print(f"{args.output} ({args.output.stat().st_size // 1024} KiB)")


if __name__ == "__main__":
    main()
