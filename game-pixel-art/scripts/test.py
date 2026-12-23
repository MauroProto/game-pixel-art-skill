"""Exercise the game loop, test bots, rendering and emulated touch controls."""
import argparse
import asyncio
import io
import math
from PIL import Image
from _browser import GamePage, GameError, add_options


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html")
    parser.add_argument("--limit", type=int, default=400, help="simulation seconds per attempt")
    parser.add_argument("--no-loss", action="store_true", help="skip intentional loss for games without defeat")
    parser.add_argument("--offline", action="store_true", help="block and report external requests")
    add_options(parser)
    args = parser.parse_args()
    options = dict(offline=args.offline, software=args.software, timeout=args.timeout)
    failures, warnings = [], []

    def check(ok, message, critical=True):
        print("  OK  " if ok else " FAIL " if critical else " WARN ", message, flush=True)
        if not ok:
            (failures if critical else warnings).append(message)

    async with GamePage(args.html, (960, 540), **options) as page:
        js = page.js
        if not page.ready:
            raise GameError("Startup failed. Check Three.js and WebGL 2.\n" + "\n".join(page.errors))
        hooks = await js("Object.keys(__game.tests)")
        await js("__game.tick(1/30,10)")
        check(await js("__game.state()") == "menu", "Starts in the menu")
        await js("__game.init();__game.tick(1/60,2)")
        check(await js("__game.state()") == "playing", "Starts a round")
        if "player" in hooks:
            movement = {}
            await js("window.__random=Math.random;Math.random=()=>.5;0")
            for fps in (20, 60, 144):
                movement[fps] = await js("""(()=>{
                    const j=__game, result=[];
                    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
                        j.init();
                        const a={...j.tests.player()};
                        j.I.robot={x,y};
                        for(let i=0;i<%d && j.state()==='playing';i++) j.tick(1/%d,1,false);
                        const b=j.tests.player();
                        result.push([b.x-a.x,(b.y||0)-(a.y||0),(b.z||0)-(a.z||0)]);
                    }
                    j.I.robot=null;
                    return result;
                })()""" % (fps, fps))
            await js("Math.random=window.__random;0")
            free = sum(math.hypot(*v) > .3 for v in movement[60])
            check(free > 0, f"Player can move at spawn ({free}/4 directions)")
            delta = max(math.dist(a, b) / max(1, math.hypot(*b)) for rate in (20, 144)
                        for a, b in zip(movement[rate], movement[60]))
            check(delta < .12, f"Movement at 20, 60 and 144 fps differs by {delta:.1%}")
        else:
            check(False, "No tests.player() hook. Skipping movement checks.", False)
        await js("__game.init();__game.tick(1/60,20,false);__game.pause(true)")
        sample = "[__game.J.time,__game.tests.player?.()]"
        before = await js(sample)
        await js("__game.tick(1/60,60,false)")
        check(before == await js(sample), "Pause freezes the simulation")
        await js("__game.pause(false)")
        check(await js("__game.state()") == "playing", "Resume works")
        for bot, goal in (("bot", "won"), ("badBot", "lost")):
            if bot == "badBot" and args.no_loss:
                continue
            if bot not in hooks:
                check(False, f"Missing tests.{bot}()")
                continue
            for attempt in range(1, 6):
                state, elapsed = await js("""(()=>{
                    const j=__game, play=j.tests['%s'];
                    j.init();
                    j.I.robot={};
                    let t=0;
                    while(j.state()==='playing' && t<%d){
                        j.I.robot=play(j.J)||j.I.robot;
                        j.tick(1/30,2,false);
                        t+=2/30;
                    }
                    const state=j.state();
                    j.I.robot=null;
                    j.tick(1/30,1);
                    return [state,Math.round(t)];
                })()""" % (bot, args.limit))
                if state in (goal, "playing"):
                    break
            check(state == goal, f"{bot} expected {goal}, got {state} after {elapsed}s on attempt {attempt}")
            if bot == "bot" and state == goal and attempt > 3:
                check(False, "The winning bot loses often. Review difficulty.", False)
        await js("__game.restart();__game.tick(1/60,3)")
        check(await js("__game.state()==='playing' && __game.J.time<.2"), "Restart without reloading")
        start = await js("__game.E.stats()")
        await js("for(let i=0;i<6;i++){__game.restart();__game.tick(1/30,60,false);__game.tick(1/30,1)}")
        end = await js("__game.E.stats()")
        check(end["geometries"] <= start["geometries"] + 2,
              f"Geometry count across restarts {start['geometries']} -> {end['geometries']}")
        check(end["triangles"] < 900000, f"Triangles per frame {end['triangles']}", False)
        await js("__game.restart();__game.tick(1/30,60)")
        await asyncio.sleep(.15)
        pixels = Image.open(io.BytesIO(await page.pg.screenshot(timeout=90000))).convert("L").resize((240, 135)).tobytes()
        white = sum(v > 250 for v in pixels) / len(pixels)
        black = sum(v < 6 for v in pixels) / len(pixels)
        check(white < .06, f"Near-white area {white:.1%}", False)
        check(black < .25, f"Near-black area {black:.1%}", False)
        if args.offline:
            check(not page.external, f"External requests {len(page.external)}")
        check(not page.errors, "Desktop script and shader checks")
        errors = page.errors
    async with GamePage(args.html, (390, 780), touch=True, **options) as page:
        if not page.ready:
            raise GameError("Touch startup failed. " + " ".join(page.errors))
        await page.pg.tap("#play", timeout=60000)
        await page.js("__game.tick(1/60,30)")
        check(await page.js("__game.state()") == "playing", "Tap starts the game")
        check(await page.js("document.documentElement.scrollWidth<=innerWidth"), "No horizontal overflow")
        small, covered = await page.js("""(()=>{
            const buttons=[...document.querySelectorAll('button')].filter(b=>b.offsetWidth && b.offsetHeight);
            return [buttons.filter(b=>b.offsetWidth<40||b.offsetHeight<40).length,buttons.filter(b=>{
                const q=b.getBoundingClientRect();
                return [[.5,.5],[.1,.1],[.9,.1],[.1,.9],[.9,.9]].some(([x,y])=>{
                    const e=document.elementFromPoint(q.left+q.width*x,q.top+q.height*y);
                    return e!==b&&!b.contains(e);
                });
            }).map(b=>b.textContent.slice(0,20))];
        })()""")
        check(not small, "Touch targets are at least 40 px", False)
        check(not covered, "Visible buttons are reachable " + ", ".join(covered))
        if args.offline:
            check(not page.external, f"Touch external requests {len(page.external)}")
        check(not page.errors, "Touch script and shader checks")
        errors.extend(page.errors)
    if errors:
        print(*dict.fromkeys(errors), sep="\n")
    print("FAIL" if failures else "PASS", f"({len(failures)} failures, {len(warnings)} warnings)")
    return int(bool(failures))


if __name__ == "__main__":
    try:
        raise SystemExit(asyncio.run(main()))
    except GameError as error:
        raise SystemExit(f"FAIL  {error}")
