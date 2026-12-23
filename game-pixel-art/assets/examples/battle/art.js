/* Broken Pass at dusk. Firelight casts long shadows across blue snow. Slightly emissive uniforms keep teams distinct. */
import { TAU, clamp, noise, seeded, MARK } from '../../engine/renderer.js';
import { mood } from '../../engine/moods.js';
import { build, tiles } from '../../engine/modeling.js';
import { N, GATE, WIDTH, FIRES, height, footprint, pines } from './field.js';

export const PAL = {
  ...mood('snow'),
  key: '#e8a4b4',
  keyPower: 0.5,
  keyDir: [-0.78, 0.4, 0.4],
  amb1: '#5c74b4',
  amb2: '#4c4870',
  ambPower: 0.56,
  cover: 0,
  snow: 0.55,
  clouds: 0.3,
  lamps: 1,
  exposure: 1,
  saturation: 0.94,
  bloom: 1,
  wind: 2,
  shadows: '#ccd8ff',
  highlights: '#fff2e4',
  sky1: '#27325c',
  sky2: '#a88aa8',
};
export const COL = [
  { c: '#c4302a', d: '#f4d890', o: '#7c1a20', k: '#e8dcc4' },
  { c: '#2c4c94', d: '#a8dcf4', o: '#182850', k: '#8a94b0' },
];
const G = { glow: 0.14 };

/* Weapon silhouettes and team colors */
const soldier = (t, { c, d, o, k }, team) =>
  build((b) => {
    for (const x of [-0.13, 0.13])
      b.box(x, 0, 0.02, 0.17, 0.14, 0.26, '#2c2428').box(x, 0.14, 0, 0.15, 0.24, 0.2, '#4a3e48');
    b.mat('fabric')
      .box(0, 0.34, 0, 0.5, 0.46, 0.34, c, G)
      .box(0, 0.28, 0, 0.56, 0.18, 0.4, o, G)
      .box(0, 0.36, 0.18, 0.2, 0.42, 0.02, d, G)
      .mat()
      .box(0, 0.5, 0, 0.54, 0.07, 0.38, '#4a3024');
    b.box(-0.3, 0.42, 0.02, 0.13, 0.36, 0.18, c, G)
      .box(0.3, 0.42, 0.06, 0.13, 0.36, 0.18, c, G)
      .box(0.31, 0.36, 0.1, 0.12, 0.12, 0.14, '#e8b48c');
    b.box(0, 0.8, 0.02, 0.3, 0.26, 0.28, '#e8b48c')
      .box(-0.07, 0.9, 0.17, 0.05, 0.06, 0.02, '#2a2028')
      .box(0.07, 0.9, 0.17, 0.05, 0.06, 0.02, '#2a2028');
    if (t === 'bow') {
      b.mat('fabric')
        .box(0, 0.96, -0.02, 0.38, 0.2, 0.38, o, G)
        .push(0, 1.1, -0.16, { rx: -0.7 })
        .cyl(0, 0, 0, 0.17, 0, 0.36, 6, o, G)
        .pop()
        .box(0, 0.78, -0.05, 0.4, 0.1, 0.36, o, G);
    } else {
      b.mat('metal');
      if (t === 'spear') b.cyl(0, 1, 0, 0.34, 0.3, 0.07, 10, k).cyl(0, 1.06, 0, 0.22, 0.04, 0.2, 10, k);
      else {
        b.box(0, 0.94, 0, 0.38, 0.22, 0.38, k)
          .box(0, 1.14, 0, 0.28, 0.08, 0.28, k)
          .mat()
          .box(0, 1.12, -0.02, 0.09, team ? 0.16 : 0.24, 0.36, team ? '#a8dcf4' : '#f4d050', G);
      }
    }
    b.mat('fabric')
      .push(0, 0.82, -0.19, { rx: 0.16 })
      .box(0, -0.62, -0.03, 0.48, 0.64, 0.05, o, { ...G, wind: 0.02 })
      .pop()
      .mat();
    if (t === 'spear')
      b.push(0.33, 0.5, 0.12, { rx: 1.15 })
        .mat('wood')
        .box(0, -0.7, 0, 0.07, 2.8, 0.07, '#8a6238')
        .mat('metal')
        .cyl(0, 2.1, 0, 0.1, 0, 0.4, 4, '#e8f0f8', { glow: 0.2 })
        .mat()
        .box(0, 1.86, 0, 0.16, 0.2, 0.02, c, G)
        .pop()
        .box(-0.33, 0.26, 0.2, 0.08, 0.62, 0.5, d, G)
        .box(-0.38, 0.3, 0.2, 0.03, 0.54, 0.1, c, G)
        .box(-0.38, 0.5, 0.2, 0.03, 0.1, 0.44, c, G);
    if (t === 'sword')
      b.push(0.34, 0.46, 0.18, { rx: 0.9 })
        .mat('metal')
        .box(0, 0, 0, 0.1, 0.95, 0.05, '#e8f0f8', { glow: 0.25 })
        .mat()
        .box(0, 0, 0, 0.3, 0.07, 0.1, '#d8a840')
        .pop()
        .push(-0.36, 0.56, 0.14)
        .rock(0, 0, 0, 0.1, 0.36, 0.36, c, { a: 0, j: 0.03, d: 2, glow: 0.14 })
        .rock(-0.05, 0, 0, 0.1, 0.22, 0.22, d, { a: 0, j: 0.03, d: 2, glow: 0.14 })
        .pop();
    if (t === 'bow')
      b.mat('wood')
        .tube(
          [
            [0.34, 0.06, 0.16],
            [0.34, 0.32, 0.42],
            [0.34, 0.84, 0.42],
            [0.34, 1.16, 0.16],
          ],
          0.045,
          5,
          '#a87440',
        )
        .mat()
        .box(0.34, 0.08, 0.15, 0.02, 1.06, 0.02, '#e8e0d0')
        .box(-0.04, 0.4, -0.28, 0.2, 0.5, 0.16, '#7a4a2a')
        .box(-0.04, 0.88, -0.28, 0.18, 0.14, 0.12, '#f0ece0');
  });

/* Trees and props */
const NI = '#dce6f6',
  NI2 = '#c2d2ee';
const pine = (sd, alt) =>
  build((b) => {
    b.mat('bark').cyl(0, 0, 0, 0.24, 0.14, 1.1, 7, '#54423e').mat();
    const L = 5 + alt;
    for (let i = 0; i < L; i++) {
      const y = 0.65 + i * 0.62,
        R = 1.5 - i * (1.3 / L),
        P = 9;
      for (let k = 0; k < P; k++) {
        const a = (k / P) * TAU + i * 0.5,
          g = a + (TAU / P) * 0.5,
          h = a + TAU / P,
          r1 = R * b.rnd.range(0.88, 1.12),
          c = b.rnd() < 0.5 ? '#2c5450' : '#24484a';
        b.tri(
          [0, y + 1, 0],
          [Math.cos(h) * R * 0.62, y + 0.2, Math.sin(h) * R * 0.62],
          [Math.cos(g) * r1, y - 0.16, Math.sin(g) * r1],
          c,
        ).tri(
          [0, y + 1, 0],
          [Math.cos(g) * r1, y - 0.16, Math.sin(g) * r1],
          [Math.cos(a) * R * 0.62, y + 0.2, Math.sin(a) * R * 0.62],
          c,
        );
        if (b.rnd() < 0.84)
          b.tri(
            [0, y + 1.04, 0],
            [Math.cos(h) * R * 0.44, y + 0.46, Math.sin(h) * R * 0.44],
            [Math.cos(g) * r1 * 0.84, y + 0.08, Math.sin(g) * r1 * 0.84],
            NI,
            { j: 0.03 },
          ).tri(
            [0, y + 1.04, 0],
            [Math.cos(g) * r1 * 0.84, y + 0.08, Math.sin(g) * r1 * 0.84],
            [Math.cos(a) * R * 0.44, y + 0.46, Math.sin(a) * R * 0.44],
            b.rnd() < 0.5 ? NI : NI2,
            { j: 0.03 },
          );
      }
    }
    b.cyl(0, 0.65 + L * 0.62, 0, 0.14, 0, 0.5, 5, NI);
  }, sd);
const birch = build((b) => {
  b.mat('bark');
  const c = '#a89a98',
    branch = (p, a, l, g, n) => {
      const q = [p[0] + Math.cos(a) * l * 0.6, p[1] + l * 0.8, p[2] + Math.sin(a) * l * 0.6];
      b.tube(
        [p, [(p[0] + q[0]) / 2 + 0.05, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q],
        [g, g * 0.8, g * 0.55],
        n ? 5 : 4,
        c,
      );
      if (n) for (let i = 0; i < 3; i++) branch(q, a + b.rnd.range(-1.3, 1.3), l * 0.62, g * 0.55, n - 1);
    };
  b.tube(
    [
      [0, 0, 0],
      [0.06, 1, 0],
      [0, 1.9, 0.05],
    ],
    [0.17, 0.14, 0.11],
    6,
    c,
  );
  for (let i = 0; i < 4; i++) branch([0, 1.2 + i * 0.22, 0.03], i * 1.6, 1.1, 0.08, 2);
}, 3);
const rock = build((b) =>
  b
    .mat('rock')
    .rock(0, 0.3, 0, 1, 0.7, 0.9, '#6c7088', { a: 0.3 })
    .mat('snow')
    .rock(0.02, 0.56, 0, 0.84, 0.5, 0.74, NI, { a: 0.25 }),
);
const bush = build((b) => {
  b.sway(0.4, 0);
  for (let i = 0; i < 9; i++) {
    const a = b.rnd() * TAU,
      r = b.rnd() * 0.3,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    b.tri(
      [x - 0.04, 0, z],
      [x + 0.04, 0, z],
      [x + b.rnd.range(-0.2, 0.2), b.rnd.range(0.35, 0.75), z],
      b.rnd() < 0.5 ? '#a08a6c' : '#7c7064',
      { up: true },
    );
  }
});
const stakes = build((b) => {
  b.mat('wood')
    .push(0, 0.5, 0, { rz: Math.PI / 2 })
    .cyl(0, -1.7, 0, 0.12, 0.12, 3.4, 6, '#7a5a40')
    .pop();
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      b.push(-1.4 + i * 0.56, 0.5, 0, { rx: s * 0.85 })
        .cyl(0, -0.62, 0, 0.07, 0.07, 1.5, 5, '#94704c')
        .cyl(0, 0.88, 0, 0.07, 0, 0.3, 5, '#d8c0a0')
        .pop();
});
const tent = (c, d) =>
  build((b) => {
    b.mat('fabric');
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1])
        b.quad(
          [s * 1.7, 0, -1.8 + i * 0.72],
          [s * 1.7, 0, -1.08 + i * 0.72],
          [0, 2.3, -1.08 + i * 0.72],
          [0, 2.3, -1.8 + i * 0.72],
          i % 2 ? c : d,
        );
    b.tri([-1.7, 0, 1.8], [1.7, 0, 1.8], [0, 2.3, 1.8], c)
      .mat()
      .tri([-0.62, 0.02, 1.83], [0.62, 0.02, 1.83], [0, 1.7, 1.83], '#ffb860', { glow: 1.3 });
    b.mat('snow');
    for (const s of [-1, 1])
      b.quad([s * 0.8, 1.26, -1.9], [s * 0.8, 1.26, 1.9], [0, 2.4, 1.9], [0, 2.4, -1.9], NI);
  });
const cart = (q) =>
  build((b) => {
    b.mat('wood').box(0, 0.6, 0, 1.5, 0.16, 2.6, '#7a5638');
    for (const s of [-1, 1])
      b.box(s * 0.72, 0.76, 0, 0.1, 0.5, 2.6, '#8a6240')
        .push(s * 0.92, 0.55, -0.5, { rz: Math.PI / 2 })
        .cyl(0, -0.06, 0, 0.58, 0.58, 0.12, 12, '#5a3e2c', { top: '#8a6a4a' })
        .pop();
    b.box(0, 0.5, 2, 0.12, 0.12, 1.7, '#7a5638').mat();
    if (q)
      for (let i = 0; i < 9; i++)
        b.rock(
          b.rnd.range(-0.5, 0.5),
          0.95 + b.rnd() * 0.4,
          b.rnd.range(-1, 1),
          0.24,
          0.34,
          0.24,
          i % 3 ? '#ff8a30' : '#ffc860',
          { glow: i % 3 ? 3 : 4.4, a: 0.4 },
        );
    else {
      b.mat('fabric');
      for (let i = 0; i < 5; i++)
        b.rock(
          b.rnd.range(-0.4, 0.4),
          1 + b.rnd() * 0.3,
          b.rnd.range(-0.9, 0.9),
          0.4,
          0.32,
          0.45,
          i % 2 ? '#a89070' : '#8a7660',
          { a: 0.15 },
        );
      b.mat('snow').rock(0, 1.5, 0, 0.6, 0.16, 1, NI);
    }
  });
const brazier = build((b) => {
  b.mat('metal');
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09;
    b.tube(
      [
        [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55],
        [Math.cos(a) * 0.2, 0.9, Math.sin(a) * 0.2],
        [Math.cos(a) * 0.5, 1.35, Math.sin(a) * 0.5],
      ],
      0.06,
      4,
      '#4a4650',
    );
  }
  b.cyl(0, 0.95, 0, 0.34, 0.62, 0.44, 9, '#4a4650').mat();
  for (let i = 0; i < 6; i++)
    b.rock(
      b.rnd.range(-0.3, 0.3),
      1.45 + b.rnd() * 0.2,
      b.rnd.range(-0.3, 0.3),
      0.18,
      0.3,
      0.18,
      i % 2 ? '#ff9438' : '#ffd070',
      { glow: i % 2 ? 3 : 4.5, a: 0.4 },
    );
});
const house = (w, h, p) =>
  build((b) => {
    b.mat('brick')
      .box(0, -1, 0, w, 1.6, 3.4, '#6c6878')
      .mat('fabric')
      .box(0, 0.6, 0, w - 0.1, h - 0.6, 3.3, p)
      .mat('wood');
    for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) b.box(x, 0.5, -1.68, 0.16, h - 0.4, 0.1, '#4a342c');
    b.box(0, h - 0.2, -1.68, w, 0.16, 0.1, '#4a342c').box(0, 0.5, -1.68, w, 0.16, 0.1, '#4a342c');
    b.mat('snow');
    const k = 1.9;
    b.quad(
      [-w / 2 - 0.4, h - 0.3, -2.1],
      [-w / 2 - 0.4, h + k, 0],
      [w / 2 + 0.4, h + k, 0],
      [w / 2 + 0.4, h - 0.3, -2.1],
      NI,
    )
      .quad(
        [w / 2 + 0.4, h - 0.3, 2.1],
        [w / 2 + 0.4, h + k, 0],
        [-w / 2 - 0.4, h + k, 0],
        [-w / 2 - 0.4, h - 0.3, 2.1],
        NI2,
      )
      .mat('fabric');
    for (const s of [-1, 1])
      b.tri([(s * w) / 2, h, -1.7], [(s * w) / 2, h, 1.7], [(s * w) / 2, h + k - 0.2, 0], p);
    b.mat('brick')
      .box(w * 0.28, h + 0.6, 0.6, 0.6, 1.9, 0.6, '#7a5a58')
      .mat('snow')
      .box(w * 0.28, h + 2.5, 0.6, 0.72, 0.14, 0.72, NI)
      .mat();
    for (const s of [-1, 1])
      for (const x of [-w * 0.26, w * 0.24])
        b.box(x, 1.2, s * 1.72, 0.72, 0.9, 0.06, '#ffc870', { glow: 1.7 })
          .box(x, 1.2, s * 1.76, 0.06, 0.9, 0.04, '#4a342c')
          .box(x, 1.62, s * 1.76, 0.72, 0.06, 0.04, '#4a342c')
          .box(x, 1.08, s * 1.82, 0.9, 0.12, 0.2, NI);
    b.box(0, 0.5, 1.72, 0.7, 1.4, 0.06, '#6a4030').box(0, h - 0.2, 1.68, w, 0.16, 0.1, '#4a342c');
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) b.box(x, 0.5, 1.68, 0.16, h - 0.4, 0.1, '#4a342c');
  });

export function createArt(E) {
  const r = seeded(12),
    pathLine = (x, z) => Math.abs(x + footprint(z)) + (noise(x * 0.9, z * 0.9) - 0.5) * 1.8,
    ice = (x, z) => Math.hypot((x - 21) / 5.2, (z + 13) / 3.6) + (noise(x * 0.5, z * 0.5) - 0.5) * 0.4;
  const groundLevel = (x, z) => (ice(x, z) < 1 ? Math.min(height(x, z), 0.32) : height(x, z)),
    floor = (x, y, z, ny) => {
      if (ice(x, z) < 0.96) return '#6c94c4';
      if (ny < 0.78) return '#7c84a4';
      const c = pathLine(x, z);
      if (c < 1.5 && z > -34) return noise(x * 1.2, z * 1.2) > 0.52 ? '#94888e' : '#7e747e';
      if (c < 2.4 && z > -34) return noise(x * 2, z * 2) > 0.5 ? '#a4a4b8' : '#bcc2d6';
      return noise(x * 0.22, z * 0.22) > 0.6 ? '#c4d2ec' : '#d2dcf0';
    };
  for (const g of tiles(110, 130, 5, groundLevel, floor, {
    j: 0.02,
    soft: true,
    mats: (x, y, z, ny) =>
      ice(x, z) < 0.96 ? 'wet' : ny < 0.78 ? 'rock' : pathLine(x, z) < 1.5 ? 'dirt' : 'snow',
  }))
    E.mesh(g, { cull: true });
  const I = (g, n = 1e9) => {
      const L = [];
      return {
        put: (...p) => {
          if (L.length < n) L.push(p);
        },
        get count() {
          return L.length;
        },
        end: () => E.scatter(g, L),
      };
    },
    PI = [pine(3, 0), pine(5, 1), pine(8, 2)].map((g) => I(g));
  for (const p of pines) PI[p.t].put(p.x, height(p.x, p.z) - 0.1, p.z, { ry: p.ry, s: p.s });
  PI.forEach((i) => i.end());
  const AB = I(birch, 40),
    RO = I(rock, 90),
    MA = I(bush, 420),
    ES = I(stakes, 16);
  for (let i = 0; i < 2600; i++) {
    const x = r.range(-40, 40),
      z = r.range(-40, 16),
      q = r(),
      y = groundLevel(x, z);
    if (ice(x, z) < 1.1 || pathLine(x, z) < 2) continue;
    if (q < 0.3 && noise(x * 0.2 + 9, z * 0.2) > 0.52)
      MA.put(x, y - 0.02, z, { ry: r() * TAU, s: r.range(0.6, 1.2) });
    else if (q < 0.34 && Math.abs(x) > WIDTH - 3)
      AB.put(x, y - 0.1, z, { ry: r() * TAU, s: r.range(1.1, 1.8) });
    else if (q > 0.95)
      RO.put(x, y - 0.12, z, { ry: r() * TAU, s: r.range(0.15, Math.abs(x) > WIDTH - 2 ? 1.5 : 0.42) });
  }
  for (const [x, z, a] of [
    [-15, 4.6, 0.3],
    [-11, 3.6, 0.1],
    [-7.4, 4.2, -0.1],
    [8, 4, 0.1],
    [11.8, 4.4, -0.1],
    [15.6, 5.4, -0.4],
  ])
    ES.put(x, height(x, z) - 0.05, z, { ry: a });
  [AB, RO, MA, ES].forEach((i) => i.end());

  /* Wall, towers and gate */
  E.mesh(
    build((b) => {
      const m = (x0, x1, h) => {
        b.mat('brick')
          .box((x0 + x1) / 2, -2, 0.1, x1 - x0, h + 2, 1.9, '#77758a')
          .mat('snow')
          .box((x0 + x1) / 2, h, 0.1, x1 - x0, 0.12, 1.9, NI);
        for (let x = x0; x < x1; x += 1.7)
          b.mat('brick')
            .box(x + 0.6, h, -0.7, 1.1, 0.85, 0.5, '#77758a')
            .mat('snow')
            .box(x + 0.6, h + 0.85, -0.7, 1.2, 0.16, 0.62, NI);
        b.mat('brick').box((x0 + x1) / 2, h - 0.5, -0.95, x1 - x0, 0.26, 0.24, '#8a889c');
      };
      m(-34, -4.6, 3);
      m(4.6, 34, 3);
      const tower = (x, R, h) => {
        b.mat('brick')
          .cyl(x, -2, 0, R * 1.1, R, h + 2, 14, '#7e7c90')
          .cyl(x, h - 0.3, 0, R * 1.16, R * 1.16, 1, 14, '#8a889c')
          .mat('snow')
          .cyl(x, h + 0.7, 0, R * 1.2, R * 1.2, 0.12, 14, NI)
          .mat('roof')
          .cyl(x, h + 0.8, 0, R * 1.3, 0, R * 1.7, 12, '#8e3a40')
          .mat('snow');
        for (let i = 0; i < 12; i++)
          if (i % 5) {
            const a = (i / 12) * TAU,
              g = ((i + 1) / 12) * TAU,
              q = 0.74 + (i % 3) * 0.1;
            b.tri(
              [x, h + 0.86 + R * 1.7, 0],
              [x + Math.cos(g) * R * q, h + 0.9 + R * 1.7 * (1 - q / 1.3), Math.sin(g) * R * q],
              [x + Math.cos(a) * R * q, h + 0.9 + R * 1.7 * (1 - q / 1.3), Math.sin(a) * R * q],
              NI,
            );
          }
        b.mat();
        for (const a of [-1.57, -2.3, -0.8, 1.57, 2.3, 0.8])
          b.push(x + Math.cos(a) * R, h - 2, Math.sin(a) * R, { ry: Math.PI / 2 - a })
            .box(0, 0, 0.02, 0.4, 0.8, 0.1, '#ffb858', { glow: 2 })
            .pop();
        b.box(x, h + R * 1.7, 0, 0.08, 1.8, 0.08, '#4a3a34')
          .sway(0.3, h + R * 1.7)
          .box(x + 0.5, h + R * 1.7 + 1.1, 0, 0.95, 0.6, 0.04, COL[0].c, { wind: 0.12, ...G })
          .sway();
      };
      tower(-4.6, 2, 6.2);
      tower(4.6, 2, 6.2);
      tower(-21, 1.7, 4.8);
      tower(21, 1.7, 4.8);
      b.mat('brick')
        .box(0, 4, 0, 7, 1.7, 1.7, '#7e7c90')
        .mat('snow')
        .box(0, 5.7, 0, 7, 0.14, 1.8, NI)
        .mat('wood')
        .box(0, -0.4, 0.3, 5.6, 4.5, 0.4, '#6a4a34')
        .mat('metal');
      for (const y of [0.5, 1.9, 3.3]) b.box(0, y, 0.06, 5.6, 0.22, 0.08, '#3a3640');
      for (let i = 0; i < 9; i++)
        for (const y of [0.55, 1.95, 3.35]) b.box(-2.5 + i * 0.62, y, 0, 0.1, 0.1, 0.06, '#a8a4b0');
      b.mat('fabric');
      for (const x of [-7.6, 7.6])
        b.quad(
          [x - 0.8, 3, -0.98],
          [x + 0.8, 3, -0.98],
          [x + 0.8, 0.6, -1.02],
          [x - 0.8, 0.6, -1.02],
          COL[0].c,
          { wind: 0.06, ...G },
        ).quad(
          [x - 0.3, 2.6, -1.03],
          [x + 0.3, 2.6, -1.03],
          [x + 0.3, 1.2, -1.06],
          [x - 0.3, 1.2, -1.06],
          COL[0].d,
          { wind: 0.06, ...G },
        );
      for (const x of [-27, -17, -12, -9.8, 9.8, 12, 17, 27])
        b.mat('wood')
          .push(x, 1.7, -0.98, { rx: -0.5 })
          .box(0, 0, 0, 0.1, 0.7, 0.1, '#5a3e2c')
          .pop()
          .mat()
          .rock(x, 2.6, -1.3, 0.16, 0.3, 0.16, '#ffb048', { glow: 4, a: 0.35 });
    }),
    { x: GATE.x, z: GATE.z + 1, y: height(0, 20) },
  );
  const y0 = height(0, 20);
  for (const x of [-27, -17, -12, 12, 17, 27]) E.lamp(x, y0 + 2.6, GATE.z - 0.8, '#ff9a48', 2.6, 0.16);
  for (const x of [-8.6, 8.6]) {
    E.mesh(brazier, { x, z: GATE.z - 2, y: height(x, 17.5), noFocus: true });
    E.lamp(x, height(x, 17.5) + 1.8, GATE.z - 2, '#ff9a48', 1.8, 0.14);
    E.spotlight(x, height(x, 17.5) + 2.3, GATE.z - 2, {
      target: [x * 0.8, 0, GATE.z - 7],
      color: '#ff9c50',
      power: 3.4,
      angle: 1.32,
      range: 19,
      flicker: 0.1,
    });
  }
  /* Village behind the wall */
  [
    [-25, 26, 4.6, 2.8],
    [-18.6, 25.4, 4, 3.2],
    [-12.6, 26.4, 4.6, 2.6],
    [-7.6, 29, 4, 3],
    [6.8, 25.8, 4.4, 3],
    [12.8, 26.6, 4.2, 2.6],
    [19, 25.6, 4.8, 3.2],
    [26, 27, 4.4, 2.8],
    [1, 30, 5, 3.4],
  ].forEach(([x, z, w, h], i) => {
    E.mesh(house(w, h, ['#c8b8a8', '#b89c8c', '#a8a8b8'][i % 3]), { x, z, y: y0, ry: ((i % 3) - 1) * 0.16 });
    E.lamp(x - w * 0.2, y0 + 1.6, z + 2.9, '#ffb860', 2.6, 0.02);
  });
  /* Enemy camp and debris */
  for (const [x, z, a] of [
    [-15, -27, 0.5],
    [-9.6, -29.4, 0.2],
    [9.6, -29, -0.2],
    [15.6, -27.4, -0.5],
    [21.4, -25, -0.8],
  ])
    E.mesh(tent(COL[1].c, '#8c9cc0'), { x, z, y: height(x, z), ry: a });
  for (const [x, z] of [
    [-12.4, -25.4],
    [12.6, -25.4],
  ]) {
    E.mesh(brazier, { x, z, y: height(x, z), s: 1.1, noFocus: true });
    E.lamp(x, height(x, z) + 1.8, z, '#ff9a48', 1.8, 0.14);
    E.spotlight(x, height(x, z) + 3, z, {
      target: [x * 0.8, 0, z + 5],
      color: '#ff9c50',
      power: 3,
      angle: 1.32,
      range: 17,
      flicker: 0.1,
    });
  }
  E.mesh(cart(0), { x: -23.4, z: -8, y: height(-23.4, -8), ry: 0.7 });
  E.mesh(cart(0), { x: 15.6, z: 14.6, y: height(15.6, 14.6), ry: 1.9 });
  FIRES.forEach(([x, z], i) => {
    const y = height(x, z);
    E.mesh(i ? brazier : cart(1), { x, z, y: y - (i ? 0 : 0.12), ry: 0.6, noFocus: true });
    E.lamp(x, y + 1.9, z, '#ff8c3c', i ? 1.7 : 2.4, 0.16);
    E.spotlight(x, y + (i ? 2.4 : 2.7), z, {
      target: [x - (i ? 0 : 0.6), y, z + 0.4],
      color: '#ff944a',
      power: i ? 3.2 : 5.2,
      angle: 1.4,
      range: i ? 17 : 24,
      flicker: 0.1,
    });
  });

  const model = [0, 1].map((k) =>
      Object.fromEntries(
        ['spear', 'sword', 'bow'].map((t) => [t, E.instanced(soldier(t, COL[k], k), N * 6)]),
      ),
    ),
    dart = E.instanced(
      build((b) =>
        b.box(0, 0, -0.35, 0.06, 0.06, 0.7, '#8a6a4a').box(0, 0, -0.68, 0.16, 0.16, 0.16, '#f4f4f0'),
      ),
      340,
    ),
    flag = COL.map(({ c, d, o }) =>
      E.instanced(
        build((b) => {
          b.mat('wood')
            .box(0, 0, 0, 0.1, 3.6, 0.1, '#7a5a40')
            .mat('metal')
            .cyl(0, 3.6, 0, 0.12, 0, 0.36, 5, '#f0d880')
            .mat('fabric');
          for (let i = 0; i < 6; i++)
            b.box(0.2 + i * 0.26, 2.4 + i * 0.03, 0, 0.27, 1.08 - i * 0.07, 0.05, i % 3 === 1 ? d : c, {
              wind: 0.07 * i,
              glow: 0.22,
            });
          b.box(0.2, 2.3, 0, 0.27, 0.1, 0.06, o, G);
        }),
        14,
      ),
    ),
    raven = E.instanced(
      build((b) => {
        b.box(0, 0, 0, 0.18, 0.16, 0.5, '#1c1c2c');
        for (const s of [-1, 1])
          b.tri([s * 0.08, 0.1, 0.16], [s * 0.08, 0.1, -0.16], [s * 0.9, 0.1, -0.1], '#24243a');
      }),
      7,
    ),
    embedded = [];

  return {
    trees: 0,
    pin(f) {
      embedded.push({ x: f.tx, z: f.tz, h: Math.atan2(f.tx - f.x, f.tz - f.z), t: 40 });
      if (embedded.length > 160) embedded.shift();
    },
    draw(dt, t, { squads, arrows, selected }) {
      for (const k of [0, 1]) {
        for (const q in model[k]) model[k][q].begin();
        flag[k].begin();
      }
      dart.begin();
      for (const e of squads) {
        const M = model[e.team][e.kindId];
        for (const s of e.troops) {
          const y = groundLevel(s.x, s.z),
            w = clamp((s.v || 0) / 2),
            c = 1 + s.impact * 1.1,
            a = s.attacks || 0;
          M.put(
            s.x + Math.sin(s.h) * a * 0.3,
            y + Math.abs(Math.sin(s.f)) * 0.16 * w,
            s.z + Math.cos(s.h) * a * 0.3,
            {
              ry: s.h,
              rx: w * 0.14 + a * 0.3 - s.impact * 0.25,
              rz: Math.sin(s.f) * 0.1 * w + Math.sin(t * 1.4 + s.f) * 0.02,
              s: 1.2,
              r: c,
              g: c,
              b: c,
            },
          );
          if (w > 0.5 && Math.random() < dt * 2)
            E.mark(MARK.shadow, s.x + (Math.random() - 0.5) * 0.3, y + 0.04, s.z, {
              r0: 0.15,
              life: 12,
              a: 0.42,
            });
          if ((w > 0.5 && Math.random() < dt * 1.6) || (e.fleeing && Math.random() < dt * 4))
            E.bit(s.x, y + 0.1, s.z, { color: '#dce8ff', s: 0.1, grow: 0.3, life: 0.5, vy: 0.8 });
          if (w < 0.2 && Math.random() < dt * 0.16)
            E.bit(s.x + Math.sin(s.h) * 0.3, y + 1, s.z + Math.cos(s.h) * 0.3, {
              color: '#c8d8f4',
              s: 0.08,
              grow: 0.22,
              life: 0.9,
              vy: 0.3,
              vx: Math.sin(s.h) * 0.4,
              vz: Math.cos(s.h) * 0.4,
            });
        }
        if (e.fleeing) continue;
        const y = groundLevel(e.x, e.z);
        flag[e.team].put(e.x, y, e.z, { ry: 0.22 });
        if (e === selected) {
          E.look.glow.setRGB(1, 0.72, 0.22);
          E.spot(MARK.ring, e.x, y + 0.15, e.z, 3.4 + Math.sin(t * 5) * 0.12, 0.9);
          E.light(e.x, y + 2.6, e.z, '#ffd070', 1.2);
          const o = e.order;
          if (o) {
            const x = o.obj ? o.obj.x : o.x,
              z = o.obj ? o.obj.z : o.z,
              n = Math.floor(Math.hypot(x - e.x, z - e.z) / 1.4);
            for (let i = 2; i < n; i++) {
              const k = (i + ((t * 1.5) % 1)) / n,
                a = e.x + (x - e.x) * k,
                b = e.z + (z - e.z) * k;
              E.spot(MARK.glow, a, groundLevel(a, b) + 0.15, b, 0.3, 1);
            }
          }
        }
      }
      for (const f of arrows) {
        const k = f.t,
          y1 = groundLevel(f.tx, f.tz) + 0.4,
          h = 1.2 + f.d * 2.6,
          vy = y1 - f.y + h * 4 * (1 - 2 * k),
          d = Math.hypot(f.tx - f.x, f.tz - f.z);
        dart.put(f.x + (f.tx - f.x) * k, f.y + (y1 - f.y) * k + h * 4 * k * (1 - k), f.z + (f.tz - f.z) * k, {
          ry: Math.atan2(f.tx - f.x, f.tz - f.z),
          rx: -Math.atan2(vy, d),
          glow: 1,
        });
      }
      for (const f of embedded)
        dart.put(f.x, groundLevel(f.x, f.z) + 0.42, f.z, { ry: f.h, rx: 1.05, s: 0.95 });
      for (const k of [0, 1]) {
        for (const q in model[k]) model[k][q].end();
        flag[k].end();
      }
      dart.end();
      FIRES.forEach(([x, z], i) => {
        const y = height(x, z) + 1.5;
        if (Math.random() < dt * (i ? 7 : 22))
          E.bit(x + (Math.random() - 0.5) * (i ? 0.5 : 1.4), y, z + (Math.random() - 0.5) * (i ? 0.5 : 1.6), {
            color: Math.random() < 0.5 ? '#ffb050' : '#ff7a30',
            glow: 5,
            s: 0.1,
            life: 1.6,
            vy: 1.8 + Math.random(),
            vx: 0.5,
            sway: 1,
          });
        if (!i && Math.random() < dt * 9)
          E.bit(x, y + 0.6, z, {
            color: '#5c5870',
            s: 0.26,
            grow: 0.5,
            life: 3,
            vy: 1.7,
            vx: 0.9,
            sway: 0.5,
          });
      });
      for (const x of [-12.6, -7.6, 6.8, 19])
        if (Math.random() < dt * 3)
          E.bit(x + 1.2, y0 + 5.4, 26.4, {
            color: '#8a8cac',
            s: 0.2,
            grow: 0.4,
            life: 3,
            vy: 1.1,
            vx: 0.7,
            sway: 0.4,
          });
      raven.begin();
      for (let i = 0; i < 7; i++) {
        const a = t * 0.22 + i * 0.9,
          o = 13 + (i % 3) * 3;
        raven.put(Math.cos(a) * o + 3, 9 + (i % 4) * 0.8, Math.sin(a) * o * 0.7 - 4, {
          ry: -a,
          rz: Math.sin(t * 5 + i * 2) * 0.4,
          s: 0.8,
        });
      }
      raven.end();
    },
  };
}
