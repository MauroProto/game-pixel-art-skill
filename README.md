# Game Pixel Art

Build a playable 3D pixel art game in the browser. This Codex skill takes a game idea through a gray-box prototype, procedural modeling, lighting, automated playtests and a single-file HTML build.

![Dust Cup at sunset. A blue rally car follows its rivals under a sandstone arch as headlights catch the dust.](cover.jpg)

**[Install the skill](#install-the-skill)** · **[Play the examples](#play-the-examples)** · **[Build a game](#build-a-game)** · **[Explore the renderer](#one-scene-twelve-lighting-presets)**

## Four games built with the skill

Each screenshot comes from a running example in this repository. Open a game's title for its source. The rules live in `game.js` and the procedural models live in `art.js`.

| [Reverse Shift](game-pixel-art/assets/examples/factory/) | [Final Call](game-pixel-art/assets/examples/airport/) |
| --- | --- |
| ![A worker rides a moving platform over molten metal in a factory.](game-pixel-art/assets/screenshots/factory.jpg) | ![Four mayors navigate sunlit airport seats and luggage carts on their way to Gate 9.](game-pixel-art/assets/screenshots/airport.jpg) |
| **Platformer** · One switch reverses every machine. Time the lifts and dodge the presses before the exit closes. | **Turn-based puzzle** · Four mayors compete for one seat. Read the luggage carts and use moving walkways to reach the gate first. |
| **[Broken Pass](game-pixel-art/assets/examples/battle/)** | **[Dust Cup](game-pixel-art/assets/examples/desert/)** |
| ![Red and blue squads face each other in the snow near a burning cart.](game-pixel-art/assets/screenshots/battle.jpg) | ![Rally cars drift around a canyon bend beside a striped hot-air balloon.](game-pixel-art/assets/screenshots/desert.jpg) |
| **Squad tactics** · Hold the gate with six squads. Send spears forward, protect the archers and flank with swords. | **Racing** · Drift to charge the turbo, then release it on the straight. Finish three laps in the top three. |

## Install the skill

Ask Codex to install the skill folder from this repository.

```text
Use $skill-installer to install game-pixel-art from
https://github.com/MauroProto/game-pixel-art-skill/tree/main/game-pixel-art
```

For a manual install, copy the entire [`game-pixel-art`](game-pixel-art/) folder into your Codex skills directory, typically `~/.codex/skills/`. Keep [SKILL.md](game-pixel-art/SKILL.md), `agents/`, `assets/`, `references/` and `scripts/` together.

Start a new conversation and try a prompt like this one.

> Use $game-pixel-art to build a two-minute game about sorting parcels in a rooftop post office. A single lever reroutes every conveyor. Give me a clear first move, touch controls, a playtest report and an offline HTML file.

## Play the examples

Run these commands in a terminal with Git and Python 3 installed. The source examples load Three.js 0.170.0 and fonts over the network. Use a WebGL 2 browser.

```bash
git clone https://github.com/MauroProto/game-pixel-art-skill.git
cd game-pixel-art-skill/game-pixel-art
python -m http.server 8000 --bind 127.0.0.1 --directory assets
```

While the server runs, open [the local examples directory](http://127.0.0.1:8000/examples/) and pick a game. If your Python command is `python3`, use it in place of `python`.

| Folder | Controls |
| --- | --- |
| `factory/` | A and D to run, Space to jump, E to reverse the machinery |
| `airport/` | WASD or click to step, Space to wait |
| `battle/` | Select a squad with 1–6, click a target, hold Space to slow time |
| `desert/` | W and S for throttle and brake, A and D to steer, Space to drift |

Press **P** or **Escape** to pause, **M** to toggle sound and **F2** for diagnostics. Touch controls appear on supported devices.

## Build a game

From the `game-pixel-art` skill directory, draw three concepts or lock the parts you already know. Then create a neutral project in an empty folder.

```bash
python scripts/ideas.py --fix genre=rhythm --avoid "desert,airport"
python scripts/new.py my-game
python -m http.server 8001 --bind 127.0.0.1 --directory my-game
```

Open [the prototype](http://127.0.0.1:8001/) and move the box with WASD. Edit `my-game/game.js` to add the choice, win condition and failure state. The [eight-line brief](game-pixel-art/references/ideas.md) helps keep each game distinct.

### Test and export

The browser tools use Playwright, Chromium and Pillow. The bundler uses Node.js and esbuild. From the same directory, run the following in a second terminal. This example uses the airport game's VT323 font and the starter's Jersey 15 font.

```bash
python -m pip install playwright Pillow
python -m playwright install chromium
npm install --no-save three@0.170.0 esbuild @fontsource/vt323 @fontsource/jersey-15

python scripts/test.py assets/examples/airport/index.html
python scripts/capture.py assets/examples/airport/index.html airport.png "__game.init();__game.tick(.03,60)"
python scripts/bundle.py assets/examples/airport/index.html final-call.html
python scripts/test.py final-call.html --offline
```

Tests and captures use the GPU when there is one and run one at a time, so parallel commands wait their turn. Without a GPU they use at most half of the processor threads and take longer. Stop the preview server with Ctrl+C when you finish.

Open `final-call.html` directly in a browser. For your own game, add the [test hooks](game-pixel-art/references/testing.md) before running the same checks. Use `--light` on the bundle command to keep readable JavaScript and load dependencies online.

## One scene, twelve lighting presets

The camera and models stay fixed. Watch how the shadow direction, roof color and light under the awning change. The engine includes [20 presets](game-pixel-art/assets/engine/moods.js) and supports custom palettes.

![A roadside shop and blue car rendered in neutral, noon, autumn, pastel, ink, snow, sand, sunset, night, neon, space and toxic lighting.](game-pixel-art/assets/screenshots/moods.jpg)

### Weather and light

![The same roadside scene with sun shafts, rain, snow, a searchlight, mist, embers, moving clouds and waves.](game-pixel-art/assets/screenshots/effects.jpg)

The [renderer](game-pixel-art/assets/engine/renderer.js) combines an orthographic camera, procedural materials, colored shadows, one-pixel outlines and ordered dithering. The [effects guide](game-pixel-art/references/effects.md) explains which options require extra render passes.

## Guides

| Design | Rendering | Engineering |
| --- | --- | --- |
| [Game ideas](game-pixel-art/references/ideas.md) | [Lighting](game-pixel-art/references/lighting.md) | [Engine API](game-pixel-art/references/engine.md) |
| [Gameplay](game-pixel-art/references/gameplay.md) | [Procedural modeling](game-pixel-art/references/modeling.md) | [Testing and packaging](game-pixel-art/references/testing.md) |
| [Art direction](game-pixel-art/references/art-direction.md) | [Finishing pass](game-pixel-art/references/finishing.md) | [Sources and credits](game-pixel-art/references/links.md) |
