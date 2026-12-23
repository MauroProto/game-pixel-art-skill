# Lighting

Import `mood`, `MOODS`, `blend` and `timeline` from `engine/moods.js` as needed. Set up a palette once and apply it in every draw callback.

```js
const morning = { ...mood('noon'), exposure: .95, clouds: .4 };
// In draw()
E.applyMood(morning);
```

## Choose a preset

| Preset | Character | Preset | Character |
|---|---|---|---|
| `neutral` | Studio prototype | `dawn` | Relief or a new start |
| `noon` | Heat and competition | `sunset` | Farewell or scale |
| `day` | Outdoor adventure | `night` | Quiet or secrecy |
| `autumn` | Melancholy | `neon` | Urban intensity |
| `snow` | Cold daylight | `aurora` | Wonder |
| `snowfall` | Snow at night | `storm` | Threat |
| `pastel` | Playfulness | `forest` | Enclosed and humid |
| `ink` | Paper and drawing | `ash` | Volcanic ruins |
| `interior` | Workshop or hall | `toxic` | Acid and decay |
| `sand` | Dust and heat | `space` | Airless void |

## Tune a palette

| Field | Meaning and starting values |
|---|---|
| `key`, `keyPower` | Shadow-casting light. Try .5 at night, 1.4 indoors and 2.5 at noon. |
| `keyDir` | Screen right, height and toward camera. Height .5 stretches shadows, .9 shortens them. Try .2–.45 in the last slot. |
| `amb1`, `amb2`, `ambPower` | Sky and ground bounce. Start around .6–.9. |
| `exposure` | Overall brightness, .8–1.2 |
| `sky1`, `sky2` | Background beyond geometry |
| `mist`, `mistColor` | Fog banks, 0–1. The color also affects distance haze. |
| `clouds`, `wind` | Passing shadows, 0–.75, and fabric or vegetation motion, 0–3 |
| `lamps` | Scale lamp strength, .3–1 |
| `tint`, `saturation`, `bloom` | Subtle finishing controls |
| `shafts` | Light in air, 0–.6. Set ceiling height with `shaftTop`. |
| `shadows`, `highlights` | Separate finishing tints such as `#d8e0ff` and `#fff2e0` |
| Weather and water | See [Effects](effects.md). |

```js
MOODS.printShop = {
  key: '#fff4dc', keyPower: 1.6, keyDir: [-.6, .7, .3],
  amb1: '#b8a898', amb2: '#6a5048', sky1: '#d8ccb4', sky2: '#efe6d0'
};
```

Choose `amb1` first because it covers the most area. Use a contrasting key or a lighter version for monochrome work. Make `amb2` a darker, warmer ground bounce. Capture a floor, wall, character and hazard together. Raise the third component of `keyDir` for lost faces, lower exposure for washout and saturate `amb1` for muddy shadows.

## Local lights

```js
const bulb = E.lamp(x, y, z, '#ffdca0', 3, .02); // Persistent with slight flicker
E.light(x, y, z, '#ff4a20', 3);                 // One frame
```

Change `bulb.power` as needed. Try .5 for sparks, 2–3.5 for bulbs and 6 fading over .3 seconds for an explosion. Add `glow` to the emitter itself. Offset lamps .8–1 unit from walls. The default limit is 28, but contrast can suffer past 20. Prioritize lights that tell the player what happens next.

For shadows, `E.spotlight(x, y, z, { target, color, power, angle, range, flicker })` returns a light with mutable `pos`, `target` and `power`. Use `E.mesh(geo, { shadowOnly: true })` for off-camera roofs or tree canopies. See [Finishing](finishing.md).

## Transitions

Use `blend('day', 'sand', .3)` or create `const cycle = timeline([[0,'day'],[.6,'sand'],[1,'sunset']])` and call `E.applyMood(cycle(t))` with normalized time. Apply the result immediately because blends reuse a shared object. Tie the transition to a meaningful change in play.
