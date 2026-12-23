# Procedural modeling

```js
import { build, curve } from './engine/modeling.js';
const geo = build(b => b.box(0, 0, 0, 1, 1, 1, '#a8734e'), 7);
const model = E.mesh(geo, { x: 4, y: .5, z: 2, ry: .3, s: 1.2 });
```

Seed 7 makes the result repeatable. Up is +y, forward is +z. A person can stand 1–1.6 units tall, a door 2 units tall and a car 2.5 units long.

## Builder

| Method | Geometry |
|---|---|
| `box(x, y, z, w, h, d, color, o)` | Base rests at y. Tint the top with `o.top`. |
| `cyl(x, y, z, r0, r1, h, sides, color, o)` | Cylinder or cone when `r1` is 0 |
| `rock(x, y, z, rx, ry, rz, color, o)` | Organic form. Set `a` for irregularity, `d` for subdivisions and `top` for color. |
| `tube(points, radii, sides, color, o)` | Pipes, cables and limbs. Use a scalar radius or a list, `cap` for ends and `curve(points, n)` to smooth. |
| `extrude(points, depth, color, o)` | XY outline with depth along z for gears, signs and profiles |
| `loft(sections, color, o)` | Tail-to-nose sections `{ z, w, up, down, y }` with half-width w. Color may be a function of x, y, z and angle. |
| `terrain(size, divisions, height, color, o)` | Faceted terrain |
| `tri`, `quad` | Faces wound counterclockwise from outside |
| `push(x, y, z, { ry, rx, rz, s })`, `pop()` | Apply and restore local transforms. |
| `sway(k, y0)` | Increase wind response with height. Reset with `sway()`. |
| `b.rnd()`, `b.rnd.range(a,b)`, `b.rnd.pick(list)` | Repeatable random choices |

Use `mat` per part or `b.mat('wood')` for subsequent parts. See [materials](finishing.md). Start `glow` at 0 for matte surfaces, .1 for satin, .5–1 for sunlit glass and 1.5–3 for signs at night. Values above 8 can clip. Use `wind` for fabric and `up: true` for grass that shares ground lighting. Set face variation `j` to 0 for signs and eyes, .03 for metal and walls or .1 for soil and leaves. Index pieces with `lit: k` and switch them with a `lit` uniform in sequence or `mask` in arbitrary order.

## Readable at thirty pixels

- **People.** Let the head occupy a third of the height. Make headgear visible from the chosen angle. Separate torso and leg colors and oversize the tool. Articulate close figures and batch crowds.
- **Vehicles.** Box chassis, extruded cabin, separate rotating wheels, roof stripe and lights. Lean with a spring while turning or landing.
- **Machines.** Mix paint and metal. Stripe moving hazards. Animate a distinctive part. Extrude an alternating-radius outline for gears.
- **Architecture.** Build visible faces, contrasting trim and an irregular window grid. For interiors use two-tone panels, columns every 10–14 units and pipes behind the action.
- **Trees.** Stack cones for pines. Use tubes with lighter-topped rock clusters for broad leaves or tapered tubes for palms and cacti.
- **Small props.** Start with one box, a contrasting rim and an oversized handle, stamp or cable.
- **Crowds.** Instance one model per role and team. Vary phase, rotation and scale. Merge seated spectators into one static mesh.
- **Creatures.** Group separate head and body lofts. Pick one dominant silhouette feature. Create original characters and markings.

## Terrain

```js
const height = (x,z) => 1.2 * noise(x*.05,z*.05) + 3 * smooth(17,30,Math.hypot(x,z));
E.mesh(build(b => b.terrain(96, 120, height,
  (x,y,z,ny) => ny < .78 ? '#906440' : '#629646')));
```

Use one height function for drawing, motion and prop placement. Cache costly samples on a grid and interpolate. Aim for .5–1 unit triangle spacing. Use `soft: true` for smooth color transitions, `mats` for zone materials and `tiles(size, divisions, m, height, color, o)` for m × m culled meshes. Combine `Math.floor` with a short `smooth` ramp for mesas. Skip terrain on flat boards.

## Motion and repetition

```js
const gait = new Gait({
  legs: [{ x: .15, z: 0, y: .7, phase: 0 }, { x: -.15, z: 0, y: .7, phase: .5 }],
  stride: 1.2, l1: .38, l2: .38, ground: height
});
gait.update(pos, heading, distance, dt, foot => { /* Trigger a step sound here. */ });
legs.begin();
for (const leg of gait.legs) {
  legs.bone(leg.hip, leg.kneeP, .2);
  legs.bone(leg.kneeP, leg.foot, .16);
}
legs.end();
```

Keep hips slightly lower than `l1 + l2`. Alternate phases 0 and .5 for bipeds or six legs. Pair diagonals for four. Distant figures can swing with `Math.sin(distance * 1.5)`. Use `Spring.update(target, dt)` on a spring instance and `kick(v)` for impact. For soft bodies, try `E.material({ vertex: 'p.y += sin(uTime * 5. + p.x) * .2;' })`.

```js
const crates = E.instanced(geo, 60);
crates.begin();
for (const c of list) crates.put(c.x, c.y, c.z, { ry: c.h, s: 1, r: 1, g: 1, b: 1 });
crates.end();
```

Multiply RGB by 2–4 briefly for a hit. Merge fixed elements, use individual meshes for unique moving parts and `E.scatter(geo, [[x,y,z,{ ry,s }], ...])` for repeated scenery. Count shadow passes in the triangle budget.
