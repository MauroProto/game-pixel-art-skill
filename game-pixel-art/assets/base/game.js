/* Replace the placeholder box and floor once movement feels good. */
import { V3, damp } from './engine/renderer.js';
import { mood } from './engine/moods.js';
import { build } from './engine/modeling.js';
import { createGame } from './engine/shell.js';

let playerMesh, p, v; // Game state

createGame({
  title: 'New Game',
  tagline: 'Describe the goal and what makes it hard.',
  help: [['WASD', 'move']],
  touch: { stick: true },
  engine: { yaw: 0.62, pitch: 0.66, viewHeight: 22 }, // Side view (0, .15) or overhead (0, 1.35) in yaw and pitch.

  /* Restore initial state on load and restart. */
  init({ E }) {
    if (!playerMesh) {
      E.mesh(build((b) => b.box(0, -0.5, 0, 40, 0.5, 40, '#9a9aa0')));
      playerMesh = E.mesh(build((b) => b.box(0, 0, 0, 1, 1, 1, '#c8c8d0')));
    }
    p = V3();
    v = V3();
  },
  /* Fixed 1/120 s simulation steps */
  update(dt, { E, I }) {
    const d = E.moveDir(I.x, I.y);
    v.x = damp(v.x, d.x * 6, 10, dt);
    v.z = damp(v.z, d.z * 6, 10, dt);
    p.addScaledVector(v, dt);
  },
  /* Draw once per frame, including menus and pauses. */
  draw(dt, t, { E }) {
    E.applyMood(mood('neutral'));
    playerMesh.position.copy(p);
    E.follow(p, dt);
  },

  tests: { player: () => p }, // Add bot() and badBot() when win and loss conditions exist.
});
