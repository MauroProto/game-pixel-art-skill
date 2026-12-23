/* Final Call. Everyone moves simultaneously. Carts telegraph their next move. */
import { V3, clamp, smooth } from '../../engine/renderer.js';
import { createGame } from '../../engine/shell.js';
import { W, H, X, Z, DIR, CIN, PAL, COL, createArt } from './art.js';

/* # counter, = seats, > < ^ v conveyor, ~ slippery floor, G gate. Carts shuttle between marked cells. */
const V = [
  {
    n: 'Flight 118',
    hesitation: 0.55,
    m: [
      'P....#.......',
      '..##.#..~~...',
      'A.##....~~.=G',
      '.....>>>>..=G',
      'B.##....#....',
      '..##.#..#....',
      'C....#.......',
    ],
    carts: [
      [4, 0, 4, 6],
      [10, 6, 10, 0],
    ],
  },
  {
    n: 'Flight 204',
    hesitation: 0.5,
    m: [
      'A....=...#...',
      '.##..=.~.#.=.',
      'P##....~...=G',
      '...>>>.~.v.=G',
      'B##....~.v.=.',
      '.##..=.~.v...',
      'C....=...v...',
    ],
    carts: [
      [4, 6, 4, 0],
      [6, 0, 6, 6],
      [10, 0, 10, 6],
    ],
  },
  {
    n: 'Flight 377',
    hesitation: 0.45,
    m: [
      'A...#....~...',
      '.=..#.##.~.#.',
      'B=....##...#G',
      '...>>>>>>..#G',
      'C=....##...#.',
      '.=..#.##.~.#.',
      'P...#....~...',
    ],
    carts: [
      [3, 0, 3, 6],
      [5, 6, 5, 0],
      [8, 0, 8, 6],
      [10, 6, 10, 0],
    ],
  },
];
const NOM = ['You', 'Olmos', 'Ferreyra', 'Quiroga'];
let E, J0, level, minimap, people, carts, phase, tf, roundIndex, notice, ta, art;
const spotlight = V3(1, 0.4, 0.2);
const walkable = (c, f) => c >= 0 && f >= 0 && c < W && f < H && !'#='.includes(minimap[f][c]),
  cellAt = (c, f) => minimap[f]?.[c];
const onCart = (r, t) => {
  const L = Math.max(Math.abs(r[2] - r[0]), Math.abs(r[3] - r[1])),
    k = t % (2 * L),
    p = k <= L ? k : 2 * L - k;
  return [r[0] + Math.sign(r[2] - r[0]) * p, r[1] + Math.sign(r[3] - r[1]) * p];
};
/* Apply the floor effect after a single step. */
const destination = (c, f, d) => {
  if (d < 0) {
    const q = CIN[cellAt(c, f)];
    if (q !== undefined && walkable(c + DIR[q][0], f + DIR[q][1])) return [c + DIR[q][0], f + DIR[q][1]];
    return [c, f];
  }
  let x = c + DIR[d][0],
    y = f + DIR[d][1];
  if (!walkable(x, y)) return [c, f];
  const q = cellAt(x, y),
    e = q === '~' ? d : CIN[q];
  if (e !== undefined && walkable(x + DIR[e][0], y + DIR[e][1])) {
    x += DIR[e][0];
    y += DIR[e][1];
  }
  return [x, y];
};

function load(i) {
  level = i;
  const v = V[i];
  minimap = v.m;
  roundIndex = 0;
  phase = 'selectMove';
  tf = 0;
  people = [];
  minimap.forEach((l, f) =>
    [...l].forEach((k, c) => {
      const n = 'PABC'.indexOf(k);
      if (n >= 0)
        people[n] = { n, c, f, ac: c, af: f, x: X(c), z: Z(f), h: Math.PI / 2, stun: 0, jumpHeight: 0 };
    }),
  );
  carts = v.carts.map((r) => ({ r, c: onCart(r, 0) }));
  notice = v.n;
  ta = 1.6;
  if (art) art.level(minimap);
}
/* Shortest path accounting for the floor and optionally future cart positions. */
function decide(c, f, aim, avoid = []) {
  const k = (a, b, t) => (t * H + b) * W + a,
    vis = new Set([k(c, f, 0)]);
  let q = [[c, f, 0, -2]];
  for (let t = 1; t < 40 && q.length; t++) {
    const s = [];
    for (const [a, b, , d0] of q)
      for (let d = 0; d < 5; d++) {
        const [x, y] = destination(a, b, d < 4 ? d : -1),
          T = aim ? roundIndex + t : 0;
        if (d < 4 && x === a && y === b) continue;
        if (
          aim &&
          t < 14 &&
          carts.some((o) => {
            const p = onCart(o.r, T),
              z = onCart(o.r, T - 1);
            return (p[0] === x && p[1] === y) || (z[0] === x && z[1] === y && p[0] === a && p[1] === b);
          })
        )
          continue;
        if (t === 1 && avoid.some((e) => e[0] === x && e[1] === y)) continue;
        const n = d0 === -2 ? (d < 4 ? d : -1) : d0;
        if (cellAt(x, y) === 'G') return n;
        const id = k(x, y, aim ? t : 0);
        if (vis.has(id)) continue;
        vis.add(id);
        s.push([x, y, t, n]);
      }
    q = s;
  }
  return -1;
}

function move(d) {
  roundIndex++;
  const ord = people.map((p) =>
      p.stun > 0
        ? (p.stun--, -1)
        : p.n === 0
          ? d
          : Math.random() < V[level].hesitation
            ? -1
            : decide(
                p.c,
                p.f,
                Math.random() < 0.8,
                p.stubborn || Math.random() < 0.5 ? people.filter((q) => q !== p).map((q) => [q.c, q.f]) : [],
              ),
    ),
    end = people.map((p, i) => destination(p.c, p.f, ord[i]));
  for (let v = 0; v < 4; v++)
    for (let i = 0; i < people.length; i++)
      for (let j = i + 1; j < people.length; j++) {
        const a = end[i],
          b = end[j],
          p = people[i],
          q = people[j],
          together = a[0] === b[0] && a[1] === b[1] && cellAt(...a) !== 'G',
          crossing =
            a[0] === q.c && a[1] === q.f && b[0] === p.c && b[1] === p.f && (a[0] !== p.c || a[1] !== p.f);
        if (together || crossing) {
          end[i] = [p.c, p.f];
          end[j] = [q.c, q.f];
          p.crashed = q.crashed = 1;
          p.stubborn = q.stubborn = 1;
        }
      }
  people.forEach((p, i) => {
    p.ac = p.c;
    p.af = p.f;
    [p.c, p.f] = end[i];
    const x = p.c - p.ac,
      y = p.f - p.af;
    if (x || y) p.h = Math.atan2(x, y);
    p.jumpHeight = x || y ? 1 : 0;
    if (x || y) p.stubborn = 0;
  });
  for (const o of carts) {
    o.a = o.c;
    o.c = onCart(o.r, roundIndex);
  }
  phase = 'moving';
  tf = 0;
  J0.A.hit(0.05, 2400, 0.1, { type: 'bandpass', to: 1800 });
}
function settle(J) {
  phase = 'selectMove';
  for (const p of people) {
    if (p.crashed) {
      p.crashed = 0;
      if (p.n === 0) {
        notice = 'Coming through!';
        ta = 0.7;
        J.A.hit(0.12, 500, 0.3);
      }
    }
    if (
      carts.some(
        (o) =>
          (o.c[0] === p.c && o.c[1] === p.f) ||
          (o.a && o.a[0] === p.c && o.a[1] === p.f && o.c[0] === p.ac && o.c[1] === p.af),
      ) &&
      !p.stun
    ) {
      p.stun = 2;
      E.burst(p.x, 1, p.z, 14, COL[p.n][0], { speed: 4, glow: 0.1, size: 0.22, g: -12 });
      J.A.hit(0.3, 800, 0.4);
      if (p.n === 0) {
        notice = 'Down for two turns';
        ta = 1.2;
        E.shake(0.3);
      }
    }
  }
  const y = cellAt(people[0].c, people[0].f) === 'G',
    o = people.find((p) => p.n && cellAt(p.c, p.f) === 'G');
  if (y) {
    if (level === V.length - 1)
      return J.win('All aboard!', 'Three flights, three seats. Your sash is still spotless.');
    J.A.tone(523, 0.5, 0.2, { type: 'square', to: 784 });
    phase = 'boarding';
    tf = 0;
    notice = 'You boarded';
    ta = 1.2;
  } else if (o) J.lose('Gate closed', `${NOM[o.n]} boarded first. Use belts and wet tiles to save turns.`);
}

createGame({
  title: 'Final Call',
  tagline: 'Four mayors, one seat. Everyone moves at once. Reach the gate first.',
  help: [
    ['WASD', 'take a step'],
    ['Space', 'wait one turn'],
    ['Click', 'step toward the target'],
  ],
  touchHelp: [
    ['Tap', 'step toward the target'],
    ['Wait', 'skip a turn'],
  ],
  touch: { buttons: [['a', 'Wait']] },
  step: 1 / 60,
  theme: {
    font: '"VT323",ui-monospace,monospace',
    ink: '#fff6e6',
    background: '#1c2a30',
    accent: '#f4d048',
    onAccent: '#1c2a30',
  },
  engine: {
    yaw: 0.3,
    pitch: 0.72,
    viewHeight: 19,
    minWidth: 30,
    pixelsPerUnit: 15,
    shadowArea: 26,
    shaftTop: 8,
    maxBits: 700,
  },
  init(J) {
    J0 = J;
    if (!E) {
      E = J.E;
      art = createArt(E);
    }
    load(0);
  },
  update(dt, J) {
    const { I } = J;
    ta -= dt;
    tf += dt;
    if (phase === 'moving') {
      const k = clamp(tf / 0.24);
      for (const p of people) {
        p.x = X(p.ac) + (X(p.c) - X(p.ac)) * smooth(0, 1, k);
        p.z = Z(p.af) + (Z(p.f) - Z(p.af)) * smooth(0, 1, k);
      }
      if (k >= 1) settle(J);
      return;
    }
    if (phase === 'boarding') {
      if (tf > 1.3) load(level + 1);
      return;
    }
    const mayor = people[0];
    let d = -2;
    if (mayor.stun) d = tf > 0.45 ? -1 : -2;
    else if (I.hold('a')) d = -1;
    else if (Math.abs(I.x) + Math.abs(I.y) > 0.4) {
      const v = E.moveDir(I.x, I.y);
      d = Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? 0 : 1) : v.z > 0 ? 2 : 3;
    } else if (I.pointer.press) {
      const p = E.toGround(I.pointer.x, I.pointer.y, 0),
        x = p.x - mayor.x,
        z = p.z - mayor.z;
      d = Math.hypot(x, z) < 0.9 ? -1 : Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 1) : z > 0 ? 2 : 3;
    }
    if (d >= 0) {
      const [c, f] = destination(mayor.c, mayor.f, d);
      if (c === mayor.c && f === mayor.f) return;
    }
    if (d > -2) move(d);
  },
  draw(dt, t, J) {
    E.applyMood(PAL);
    E.focus.copy(spotlight);
    const k = phase === 'moving' ? clamp(tf / 0.24) : 1;
    art.draw(dt, t, { people, carts, minimap, k, moving: phase === 'moving', roundIndex, onCart });
    J.A.music(J.state === 'playing' ? 'toy' : null, 0.5 + level * 0.25);
    if (J.state !== 'menu')
      J.setHUD(
        `<div id="scoreboard"><b>${V[level].n}</b><br>Gate 9 · Turn ${roundIndex}</div>${ta > 0 ? `<div id="notice">${notice}</div>` : ''}`,
      );
  },
  tests: {
    player: () => ({ x: people[0].x, y: 0, z: people[0].z }),
    data: () => ({ level, roundIndex, phase }),
    badBot: () => ({ a: true }),
    bot() {
      const p = people[0];
      if (phase !== 'selectMove' || p.stun) return {};
      const d = decide(
        p.c,
        p.f,
        true,
        people.slice(1).map((q) => [q.c, q.f]),
      );
      if (d < 0) return { a: true };
      const v = V3(DIR[d][0], 0, DIR[d][1]);
      return { x: v.dot(E.right), y: v.dot(E.up) };
    },
  },
});
