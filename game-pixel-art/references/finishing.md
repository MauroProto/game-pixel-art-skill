# Finishing pass

Keep the environment restrained so the player, hazards and main light stand out. A window cutting sunlight across a terminal floor and a fire casting shadows over snow can serve the same purpose.

## Work in passes

Capture each pass separately. Lower `ambPower` and `keyPower` until the shadows hold color. Place a dominant light. Texture floors, walls and terrain. Finish three to five signature models with trim, rivets or moving parts. Scatter small details. Add air and dust last. Check the thumbnail for clipping and competing highlights.

```js
E.spotlight(x, y, z, {
  target: [x, 0, z + 4], color: '#ff8a40', power: 6,
  angle: 1.25, range: 16, flicker: .05
});
```

| Source | Placement |
|---|---|
| Shop window, furnace or doorway | Aim out and down through frames so bars and figures cast shadows. |
| Fire or brazier | Place 2–3 units high, pointing down with a half-angle near 1.3 radians. |
| Floodlight tower | Mount high with an angle of .8–.95 for long, nearly parallel shadows. |
| Pendant | Move slightly forward and aim toward the back wall to silhouette the player. |
| Light from below | Aim up near ground level and supplement with low point lights. |
| Sun through windows | Use a negative third component of `keyDir` with `shadowOnly` roof panels and openings for glass. |

Keep the source mesh from blocking the spotlight with `noFocus: true`. Add emissive `glow` and a soft `lamp` for a halo. Start with power 3–6 on snow or paper and 6–10 on dark surfaces. The nearest `maxSpots` lights cast local shadows. Start at three and budget carefully before trying four.

## Materials

```js
b.mat('wood').box(0, 0, 0, 2, 1, 1, '#996639').mat();
b.box(0, 1, 0, 2, .2, 1, '#888888', { mat: 'concrete' });
b.terrain(80, 110, height, color, {
  soft: true, mats: (x, y, z, ny) => ny < .8 ? 'rock' : 'sand'
});
```

| Surface | Material identifiers |
|---|---|
| Terrain | `sand`, `dirt`, `grass`, `snow`, `rock`, `asphalt` |
| Construction | `brick`, `concrete`, `wood`, `roof`, `tile`, `sheet` |
| Props | `metal`, `paint`, `fabric`, `glass`, `bark` |
| Damp floor or ice | `wet` |

Metal, paint, glass, tile and wet surfaces catch reflections. Position one below the key light. Snow and sand sparkle in sunlight. Leave faces and signs plain. Blend terrain colors with `soft: true` at roads and shores.

## Lived-in detail

Add contrasting bases, frames, cornices and caps. Cluster small repeating rivets, boards, buttons and bottles. Suggest use through footprints, tire marks, embedded arrows or lingering dust. Give crowds, machines and chimneys simple background motion. When a lever reverses a conveyor, reverse the background gears too.

Use many small `bit` particles for smoke or dust, with `glow: 0`, `s` around .08–.2 and `grow` around .3–.5. Try `glow: 5` and `s: .1` with downward gravity for sparks. Start shafts around .3–.6 and set `shaftTop` at ceiling height. Rain and snow pick up local light.

## Cost and final check

Use `E.scatter` for static repetition, `tiles` and `cull: true` for large terrain. Shadow passes add draw cost. Aim below 700,000 triangles per frame with several shadow lights. A `rock` at subdivision 2 uses 320 triangles, compared with 80 at 1.

Without a GPU, detailed scenes like the examples run at only 5 to 7 frames per second on a fast processor, while the plain template reaches about 50. If the brief includes those players, keep `quality: 'auto'`, since `'low'` turns off further reductions. Use far fewer triangles and shadow lights, and check the scene with `capture.py --software --live 10`.

Verify one clear focal point, a visible player shadow, readable surfaces, a reflection or highlight and unobtrusive background life. Protect faces and hazards from blown highlights.
