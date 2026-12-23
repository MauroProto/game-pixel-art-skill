"""Save one PNG or a contact sheet. Each optional JavaScript step produces a frame."""
import argparse
import asyncio
import io
from PIL import Image
from _browser import GamePage, GameError, add_options


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html")
    parser.add_argument("output")
    parser.add_argument("steps", nargs="*", help="JavaScript evaluated before each capture")
    parser.add_argument("--size", default="1280x720")
    parser.add_argument("--touch", action="store_true")
    parser.add_argument("--live", type=float, default=0, metavar="SECONDS")
    parser.add_argument("--zoom", help="x,y,width,height at 2x magnification")
    add_options(parser)
    args = parser.parse_intermixed_args()
    size = tuple(map(int, args.size.split("x")))
    frames = []
    async with GamePage(args.html, size, args.touch, bool(args.live),
                        software=args.software, timeout=args.timeout + args.live) as page:
        if not page.ready:
            raise GameError("Game failed to start. " + " ".join(page.errors))
        if args.live:
            await asyncio.sleep(args.live)
        for step in args.steps or ["0"]:
            await page.js(step)
            await asyncio.sleep(.2)
            frame = Image.open(io.BytesIO(await page.pg.screenshot())).convert("RGB")
            if args.zoom:
                x, y, w, h = map(int, args.zoom.split(","))
                frame = frame.crop((x, y, x + w, y + h)).resize((2*w, 2*h), Image.Resampling.NEAREST)
            frames.append(frame)
    w, h = frames[0].size
    cols = min(2 if w >= h else 4, len(frames))
    sheet = Image.new("RGB", (w*cols, h*((len(frames)+cols-1)//cols)))
    for i, frame in enumerate(frames):
        sheet.paste(frame, ((i % cols)*w, (i//cols)*h))
    sheet.save(args.output)
    print(args.output, sheet.size)
    if page.errors:
        raise GameError("\n".join(dict.fromkeys(page.errors)))


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except GameError as error:
        raise SystemExit(str(error))
