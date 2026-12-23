---
name: game-pixel-art
description: Build and polish original 3D pixel art browser games and dioramas with Three.js. Use for isometric, side-view or top-down games, low-resolution shaders, procedural models, lighting, shadows, materials, touch controls and automated playtests.
---

# Game Pixel Art

Build a miniature world from simple faceted geometry. Light it in 3D, then resolve it onto a stable pixel grid. Keep the visual language consistent while varying the rules, setting and pace.

## Start with the brief

Read [Ideas](references/ideas.md) before browsing pictures or sample games. For an open request, run `python scripts/ideas.py`. Lock any choices the user already made. For a complete concept, go directly to the eight-line brief. Describe the premise in one sentence.

Run the commands below from this skill directory, using a new project path in the user's workspace. For an existing game, preserve its structure and apply the relevant techniques in place. For a still scene, skip the game loop and bot requirements.

## Protect the computer

Every test or capture opens a browser that renders 3D.

- Use `scripts/test.py` and `scripts/capture.py` for browser work. Avoid separate Puppeteer, Playwright or browser sessions for the same checks.
- Run one command at a time and wait for it to finish, including when several agents share the work. The scripts queue parallel runs, so starting more only adds waiting.
- Put several frames in one `capture.py` call instead of opening a browser for each.
- If a run reaches its time limit, look for an endless loop before trying again.
- Keep at most one preview server and one preview tab. Close both before finishing.

## Prove the rules

1. Run `python scripts/new.py my-game` for a plain floor, movable box and even lighting.
2. Follow [Gameplay](references/gameplay.md). Implement movement, failure, success and a decision with a cost.
3. Add `tests.bot` and `tests.badBot` and run `python scripts/test.py my-game/index.html`. See [Testing](references/testing.md) for prerequisites and exceptions. Resolve failures before investing in art.

## Build the scene

Choose a camera, palette, lighting, typeface and menu position from the brief. Read [Art direction](references/art-direction.md). Build the floor or backdrop, player, three signature props, then supporting detail. Use `scripts/capture.py` to inspect each stage.

Follow [Finishing](references/finishing.md) for the final pass. Give one light priority, tint shadows, reserve a contrasting color for the player and make silhouettes legible at about 30 pixels. Add surface texture, reflections or motion where large areas look empty. Keep gameplay visible in dark scenes. Use the same render path for world elements.

Night, water, beams, glowing collectibles, animals and solitude are optional. Let the brief decide whether lighting changes the rules.

## Review and deliver

Review captures of your game against its brief and improve the weakest part. The [screenshots](assets/screenshots/README.md) are there if a reference helps. Repeat the similarity check in [Ideas](references/ideas.md) and rerun the playtests, including touch. Verify the final file separately.

```bash
python scripts/bundle.py my-game/index.html game.html
python scripts/test.py game.html --offline
```

Use `--light` on the bundle command for a readable build with remote Three.js and font requests. Report what ran, any warnings, and which judgments still need a human or physical device.

## Technical guides

| Task | Guide |
|---|---|
| Configure the loop, camera, inputs, physics, audio or a port | [Engine API](references/engine.md) |
| Select or blend presets and position lights | [Lighting](references/lighting.md) |
| Build people, vehicles, machines, crowds and terrain | [Modeling](references/modeling.md) |
| Add water, weather, beams, particles or atmospheric depth | [Effects](references/effects.md) |
| Diagnose artifacts, capture frames and test packaging | [Testing](references/testing.md) |
| Study prior work and attribution | [Sources](references/links.md) |

## Examples are optional references

The four included games are samples of what the engine can do. They are neither a template nor the best possible result. Aim for whatever the brief needs, including looks, mechanics and levels of polish that none of them reach.

- Start from the neutral template and let the brief decide the genre, world, cast, camera, palette, light, rules and interface.
- Consult an example when it helps with a specific question. Take the method or the idea, then adapt, combine or improve it for your scene.
- Judge the result against its own brief. Ask what would make this game more striking, readable and fun, and make those changes before delivering.
- If your game could pass for a new level of an example, change it. When the user asks for a theme or genre that an example already covers, keep the request and find a different rule, place and look.

Read the source and the screenshots without running the examples. Test them only after changing the shared engine.

| Question | Where to look |
|---|---|
| Look-ahead camera, vehicle physics shared with rivals | [desert/game.js](assets/examples/desert/game.js) |
| Terrain, route and minimap from one curve | [desert/track.js](assets/examples/desert/track.js) |
| Moving platforms and reversible machines | [factory/game.js](assets/examples/factory/game.js), [factory/level.js](assets/examples/factory/level.js) |
| Articulated character, layered side view | [factory/art.js](assets/examples/factory/art.js) |
| Click and touch orders, group behavior, projectiles | [battle/game.js](assets/examples/battle/game.js) |
| Simultaneous turns and path search | [airport/game.js](assets/examples/airport/game.js) |
| Daylight through openings, polished floors, background crowds | [airport/art.js](assets/examples/airport/art.js) |

The shared [engine](assets/engine/) includes `shell.js`, `renderer.js`, `moods.js`, `modeling.js`, `animation.js`, `physics.js` and `audio.js`. Prefer reusing the renderer to preserve stable pixels, shadows and single outlines. Design original worlds, characters and brands.
