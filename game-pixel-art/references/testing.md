# Test, capture and package

Run these commands from the skill directory. Substitute your project path for `my-game`. Use Python 3.10+ and a current Node.js installation with npm. On systems where Python 3 is called `python3`, substitute it for `python`.

```bash
python -m pip install playwright Pillow
python -m playwright install chromium
npm install --no-save three@0.170.0 esbuild @fontsource/jersey-15
```

The preview server looks for Three.js in a nearby `node_modules` directory and otherwise uses the template CDN. With local Three.js, install the matching Fontsource packages for accurate typography. The examples use `@fontsource/jersey-25`, `@fontsource/silkscreen`, `@fontsource/vt323`, `@fontsource/jersey-10` and `@fontsource/jacquard-12`.

## Browser use

The scripts render with the GPU and switch to the CPU when none is available. CPU rendering uses at most half of the processor threads and takes longer. Use `--software` to skip a faulty graphics driver.

Only one test or capture runs at a time. Others print a message and wait. Each browser session closes after 180 seconds. Raise `--timeout` for a slow computer after ruling out an endless loop. `test.py` opens two sessions in sequence, one for desktop and one for touch.

## Playtests

```bash
python scripts/test.py assets/examples/desert/index.html
python scripts/test.py my-game/index.html --limit 400
```

Run after rule changes. A critical failure returns exit code 1. The runner checks startup, movement at spawn, displacement over one simulated second at 20, 60 and 144 fps, pause, resume, victory, defeat, restart and geometry growth. It checks script and shader errors, portrait layout, a Play tap and button reachability. It warns about extreme brightness, small targets, high triangle counts and missing player hooks.

The blank template only has a movement hook. Add win and loss rules and both bots before expecting it to pass. Use `--no-loss` only if losing is deliberately impossible.

```js
tests: {
  player: () => ({ x: p.x, y: p.y, z: p.z }),
  bot: J => ({ x: 1, y: 0, a: true }),
  badBot: J => ({}),
  data: () => ({ lives })
}
```

Bots are sampled every two simulated frames and supply normal controls. A pointer game can call the same order function as a click. Test a real click or tap separately. For squad games without a single avatar, omit `player` and verify squad selection and movement directly. `data` is optional and appears in the F2 display.

## Capture frames

```bash
python scripts/capture.py my-game/index.html sheet.png "__game.tick(.03,20)" "__game.init();__game.tick(.03,120)"
python scripts/capture.py my-game/index.html phone.png --size 390x780 --touch "__game.init();__game.tick(.03,60)"
python scripts/capture.py my-game/index.html detail.png --zoom 400,200,320,180 "__game.tick(.03,20)"
```

To advance under bot control, use this JavaScript as a capture step.

```js
__game.init();
for (let i = 0; i < 300; i++) {
  __game.I.robot = __game.tests.bot(__game.J);
  __game.tick(1/30, 2, i === 299);
}
```

Inspect the menu, first ten seconds, busiest moment, ending and portrait view. Find the player in one second. Check floor boundaries, teams, floating props, clipping and text over both light and dark backgrounds. Use `--live 3` for a three-second real-time preview.

## Bundle and verify

```bash
python scripts/bundle.py my-game/index.html game.html
python scripts/test.py game.html --offline
python scripts/bundle.py my-game/index.html game-light.html --light
```

The default bundles the template's module graph and Three.js, embeds available Latin regular Fontsource files and carries their license notices. Check warnings for missing fonts. Separately loaded resources such as custom images or sounds need separate handling. The light build retains network dependencies. Keep the source HTML separate from the output.

## Troubleshooting

| Symptom | Likely fix |
|---|---|
| Blue haze or milky whites | Lower shafts below .6 and start haze behind the playable plane. |
| Missing light or circular shadow below a brazier | Set `noFocus: true` on the emitter, check placement and count nearby spotlights. |
| Boxy smoke | Emit more, smaller particles. |
| `Stopped after 180 seconds` | Look for a loop that never ends in `init`, `update` or a bot. |
| Black screen | Apply a mood in every draw and read shader errors. Check WebGL 2 support. |
| Washed-out yellow | Darken materials and try .8–.95 exposure. |
| Colors merge | Contrast ambient and key light. Reserve one hue for the player. |
| Uniforms disappear | Set `cover: 0` and the third `keyDir` component near .4. |
| Distracting backdrop | Lower wall contrast and adjust `E.look.haze`. |
| Floating character | Share the terrain height function and add `E.spot(MARK.shadow, ...)`. |
| Units jam against obstacles | Check destinations, body clearance, individual collisions and `findPath`. |
| Bodies cross walls | Use a fixed step and `Body`. |
| Different speeds across displays | Move simulation code from `draw` into `update`. |
| Geometry count grows | Reuse meshes on reset or call `E.remove`. |
| Straight dark stripe | Check shadows from overhead geometry. |
| Missing face | Reverse vertex winding. |
| Source HTML fails on double-click | Serve it over local HTTP or open the offline bundle. |

Software rendering and touch emulation cannot establish physical-device frame rates, control feel or enjoyment. Report those limits and any skipped checks.
