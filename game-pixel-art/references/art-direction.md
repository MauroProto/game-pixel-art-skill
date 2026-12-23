# Art direction

Use flat facets as brush marks. Let real shadows and colored bounce light describe volume. Resolve the result into stepped light, one-pixel edges and ordered dithering on a stable grid.

Keep those properties consistent across games. Select genre, pacing, weather, camera angle, cast, typography and palette independently. A sunlit stadium can carry the same visual identity as a neon street.

## Camera and resolution

Estimate internal vertical resolution as `viewHeight × pixelsPerUnit`. Aim for roughly 200–400 lines. Verify the effective framing in portrait and landscape.

| Scene | View height | Pixels per unit | Yaw, pitch in radians |
|---|---|---|---|
| Side view | 14–17 | 13–15 | 0, .12–.18 |
| Isometric character | 18–24 | 12–14 | .62, .66 |
| Vehicles | 25–30 | 11–12 | .45, .8 |
| Troops or board | 30–36 | 11–13 | .2, 1 |
| Overhead | 22–34 | 11–13 | 0, 1.35 |
| Fixed stage | Fit the scene | 12–15 | 0, .35 |

Exaggerate handles, eyes, weapons and frames. At 12 pixels per unit, details below .083 units can flicker. Cut to a new angle with `E.setCamera` to preserve the grid.

## Color before modeling

Allocate about 70% to ground and background, 20% to neighboring structures, 5% to a distinct player color and 5% to danger or goals. A cyan car stands out against orange sand. An orange one vanishes.

| Ground | Neighbor | Player | Danger | Mood |
|---|---|---|---|---|
| Sand `#cf8d52` | Clay `#94593c` | Cyan `#12a0b8` | Red `#d83a20` | `noon` |
| Steel `#33646a` | Concrete `#56686a` | Yellow `#f2b21e` | Rust `#c8402c` | `interior` |
| Snow `#e9eff6` | Pine `#2f5a4e` | Crimson `#c62f2a` | Blue `#23406f` | `snow` |
| Paper `#e8dcc0` | Ink `#2a2830` | Red `#d0302c` | Inverted red | `ink` |
| Pink `#f0a8b0` | Cream `#fff0d8` | Bottle green `#1f6a58` | Violet `#6a3a8a` | `pastel` |
| Wheat `#d8a840` | Rain sky `#6a7a90` | White `#f4f0e8` | Maroon `#8a2438` | `autumn` |

Pair warm sunlight with cool shadows or a cool tube light with brown bounce. Set `amb1` to a definite hue. Start materials slightly darker and less saturated than the intended result. Use shorter shadows at noon, long ones near sunrise and sunset, softer ones indoors. Side lighting preserves shape. Front light flattens faces and backlighting hides uniforms. Reserve bloom for emitters.

## Shape and composition

- Check silhouettes in solid black. Enlarge heads, wheels, hands and tools. Shorten torsos. Vary the rotation, scale, tint and animation phase of repeated objects. Group them with open space between clusters.
- In side views, use three planes. Mute the back wall with `E.look.haze`, reserve contrast for the action and highlight the top edge of walkable platforms.
- In isometric views, put tall objects toward the back. Use `E.seeThrough` when the player is obscured.
- In fixed dioramas, pick `sky1` and `sky2` like a paper, wall or shadow color. Blue can suggest an unintended ocean.
- From above, ground patterns, roofs and headgear carry identity. Separate routes from obstacles by brightness as well as hue.

## Motion and interface

Combine two or three speeds. Let gears turn slowly behind moving belts and fast sparks, or clouds drift behind spectators and a ball. Use `damp` for smooth transitions.

Try Jersey 10–25 for legible labels, Silkscreen for industrial capitals, Jacquard 12 for Gothic titles, VT323 for terminals or Tiny5 for boards. Check the target language's glyphs. Pixelify Sans can blur E and C at small sizes.

Match the HUD to the palette. Outline text, keep counters sparse and place the menu where it preserves the focal point. Render world icons with the scene. Avoid smooth overlays on pixelated objects.

## Thumbnail review

At 300 pixels wide, locate the player, path, danger and first focal point. If the scene looks flat, reduce exposure, add material seams and replace similar medium-sized props with large landmarks and small clusters. If it looks static, add background motion. Continue with [Finishing](finishing.md).
