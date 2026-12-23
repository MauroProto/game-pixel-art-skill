/* Reverse Shift. A single switch reverses conveyors, lifts and carriers throughout the factory. */
import { V3, clamp, damp } from '../../engine/renderer.js';
import { Spring } from '../../engine/animation.js';
import { Body } from '../../engine/physics.js';
import { createGame } from '../../engine/shell.js';
import {
  TIME,
  RUN,
  JUMP,
  BELT,
  DEPTH,
  FLOORS,
  BELTS,
  PRESSES,
  LIFTS,
  CARRIERS,
  POSTS,
  EXIT,
  CYCLE,
  snare,
} from './level.js';
import { PAL, createArt } from './art.js';

let E,
  S,
  playerBody,
  directionSign,
  lives,
  post,
  timer,
  impact,
  dead,
  turn = 0,
  faz = 1,
  step = 0,
  hint,
  crushes = new Spring(200, 14),
  faces = 0,
  runs = 0,
  art;
const spotlight = V3();
const pressHeight = (t) => {
  t = ((t % CYCLE) + CYCLE) % CYCLE;
  return t < 1
    ? 3.4
    : t < 1.16
      ? 3.4 * (1 - (t - 1) / 0.16)
      : t < 1.6
        ? 0
        : t < 2.4
          ? (3.4 * (t - 1.6)) / 0.8
          : 3.4;
}; // Open, dropping, pressing, rising
const walkable = (t) => {
  t = ((t % CYCLE) + CYCLE) % CYCLE;
  return t < 1 ? 1 - t : t > 2.1 ? CYCLE - t + 1 : 0;
}; // Seconds left to cross

function solids() {
  S = {
    fixedProps: FLOORS.map(([a, b, y]) => ({ x: (a + b) / 2, w: b - a, y: (y - 9) / 2, h: y + 9 })),
    belts: BELTS.map(([a, b, y]) => snare(a, b, y, { belt: 1 })),
    presses: PRESSES.map(([x, y, f]) => ({ x, base: y, f, w: 2.6, h: 2, y: 0, vy: 0 })),
    lifts: LIFTS.map(([x, a, b, s]) => ({ x, a, b, s, w: 2.9, h: 0.6, top: s < 0 ? b : a, y: 0, vy: 0 })),
    carriers: Array.from({ length: CARRIERS.n }, (_, i) => ({
      i,
      w: 3.2,
      h: 0.5,
      y: CARRIERS.y - 0.25,
      x: 0,
      vx: 0,
    })),
    corr: 0,
  };
  S.fixedProps.push({ x: -7.5, w: 1, y: 8, h: 40 }, { x: 131.5, w: 1, y: 20, h: 40 });
  S.all = [...S.fixedProps, ...S.belts, ...S.presses, ...S.lifts, ...S.carriers];
}
function machines(dt, t) {
  for (const c of S.belts) c.vx = BELT * directionSign;
  for (const p of S.presses) {
    const y = p.base + pressHeight(t + p.f) + 1;
    p.vy = p.y ? (y - p.y) / dt : 0;
    p.y = y;
  }
  for (const m of S.lifts) {
    const v = 4 * directionSign * m.s,
      n = clamp(m.top + v * dt, m.a, m.b);
    m.vy = (n - m.top) / dt;
    m.top = n;
    m.y = n - 0.3;
  }
  const L = CARRIERS.x1 - CARRIERS.x0;
  S.corr += 3.6 * directionSign * dt;
  for (const g of S.carriers) {
    g.x = CARRIERS.x0 + (((((g.i / CARRIERS.n) * L + S.corr) % L) + L) % L);
    g.vx = 3.6 * directionSign;
  }
}
const spawn = () => {
  playerBody = new Body(POSTS[post][0], POSTS[post][1] + 0.81, 0.8, 1.6);
  dead = 0;
  faz = 1;
};

createGame({
  title: 'Reverse Shift',
  tagline: 'The factory just started up. Reach the exit before the door shuts.',
  help: [
    ['A D', 'run'],
    ['Space', 'jump'],
    ['E', 'reverse all machinery'],
  ],
  touchHelp: [
    ['Stick', 'run'],
    ['Jump', 'hold to jump higher'],
    ['Reverse', 'reverse all machinery'],
  ],
  touch: {
    stick: true,
    buttons: [
      ['b', 'Reverse'],
      ['a', 'Jump'],
    ],
  },
  keys: { a: ['Space', 'KeyW', 'ArrowUp', 'KeyJ'] },
  theme: {
    font: '"Silkscreen",ui-monospace,monospace',
    ink: '#eaf6ee',
    background: '#0e2226',
    accent: '#f2b21e',
    onAccent: '#0e2226',
    red: '#ff6a4a',
  },
  engine: {
    yaw: 0,
    pitch: 0.24,
    viewHeight: 15,
    minWidth: 15,
    pixelsPerUnit: 17,
    shadowArea: 26,
    shaftTop: 40,
    maxBits: 1400,
    maxSpots: 4,
  },

  init(J) {
    if (!E) {
      E = J.E;
      art = createArt(E);
    }
    directionSign = -1;
    lives = 3;
    post = 0;
    timer = TIME;
    impact = 0;
    hint = 0;
    solids();
    machines(1 / 120, 0);
    spawn();
    E.focus.set(playerBody.x + 4, 5, 0);
  },

  update(dt, J) {
    const { I, A } = J;
    timer -= dt;
    if (timer <= 0)
      return J.lose('Door closed', 'Time ran out. Reverse each machine before you reach it to save time.');
    machines(dt, J.time);
    if (I.press('b')) {
      directionSign *= -1;
      A.hit(0.35, 500, 0.35, { type: 'bandpass', to: 120 });
      A.tone(directionSign > 0 ? 220 : 165, 0.25, 0.16, {
        type: 'square',
        to: directionSign > 0 ? 330 : 110,
      });
      E.shake(0.12);
      hint |= 1;
    }
    if (dead > 0) {
      if ((dead -= dt) <= 0) spawn();
      return;
    }
    const x = Math.abs(I.x) > 0.15 ? I.x : 0,
      previous = playerBody.floor,
      vy = playerBody.vy;
    if (x) faz = Math.sign(x);
    playerBody.vx = damp(playerBody.vx, x * RUN, playerBody.floor ? 16 : x ? 7 : 2.5, dt);
    if (playerBody.jump(I.press('a'), dt, JUMP)) {
      playerBody.vx += previous?.vx || 0;
      crushes.kick(4);
      A.tone(300, 0.16, 0.1, { type: 'square', to: 560 });
    }
    if (playerBody.vy > 5 && !I.hold('a')) playerBody.vy = damp(playerBody.vy, 5, 14, dt); // Release to cut the jump short.
    playerBody.move(S.all, dt);
    if (previous && !playerBody.floor && playerBody.vy <= 0 && !playerBody.exited)
      playerBody.vx += previous.vx || 0;
    playerBody.exited = !playerBody.floor;
    if (playerBody.floor && !previous && vy < -6) {
      crushes.kick(-vy * 0.35);
      A.hit(0.1, 500, 0.2);
    }
    runs = playerBody.floor ? Math.abs(playerBody.vx) : 0;
    step += runs * dt;
    for (let i = post + 1; i < POSTS.length; i++)
      if (
        playerBody.floor &&
        !playerBody.floor.vy &&
        Math.abs(playerBody.x - POSTS[i][0]) < 1.6 &&
        Math.abs(playerBody.y - 0.8 - POSTS[i][1]) < 0.3
      ) {
        post = i;
        A.tone(520, 0.15, 0.1, { to: 780 });
      }
    if (playerBody.crushed || playerBody.y < DEPTH) {
      E.burst(playerBody.x, playerBody.y, 0.5, 26, '#f2b21e', { speed: 6, glow: 0.4, size: 0.2, g: -14 });
      E.burst(playerBody.x, playerBody.y, 0.5, 14, '#2f62a8', { speed: 5, glow: 0.1, size: 0.2, g: -14 });
      A.hit(0.5, 700, 0.5);
      E.shake(0.4);
      lives--;
      dead = 0.9;
      if (!lives)
        return J.lose(
          'Out of service',
          playerBody.crushed
            ? 'Watch for the red warning light before a press drops.'
            : 'Carriers only advance when the arrows point right.',
        );
    }
    if (playerBody.x > EXIT - 0.6 && playerBody.floor)
      J.win('You escaped!', `You had ${Math.ceil(timer)} seconds to spare.`);
  },

  draw(dt, t, J) {
    const { A } = J,
      live = J.state === 'playing',
      T = J.time;
    E.applyMood(PAL);
    if (live) turn += dt * directionSign * 2.4;
    for (const p of S.presses) {
      const f = (((T + p.f) % CYCLE) + CYCLE) % CYCLE;
      if (live && f > 1.15 && f < 1.15 + dt && Math.abs(p.x - playerBody.x) < 14) {
        E.shake(0.14);
        A.hit(0.22, 260, 0.3);
        art.impact(p);
      }
    }
    faces = damp(faces, faz * 1.15, 14, dt);
    art.draw(dt, t, {
      S,
      playerBody,
      turn,
      T,
      ab: clamp(timer / TIME + 0.04),
      visible: dead <= 0,
      faces,
      runs,
      step,
      k: crushes.update(0, dt || 0.001) * 0.35,
      directionSign,
    });
    if (J.state === 'menu') E.follow(spotlight.set(20 + Math.sin(t * 0.12) * 14, 5, 0), dt, 1);
    else
      E.follow(spotlight.set(playerBody.x + faz * 2.2, playerBody.y + 2.4, 0), dt, 4, {
        x0: 4,
        x1: 123,
        y0: 3.6,
      });
    A.loop('plant', 'lowpass', 130, live ? 0.12 : 0);
    A.loop('belt', 'bandpass', directionSign > 0 ? 900 : 620, live ? 0.03 : 0);
    A.music(live ? 'machine' : null, timer < 30 ? 1 : 0.65);
    if (J.state !== 'menu') {
      const d = Math.max(0, Math.ceil(timer));
      J.setHUD(
        `<div id="timer" class="${d < 20 ? 'lowTime' : ''}">${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}</div><div id="lives">${[0, 1, 2].map((i) => `<i class="${i < lives ? '' : 'no'}"></i>`).join('')}</div><div id="directionSign" class="${directionSign > 0 ? 'd' : 'i'}">${directionSign > 0 ? '&gt;&gt;&gt;' : '&lt;&lt;&lt;'}</div>${!(hint & 1) && T > 1.5 ? `<div id="hint">${J.I.touch ? 'Reverse' : 'E'}: reverse belts and lifts</div>` : ''}`,
      );
    }
  },

  tests: {
    player: () => ({ x: playerBody.x, y: playerBody.y, z: 0 }),
    badBot: () => ({ x: 1 }),
    data: () => ({ x: playerBody.x.toFixed(1), y: playerBody.y.toFixed(1), directionSign, post, lives }),
    /* Choose direction, jumps and press timing for each section. */
    bot(J) {
      const R = { x: 1 },
        x = playerBody.x,
        foot = playerBody.y - 0.8,
        wants = (v) => {
          if (directionSign !== v && !bot0.b) R.b = 1;
          bot0.b = R.b;
        },
        bot0 = (J.bot0 ||= {});
      if (dead > 0) return {};
      const currentLift = S.lifts.find((m) => playerBody.floor === m),
        moveTo = (d, tol = 0.25) => {
          R.x = Math.abs(d - x) < tol ? 0 : clamp((d - x) * 1.5, -1, 1);
        };
      if (currentLift) {
        const atTop = Math.abs(currentLift.top - currentLift.b) < 0.05;
        if (atTop && currentLift.s < 0) return R;
        if (atTop) {
          const o = S.lifts.find((m) => m.s < 0);
          if (currentLift.x < 80 || o.top < currentLift.b + 0.1) return R;
          moveTo(currentLift.x);
          return R;
        }
        moveTo(currentLift.x);
        wants(currentLift.s);
        return R;
      }
      for (const m of S.lifts)
        if (m.s > 0 && x < m.x - 1 && x > m.x - 6 && Math.abs(foot - m.a) < 0.3) {
          wants(-1);
          if (m.top > m.a + 0.05) moveTo(m.x - 2.6);
          return R;
        }
      if (x > 57.5 && x < 80 && Math.abs(foot - 3) < 0.6) {
        wants(1);
        if (S.carriers.includes(playerBody.floor)) {
          if (x < 78.8) moveTo(playerBody.floor.x);
          return R;
        }
        if (x < 60) {
          const g = S.carriers.find((g) => g.x > 59 && g.x < 60.6);
          if (!g) moveTo(58.3);
          return R;
        }
        return R;
      }
      wants(1);
      for (const p of S.presses) {
        const d = p.x - 1.7 - x;
        if (d > -0.2 && d < 2.2 && walkable(J.time + p.f) < (3.6 + d) / 10.5 + 0.12) {
          R.x = playerBody.floor?.belt && directionSign > 0 ? -0.75 : d < 0.8 ? -0.4 : 0;
          return R;
        }
      }
      for (const e of [14.5, 43, 101.5, 111]) if (playerBody.floor && x > e - 1.3 && x < e + 0.3) R.a = 1;
      if (!playerBody.floor && playerBody.vy > 0) R.a = 1;
      return R;
    },
  },
});
