# Engine API

## Game shell

Import `createGame` from `./engine/shell.js` in a generated project. Define constants, palettes and models first. The shell initializes immediately and can draw before the call returns.

| Option | Use |
|---|---|
| `title`, `tagline`, `help`, `touchHelp` | Provide strings and lists of `[key, action]` pairs. |
| `theme` | Set CSS variables with `{ font, title, ink, background, accent, onAccent }` and project-specific names. |
| `placement` | Use `''` for left, `'bottom'` or `'center'`. |
| `engine` | Pass renderer options. |
| `keys`, `touch` | For example `{ a: ['Space'] }` and `{ stick: true, buttons: [['a', 'Jump']] }`. |
| `step` | Fixed simulation interval, default 1/120 s. Try 1/60 for large crowds. |
| `init(J)` | Reset state on load and on every restart. Allocate persistent meshes once. |
| `update(dt, J)` | Advance the rules at fixed intervals. |
| `draw(dt, t, J)` | Draw once per frame, including menus and pauses, which run at about 30 fps. Keep game logic in `update`. |
| `tests` | Expose [test hooks](testing.md). |

`J` contains `E` (engine), `A` (audio), `I` (input), `time`, `state`, `setHUD(html)`, `win(title, text)`, `lose(title, text)`, `pause(bool)` and `restart()`. Supply trusted markup to the HUD. Page styles in `index.html` override the shell.

Read `I.x` and `I.y` in −1…1 from the keyboard, virtual stick or gamepad. `I.hold('a')` reports a held button, `I.press('a')` its rising edge. Actions are `a`, `b` and `c`. Use `I.pointer` for `x`, `y`, `on` and `press`, and `I.touch` to adapt hints. The shell handles multiple fingers, focus loss and hidden tabs. P or Escape toggles pause, M toggles sound and F2 opens diagnostics.

## Renderer options

The shell calls `createEngine` in `renderer.js` with the canvas. For standalone use, supply `canvas` directly.

| Option | Default | Meaning |
|---|---|---|
| `viewHeight`, `minWidth` | 32, 24 | Visible height and minimum width. Portrait screens zoom out. |
| `pixelsPerUnit` | 11.6 | Internal art pixels per world unit |
| `yaw`, `pitch` | .62, .66 | Orthographic angle in radians |
| `shadowArea`, `shadowSize` | 40, 1536 | Half-extent and resolution. Tighten the extent for sharper shadows. |
| `quality` | `'auto'` | Lowers resolution, local shadows and the key shadow map when frames are slow. Other options are `'low'` and `'medium'`. |
| `maxLights`, `maxSpots`, `maxBits`, `maxMarks` | 28, 3, 900, 700 | Point lights, local shadow lights, particles and marks |
| `water`, `worldRadius`, `volumeTop`, `shaftTop` | false, 0, 9, 14 | See [Effects](effects.md). |
| `size` | Window | Optional function returning `[width, height]` |

## Engine methods

- Build with `E.mesh(geo, { material, parent, x, y, z, ry, s, cull, shadowOnly, noFocus, noBeam })`, `group(parent)`, `instanced(geo, max)`, `scatter(geo, list)` and `remove(object)`.
- Customize `material({ vertex, decl, uniforms, lit, mask })` and `uniform(value)`.
- See [Lighting](lighting.md) for `applyMood`, `lamp`, `light` and `spotlight`. See [Effects](effects.md) for `beam`, `mark`, `spot`, `burst`, `bit`, `ambient` and `clearFx`.
- Use `E.shake(.1)` to `E.shake(.4)` for impacts. Respect `E.calm` for reduced motion.
- For manual control use `run(fn)`, `tick(dt, n, draw)`, `stop()`, `dispose()` and `stats()`. The shell normally manages the loop.

## Camera and coordinates

`E.focus` is the look-at point. Smooth movement with `E.follow(pos, dt, speed, { x0, x1, y0, y1, z0, z1 })`. Aim about .3 seconds ahead along the velocity vector. Use `E.setCamera(yaw, pitch)` and `E.setView(height, minWidth, pixelsPerUnit)` at cuts.

Use `E.toGround(cx, cy, height)` under a cursor or `E.toPlane(cx, cy, point, normal)` for arbitrary planes. A side view uses a normal of (0, 0, 1). Position HTML labels with `E.toScreen(vector)`. Convert control axes using `E.moveDir(x, y)` so up matches the view.

## Physics and audio

`physics.js` provides `new Body(x, y, w, h)` for XY collisions. Use `move(solids, dt)`, horizontal conveyors with `vx`, lifts with `vy` and `oneWay` platforms. `jump(wants, dt, force)` grants .1 s of tolerance. Inspect `crushed`, `floor` and `wall`.

For circular sliding use `pushOut(p, radius, circles)`. Refill `SpatialGrid` with `clear()` and `place(object)` before `nearby(x, z, radius, fn)`. Use `findPath(w, h, walkable, a, b)` for grid paths. The renderer exports `damp`, `clamp`, `mix`, `smooth`, `angDiff`, `noise`, `fbm`, `seeded` and `rand`.

```js
A.music('action', .7); // Each frame. Pass null to stop.
A.tone(440, .2, .15, { type: 'square', to: 880 });
A.hit(.25, 700, .4, { type: 'lowpass', to: 80 });
A.loop('engine', 'lowpass', 120 + speed * 500, .2);
```

Use `action`, `tension`, `march`, `machine`, `calm`, `toy` or a custom pattern matching `STYLES` in `audio.js`. Increase intensity from 0 to 1 to add layers. Update loops each frame.

## Rendering and ports

Snap the key shadow camera to its texel grid. Render local shadows, then low-resolution color, normals and depth. Add the water reflection pass when enabled. Composite marks, occlusion, screen reflections, four-neighbor edges, water, shafts, halos and weather. Finish with bloom, tone, saturation, vignette and 4×4 Bayer dithering. Work in linear color, convert to sRGB at output and upscale with nearest sampling and subpixel correction.

`E.look` exposes `edge` (.5 outline, 1.45 highlight), `grain.value` (.36), `levels.value` (26, try 12 for a coarser ramp), `vignette.value` (.75), `haze`, `occlusion.value`, `reflections.value`, `fade.value`, `glow`, `volume.value` and `foam.value`.

For a port, target 200–400 internal lines, integer scale, 80% five-band diffuse light and 20% continuous light. Use two-color hemisphere fill, .5 darkening across depth jumps above .75 units, 1.45 convex edge highlights and linear bloom above .95. In Godot 4 try a small SubViewport with depth and normals. In Unity URP use a RenderTexture and Renderer Feature. For Canvas 2D study the sprite stacks in [Sources](links.md).
