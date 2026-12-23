# Optional effects

Start with neutral lighting. Add an effect when it communicates something useful. Two at once are usually enough. Some lighting presets already include weather.

| Effect | Controls and cost |
|---|---|
| Water | Enable `water: true` for swimming, sailing or flooding. The plane sits at y = 0 and reflections require another scene pass. |
| Waves | Set `E.swell.value = .8`. Sample `E.wave(x, z)` for floating objects and use `E.isles([[x, z, radius]])` near shores. |
| Sun shafts | Try `shafts` between .3 and .6 and `shaftTop` at roof height. Useful through windows and canopy gaps. |
| Beam | Use one `E.beam` for a flashlight, stage or searchlight. Budget for extra shadow work. |
| Rain and snow | Set `rain` or `snow` between 0 and 1 when weather affects play or sound. |
| Snow cover | `cover` whitens upward-facing surfaces, including uniforms. For colored troops, paint snow on terrain and leave `cover: 0`. |
| Distance haze | `E.look.haze.set(.07, 111.5)` can mute a wall behind a z = 0 stage with the camera 110 units away. |
| Fog banks | Use `mist` to obscure distant areas. |
| Night sky | `stars`, `aurora`, `moon`, `moonPower`, `moonPos`. The moon appears in water reflections. |
| Clouds | Use `clouds` around .2–.7 over broad landscapes. |
| Occlusion | Call `E.seeThrough(pos, 2)` each frame. Radius 0 disables it. |
| Flash | `E.flash = 1` produces a strong transient. Use sparingly and respect motion preferences. |

## Water

With water enabled, ground less than .5 units above the plane can look wet. Raise dry areas. Choose `water1` for depth, `water2` for highlights, `waves` for movement and `glitter` for sparkle. Try `ash` for lava or `toxic` for acid. For puddles, lower the floor locally by .1 and set `E.look.foam.value = 0`.

Place `worldRadius` just inside the edge of the mesh for a misty boundary. Enable `worldFollow` to center it on the camera.

## Beam

```js
E.beam.pos.copy(source);
E.beam.target.copy(target);
Object.assign(E.beam, { power: 2.4, angle: .3, range: 18, color: '#ffffff' });
```

The angle is the half-aperture in radians. Use `noBeam: true` on the holder to avoid self-shadowing. `volumeTop` caps the illuminated air.

## Marks and particles

- `E.mark(type, x, y, z, { r0, r1, life, a })` grows and fades. `E.spot(type, x, y, z, r, a)` lasts one frame. Place marks .04 units above the floor.
- Import `MARK` from `renderer.js`. Choose `ring`, `foam`, `glow`, `shadow` or `pulse`. Use shadow for footprints, skid marks and contact shadows. Use ring for selection.
- `E.burst(x, y, z, n, color, { speed, glow, g, size, life })` scatters debris. Emit individual `E.bit(x, y, z, options)` particles with `grow` for dust or `glow` for sparks.
- Call `E.ambient(kind, dt, { rate, at, area, y, color })` with `petals`, `smoke`, `embers` or `fireflies`. Supply a point with x and z coordinates for `at`.
- Use `glow` near .1 for paper, soil and snow, or 3 and above for fire or electricity.
