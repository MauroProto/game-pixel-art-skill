/* Dust Cup at sunset. Towers, fires and headlights cast shadows against muted violet terrain. */
import { V3, TAU, clamp, mix, noise, seeded, MARK } from '../../engine/renderer.js';
import { mood } from '../../engine/moods.js';
import { build, curve, tiles } from '../../engine/modeling.js';
import { T, N, WIDTH, HILLS, L0, turn, nearest, elevation, groundLevel } from './track.js';

export const PAL = {
  ...mood('noon'),
  key: '#ffb084',
  keyPower: 1.25,
  keyDir: [-0.8, 0.36, 0.3],
  amb1: '#5a78d0',
  amb2: '#54486e',
  ambPower: 0.86,
  clouds: 0,
  shafts: 0.55,
  lamps: 1,
  exposure: 1.02,
  saturation: 0.92,
  bloom: 1.05,
  sky1: '#3a3266',
  sky2: '#c87a72',
  mistColor: '#8a6a90',
  shadows: '#ccd6ff',
  highlights: '#fff1dc',
  wind: 1.6,
};
export const CARS = [
  ['#12a0b8', '#fff2d8'],
  ['#d83a20', '#ffe9c8'],
  ['#f2c230', '#3a2a28'],
  ['#4e8a3a', '#fff0d0'],
  ['#e8e0d0', '#c23a2a'],
  ['#5a3a78', '#ffb060'],
];

/* Vehicles */
const auto = ([c, d], n) =>
  build((b) => {
    b.mat('paint')
      .box(0, 0.32, 0, 1.24, 0.4, 2.5, c)
      .box(0, 0.72, 0.98, 1.12, 0.06, 0.74, c)
      .box(0, 0.72, -1, 1.12, 0.1, 0.5, c);
    for (const x of [-0.6, 0.6]) for (const z of [-0.84, 0.84]) b.box(x, 0.58, z, 0.3, 0.2, 0.92, c); // Fenders
    b.push(0, 0, 0, { ry: -Math.PI / 2 })
      .mat('glass')
      .extrude(
        [
          [-1, 0.7],
          [0.66, 0.7],
          [0.28, 1.26],
          [-0.74, 1.26],
        ],
        1.06,
        '#24405a',
      )
      .mat('paint')
      .pop();
    b.box(0, 1.24, -0.22, 1.1, 0.1, 1.06, c);
    for (const x of [-0.5, 0.5])
      b.push(x, 0.7, 0.5, { rx: -0.6 })
        .box(0, 0, 0, 0.08, 0.66, 0.08, c)
        .pop()
        .box(x, 0.7, -0.66, 0.1, 0.56, 0.12, c);
    b.box(0, 0.79, 1, 0.34, 0.02, 0.7, d)
      .box(0, 1.34, -0.22, 0.34, 0.02, 1, d)
      .box(0, 0.82, -1, 0.34, 0.02, 0.5, d);
    b.box(0.625, 0.4, 0, 0.02, 0.26, 0.5, d)
      .box(-0.625, 0.4, 0, 0.02, 0.26, 0.5, d)
      .box(0.635, 0.44, 0, 0.02, 0.18, 0.1, '#2a2020')
      .box(-0.635, 0.44, 0, 0.02, 0.18, 0.1, '#2a2020');
    b.mat('metal')
      .box(0, 0.3, 1.34, 1.16, 0.26, 0.2, '#5a5452')
      .box(0, 0.3, -1.34, 1.16, 0.24, 0.18, '#5a5452')
      .box(0, 0.52, 1.42, 0.86, 0.07, 0.06, '#c8c0b8')
      .box(-0.3, 0.3, -1.46, 0.12, 0.1, 0.2, '#8a8480'); // Bumpers and exhaust
    b.box(0, 1.06, -1.18, 1.34, 0.07, 0.34, d)
      .box(-0.52, 0.78, -1.16, 0.07, 0.32, 0.1, '#3a3232')
      .box(0.52, 0.78, -1.16, 0.07, 0.32, 0.1, '#3a3232'); // Spoiler
    b.mat()
      .push(0.02, 1.4, -0.5, { rx: Math.PI / 2 })
      .cyl(0, -0.1, 0, 0.3, 0.3, 0.2, 8, '#26221f', { top: '#8a8078' })
      .pop(); // Roof spare
    for (const x of [-0.4, 0.4])
      b.box(x, 0.5, 1.27, 0.28, 0.2, 0.06, '#fff0c0', { glow: 3 }).box(
        x,
        0.52,
        -1.27,
        0.28,
        0.14,
        0.06,
        '#ff3018',
        { glow: 2 },
      );
    for (const x of [-0.36, -0.12, 0.12, 0.36])
      b.box(x, 1.32, 0.34, 0.17, 0.17, 0.12, '#fff0c0', { glow: 2.2 });
    b.box(-0.46, 0.8, -1.0, 0.03, 1.1, 0.03, '#2a2020')
      .sway(0.9, 1.6)
      .box(-0.46, 1.62, -1.16, 0.03, 0.24, 0.34, n % 2 ? '#ff5a30' : '#ffd040')
      .sway();
  });
const wheel = build((b) =>
  b
    .push(0, 0, 0, { rz: Math.PI / 2 })
    .mat('dirt')
    .cyl(0, -0.18, 0, 0.4, 0.4, 0.36, 10, '#2c2624', { top: '#38302c' })
    .mat('metal')
    .cyl(0, -0.2, 0, 0.2, 0.2, 0.4, 8, '#b8aea0')
    .pop(),
);

/* Vegetation */
const cactus = (r) =>
  build((b) => {
    b.mat('bark');
    const c = '#4c8a4c',
      q = { cap: true, j: 0.1 };
    b.tube(
      [
        [0, 0, 0],
        [0, 2.4, 0],
        [0, 3, 0],
      ],
      [0.36, 0.36, 0.14],
      9,
      c,
      q,
    );
    const ram = (s, y, h) =>
      b.tube(
        curve(
          [
            [0, y, 0],
            [s * 0.55, y + 0.05, 0.05],
            [s * 0.82, y + 0.3, 0.05],
            [s * 0.85, y + h, 0.05],
          ],
          6,
        ),
        [0.2, 0.22, 0.23, 0.23, 0.22, 0.2, 0.1],
        8,
        c,
        q,
      );
    ram(1, 1.05, 1.2);
    if (r) ram(-1, 1.5, 0.8);
    b.mat();
    for (const [x, y, z] of r
      ? [
          [0, 3.02, 0],
          [0.85, 2.28, 0.05],
          [-0.85, 2.32, 0.05],
        ]
      : [
          [0, 3.02, 0],
          [0.85, 2.28, 0.05],
        ])
      for (let i = 0; i < 5; i++)
        b.box(
          x + Math.cos(i * 1.26) * 0.12,
          y,
          z + Math.sin(i * 1.26) * 0.12,
          0.13,
          0.12,
          0.13,
          i % 2 ? '#ff5a9a' : '#ffd0dc',
          { glow: 0.2 },
        );
  });
const agave = build((b) => {
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      l = 0.5 + (i % 4) * 0.13;
    b.push(0, 0, 0, { ry: a })
      .tri([-0.09, 0, 0.05], [0.09, 0, 0.05], [0, l * (1.25 - i * 0.03), l], i % 3 ? '#6f9a7c' : '#8ab890', {
        glow: 0.05,
      })
      .pop();
  }
});
const barrel = build((b) =>
  b
    .mat('bark')
    .rock(0, 0.38, 0, 0.42, 0.46, 0.42, '#5a8a48', { a: 0.04 })
    .mat()
    .rock(0, 0.84, 0, 0.16, 0.1, 0.16, '#ffb040', { glow: 0.3 }),
);
const bush = (c1, c2, n, h) =>
  build((b) => {
    b.sway(0.5, 0);
    for (let i = 0; i < n; i++) {
      const a = b.rnd() * TAU,
        r = b.rnd() * 0.34,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        k = h * b.rnd.range(0.6, 1.1),
        t = b.rnd.range(-0.18, 0.18);
      b.tri([x - 0.05, 0, z], [x + 0.05, 0, z + 0.03], [x + t, k, z + t * 0.6], b.rnd() < 0.5 ? c1 : c2, {
        up: true,
        glow: 0.04,
      });
    }
  });
const stone = build((b) => b.mat('rock').rock(0, 0.3, 0, 1, 0.8, 0.9, '#8a6c5c', { top: '#b48664', a: 0.3 }));
const needle = build((b) => {
  b.mat('rock');
  let y = 0;
  const r = seeded(9);
  for (const [q, h] of [
    [1.5, 1.2],
    [1.05, 1],
    [1.25, 0.8],
    [0.8, 1],
    [1, 0.7],
    [0.6, 0.9],
  ]) {
    b.cyl(r.range(-0.1, 0.1), y, r.range(-0.1, 0.1), q, q * 0.92, h, 9, y % 2 < 1 ? '#8e6656' : '#a27a66', {
      j: 0.05,
    });
    y += h;
  }
  b.rock(0.15, y + 0.55, 0, 1.35, 0.75, 1.1, '#83604f', { top: '#b88464', a: 0.2, d: 2 });
});
const tumbleweed = build((b) => {
  for (let i = 0; i < 26; i++) {
    const p = V3(b.rnd() - 0.5, b.rnd() - 0.5, b.rnd() - 0.5).normalize(),
      q = V3(b.rnd() - 0.5, b.rnd() - 0.5, b.rnd() - 0.5).normalize();
    b.tube(
      [
        [p.x * 0.5, p.y * 0.5, p.z * 0.5],
        [q.x * 0.5, q.y * 0.5, q.z * 0.5],
      ],
      0.035,
      3,
      i % 2 ? '#a87a48' : '#c89a60',
    );
  }
});

/* Spectators and props */
const tire = build((b) => {
  for (let i = 0; i < 3; i++)
    b.mat('dirt').cyl(0, i * 0.34, 0, 0.52, 0.52, 0.3, 10, i % 2 ? '#e8dcc8' : i ? '#c8361e' : '#38302e', {
      top: '#241e1e',
    });
});
const fence = build((b) => {
  b.mat('wood');
  for (const x of [-0.95, 0.95]) b.box(x, 0, 0, 0.14, 1.3, 0.14, '#7a5238');
  b.mat();
  for (const z of [-0.08, 0.08]) {
    b.box(0, 0.62, z * 0.6, 2.3, 0.72, 0.06, '#fff0d8');
    for (const x of [-0.8, -0.05, 0.7])
      b.push(x, 0.98, z)
        .extrude(
          [
            [-0.32, -0.36],
            [0, -0.36],
            [0.32, 0.36],
            [0, 0.36],
          ],
          0.05,
          '#d8361e',
        )
        .pop();
  }
  b.box(0, 1.4, 0, 0.24, 0.2, 0.2, '#ff7a30', { glow: 2.2 });
});
const tower = build((b) => {
  b.mat('metal');
  for (const [x, z] of [
    [-0.4, -0.4],
    [0.4, -0.4],
    [0.4, 0.4],
    [-0.4, 0.4],
  ])
    b.tube(
      [
        [x * 1.7, 0, z * 1.7],
        [x * 0.6, 7, z * 0.6],
      ],
      0.07,
      4,
      '#7a7280',
    );
  for (let i = 0; i < 5; i++) {
    const k = 1.7 - i * 0.22,
      y = i * 1.35 + 0.4;
    b.tube(
      [
        [-0.4 * k, y, -0.4 * k],
        [0.4 * k, y + 0.9, -0.4 * k],
      ],
      0.04,
      3,
      '#7a7280',
    ).tube(
      [
        [-0.4 * k, y, 0.4 * k],
        [0.4 * k, y + 0.9, 0.4 * k],
      ],
      0.04,
      3,
      '#7a7280',
    );
  }
  b.box(0, 7, 0, 2.2, 1.1, 0.3, '#4a4450').mat();
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++)
      b.box(-0.78 + i * 0.52, 7.1 + j * 0.48, 0.2, 0.4, 0.38, 0.14, '#fff2cc', { glow: 4.5 });
});
const pennant = (() => {
  const C = ['#e8482c', '#f6c840', '#1fa0b0', '#fff0d8'];
  return build((b) => {
    b.mat('wood').box(0, 0, 0, 0.12, 3.4, 0.12, '#6a4a38').mat().sway(0.35, 1);
    for (let i = 0; i < 3; i++)
      b.tri([0.06, 3.3 - i * 0.06, 0], [0.06, 2.4 + i * 0.05, 0], [1.5, 2.85, 0], C[i], { wind: 0.22 });
  });
})();
const bow = build((b) => {
  for (const x of [-6.2, 6.2]) {
    b.mat('sheet').box(x, 0, 0, 1, 5.4, 1, '#f3e6cc').mat();
    for (let i = 0; i < 4; i++) b.box(x, 0.5 + i * 1.3, 0, 1.04, 0.6, 1.04, '#d8361e');
    for (const z of [-0.6, 0.6]) b.box(x, 5.2, z, 0.5, 0.4, 0.14, '#ffe9b0', { glow: 3 });
  }
  b.mat('sheet').box(0, 4.6, 0, 13.4, 1.4, 0.8, '#d8361e').mat();
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 2; j++)
      b.box(-6.3 + i * 0.6, 4.76 + j * 0.5, 0.42, 0.6, 0.5, 0.04, (i + j) % 2 ? '#fff6e4' : '#2a2226').box(
        -6.3 + i * 0.6,
        4.76 + j * 0.5,
        -0.42,
        0.6,
        0.5,
        0.04,
        (i + j) % 2 ? '#fff6e4' : '#2a2226',
      );
  for (let i = 0; i < 12; i++)
    b.box(-6 + i * 1.09, 6.02, 0.3, 0.18, 0.18, 0.18, i % 2 ? '#ffd070' : '#ff7a50', { glow: 3 });
});
const stands = build((b) => {
  const r = seeded(4),
    c = ['#e8d8b8', '#d8361e', '#2a7a94', '#f2c230', '#5a8a44', '#f0f0e8', '#d86a9a'];
  for (let i = 0; i < 4; i++) {
    b.mat('wood')
      .box(0, i * 0.7, -i * 1.1, 14, 0.7, 1.1, '#a8744e', { top: '#c08a5c' })
      .mat();
    for (let j = 0; j < 17; j++)
      if (r() > 0.16) {
        const x = -6.6 + j * 0.82,
          y = i * 0.7 + 0.7,
          k = r.pick(c);
        b.box(x, y, -i * 1.1, 0.44, 0.58, 0.34, k)
          .box(x, y + 0.58, -i * 1.1, 0.32, 0.32, 0.32, r.pick(['#d89a70', '#8a5a40', '#e8b890']))
          .box(x, y + 0.84, -i * 1.1 - 0.02, 0.36, 0.12, 0.38, r() < 0.5 ? k : r.pick(c));
        if (r() < 0.3) b.box(x + 0.26, y + 0.4, -i * 1.1, 0.12, 0.6, 0.12, k);
      }
  }
  b.mat('wood');
  for (const x of [-7, 7])
    b.box(x, 0, -3.6, 0.2, 5.6, 0.2, '#6a4a38').box(x, 0, 0.6, 0.2, 4.4, 0.2, '#6a4a38');
  b.mat();
  for (let i = 0; i < 14; i++)
    b.quad(
      [-7 + i, 4.4, 0.9],
      [-6 + i, 4.4, 0.9],
      [-6 + i, 5.6, -3.7],
      [-7 + i, 5.6, -3.7],
      i % 2 ? '#fff0d8' : '#e8482c',
      { wind: 0.05 },
    );
});
const tent = (c) =>
  build((b) => {
    const p = [
        [-1.6, 0, -1.4],
        [1.6, 0, -1.4],
        [1.6, 0, 1.4],
        [-1.6, 0, 1.4],
      ],
      t = [0, 2.3, 0];
    p.forEach((a, i) => {
      const q = p[(i + 1) % 4],
        m = [(a[0] + q[0]) / 2, 0, (a[2] + q[2]) / 2];
      b.mat('fabric').tri(a, t, m, c).tri(m, t, q, '#fff0d8');
    });
    b.mat().tri([-0.45, 0.02, 1.42], [0.45, 0.02, 1.42], [0, 1.2, 0.72], '#ffcf80', { glow: 1.4 });
  });
const truck = (c) =>
  build((b) => {
    b.mat('paint')
      .box(0, 0.4, 0, 1.6, 0.7, 3.4, c)
      .box(0, 1.1, -0.4, 1.5, 0.8, 2.4, '#fff0d8')
      .mat('glass')
      .box(0, 1.15, 0.82, 1.4, 0.6, 0.06, '#2a4a60')
      .box(0.76, 1.2, -0.4, 0.04, 0.45, 1.8, '#2a4a60')
      .box(-0.76, 1.2, -0.4, 0.04, 0.45, 1.8, '#2a4a60')
      .mat('wood')
      .box(0, 1.9, -0.4, 1.3, 0.14, 2, '#a8744e')
      .box(0.2, 2.04, -0.6, 0.8, 0.4, 0.9, '#c84a30')
      .mat();
    for (const x of [-0.75, 0.75])
      for (const z of [-1.1, 1.1])
        b.push(x, 0.4, z, { rz: Math.PI / 2 })
          .cyl(0, -0.14, 0, 0.42, 0.42, 0.28, 9, '#2a2422', { top: '#c8beb0' })
          .pop();
    for (const x of [-0.5, 0.5]) b.box(x, 0.7, 1.72, 0.28, 0.22, 0.05, '#fff0c0', { glow: 1.5 });
  });
const balloon = (c1, c2) =>
  build((b) => {
    const R = (t) =>
        3 *
        Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.62) *
        (t < 0.3 ? 0.42 + t * 1.93 : 1),
      G = 16,
      H = 14;
    b.mat('fabric');
    for (let i = 0; i < G; i++)
      for (let j = 0; j < H; j++) {
        const a = (i / G) * TAU,
          q = ((i + 1) / G) * TAU,
          t0 = j / H,
          t1 = (j + 1) / H,
          P = (t, g) => [Math.cos(g) * R(t), 3.2 + t * 6.6, Math.sin(g) * R(t)],
          z = j > 5 && j < 9 && (i + j) % 2;
        b.quad(P(t0, q), P(t0, a), P(t1, a), P(t1, q), z ? '#fff2da' : i % 2 ? c1 : c2, { glow: 0.1 });
      }
    b.mat('wood').box(0, 0, 0, 1.1, 0.9, 1.1, '#a8703c', { top: '#5a3a24' }).mat();
    for (const x of [-0.5, 0.5])
      for (const z of [-0.5, 0.5])
        b.tube(
          [
            [x, 0.8, z],
            [x * 2, 3.5, z * 2],
          ],
          0.05,
          3,
          '#4a3428',
        );
    b.box(0, 1.9, 0, 0.3, 0.3, 0.3, '#ffb040', { glow: 5 });
  });
const bird = build((b) => {
  b.box(0, 0, 0, 0.2, 0.16, 0.7, '#2a2226');
  for (const s of [-1, 1]) b.tri([s * 0.1, 0.1, 0.2], [s * 0.1, 0.1, -0.2], [s * 1.3, 0.1, -0.15], '#3a2e30');
});

export function createArt(E) {
  const r = seeded(21),
    col = (x, y, z, ny) => {
      if (ny < 0.8) return y > 5 ? '#a07866' : '#8e6656';
      const [i, d] = nearest(x, z);
      const e = d + (noise(x * 1.1, z * 1.1) - 0.5) * 1.7;
      if (e < WIDTH) return Math.abs(d - 1.6) < 0.5 ? '#685246' : e > WIDTH - 0.7 ? '#836a56' : '#765e4e';
      if (e < WIDTH + 1) return '#97806a';
      const g = noise(x * 0.12, z * 0.12) + (noise(x * 0.9, z * 0.9 + 40) - 0.5) * 0.3;
      return y > 3.4
        ? '#9c8672'
        : g > 0.62
          ? '#ae9a7a'
          : g > 0.5
            ? '#a48e70'
            : g < 0.3
              ? '#8c8262'
              : '#988266';
    };
  for (const g of tiles(L0 * 2, 200, 6, elevation, col, {
    j: 0.025,
    soft: true,
    mats: (x, y, z, ny) => (ny < 0.8 ? 'rock' : nearest(x, z)[1] < WIDTH + 0.6 ? 'dirt' : 'sand'),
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
    C1 = I(cactus(1), 60),
    C2 = I(cactus(0), 60),
    AG = I(agave, 130),
    BA = I(barrel, 90),
    M1 = I(bush('#c8a04c', '#e0c070', 9, 0.7), 900),
    M2 = I(bush('#6a8a5a', '#90a468', 10, 0.6), 900),
    P = I(stone, 420),
    S = I(needle, 26),
    G = I(tire, 80),
    F = I(fence, 40),
    B = I(pennant, 70);
  const planeLayer = (x, z) =>
      Math.abs(elevation(x + 0.8, z) - elevation(x - 0.8, z)) +
        Math.abs(elevation(x, z + 0.8) - elevation(x, z - 0.8)) <
      0.5,
    occupied = [],
    walkable = (x, z, q) => !occupied.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + q);
  /* Clearings for balloons and camps */
  const clearings = [];
  for (let x = -60; x <= 60; x += 4)
    for (let z = -60; z <= 60; z += 4) {
      const d = nearest(x, z)[1];
      if (
        d > 10 &&
        d < 15 &&
        planeLayer(x, z) &&
        elevation(x, z) < 3 &&
        !clearings.some((c) => Math.hypot(c[0] - x, c[1] - z) < 24)
      )
        clearings.push([x, z]);
    }
  const balloons = clearings.slice(0, 5).map(([x, z], i) => {
      occupied.push([x, z, 3]);
      return {
        x,
        z,
        y: elevation(x, z),
        m: E.mesh(
          balloon(
            ...[
              ['#e8482c', '#f6a03c'],
              ['#1f8fa0', '#6ad0c8'],
              ['#7a3a90', '#e86aa0'],
              ['#f2c230', '#e87830'],
              ['#d83a5a', '#fff0d8'],
            ][i],
          ),
          { x, z },
        ),
        f: i * 2,
      };
    }),
    fires = [];
  for (const [x, z] of clearings.slice(5, 10)) {
    occupied.push([x, z, 5]);
    [
      ['#c84a30', -2.6, 1],
      ['#2a7a94', 2.8, -0.6],
    ].forEach(([c, u, a]) =>
      E.mesh(tent(c), { x: x + u, z: z - 1, y: elevation(x + u, z - 1), ry: a * 0.5 }),
    );
    E.mesh(truck(['#d86a3a', '#3a8a90', '#c8a030'][fires.length % 3]), {
      x: x + 1,
      z: z - 4.4,
      y: elevation(x + 1, z - 4.4),
      ry: 1.3,
    });
    fires.push({ x, z: z + 1.6, y: elevation(x, z + 1.6) });
    E.mesh(
      build((b) => {
        b.mat('wood');
        for (let i = 0; i < 6; i++)
          b.push(0, 0.1, 0, { ry: i * 1.05 })
            .box(0.3, 0, 0, 0.7, 0.14, 0.14, '#4a3028')
            .pop();
        b.mat().rock(0, 0.32, 0, 0.26, 0.4, 0.26, '#ff9a30', { glow: 4, a: 0.4 });
      }),
      { x, z: z + 1.6, y: elevation(x, z + 1.6) },
    );
    E.lamp(x, elevation(x, z) + 1.3, z + 1.8, '#ff8a3a', 3, 0.16);
    E.spotlight(x, elevation(x, z) + 0.9, z + 1.6, {
      target: [x, elevation(x, z), z - 2],
      color: '#ff8438',
      power: 7,
      angle: 1.35,
      range: 15,
      flicker: 0.1,
    });
  }
  for (let i = 0; i < 14000; i++) {
    const x = r.range(-84, 84),
      z = r.range(-84, 84),
      d = nearest(x, z)[1],
      g = noise(x * 0.11 + 5, z * 0.11);
    if (d < WIDTH + 0.7 || !walkable(x, z, 0.6) || !planeLayer(x, z)) continue;
    const y = elevation(x, z),
      q = r();
    if (d < 7.6 && q < 0.5) {
      (r() < 0.6 ? M1 : P).put(x, y, z, {
        ry: r() * TAU,
        s: r() < 0.6 ? r.range(0.5, 0.9) : r.range(0.12, 0.3),
      });
      continue;
    }
    if (d < 7.8) continue;
    if (g > 0.5 && q < 0.42) M1.put(x, y, z, { ry: r() * TAU, s: r.range(0.7, 1.5) });
    else if (g < 0.42 && q < 0.22) M2.put(x, y, z, { ry: r() * TAU, s: r.range(0.7, 1.4) });
    else if (q < 0.45) P.put(x, y - 0.05, z, { ry: r() * TAU, s: r.range(0.12, 1.1) * r() + 0.12 });
    else if (q < 0.47) {
      C1.put(x, y - 0.1, z, { ry: r() * TAU, s: r.range(0.85, 1.4) });
      occupied.push([x, z, 0.8]);
    } else if (q < 0.49) {
      C2.put(x, y - 0.1, z, { ry: r() * TAU, s: r.range(0.7, 1.2) });
      occupied.push([x, z, 0.8]);
    } else if (q < 0.53) AG.put(x, y, z, { ry: r() * TAU, s: r.range(0.8, 1.5) });
    else if (q < 0.56) BA.put(x, y - 0.05, z, { s: r.range(0.7, 1.3) });
    else if (q > 0.994 && d > 10) {
      S.put(x, y - 0.3, z, { ry: r() * TAU, s: r.range(0.7, 1.15) });
      occupied.push([x, z, 2.4]);
    }
  }
  for (let i = 0; i < N; i += 7)
    if (T[i].bendCurve > 0.42) {
      const s = Math.sign(turn(T[(i + 6) % N].h - T[(i + N - 6) % N].h)) || 1,
        x = T[i].x - Math.cos(T[i].h) * s * 6.6,
        z = T[i].z + Math.sin(T[i].h) * s * 6.6;
      if (nearest(x, z)[1] < 6) continue;
      i % 3
        ? G.put(x, elevation(x, z), z, { ry: i })
        : F.put(x, elevation(x, z), z, { ry: T[i].h + Math.PI });
      if (!(i % 3) && F.count < 14) E.lamp(x, elevation(x, z) + 1.7, z, '#ff7a30', 1.4, 0.3);
    }
  for (let i = N - 34; i < N + 34; i += 5)
    for (const l of [-1, 1]) {
      const p = T[i % N],
        x = p.x + Math.cos(p.h) * 6.4 * l,
        z = p.z - Math.sin(p.h) * 6.4 * l;
      if (Math.abs(i - N) > 3) B.put(x, groundLevel(x, z) - 0.1, z, { ry: p.h * l });
    }
  for (const l of HILLS)
    for (const s of [-1, 1]) {
      const p = T[l],
        x = p.x + Math.cos(p.h) * 6 * s,
        z = p.z - Math.sin(p.h) * 6 * s;
      B.put(x, groundLevel(x, z) - 0.1, z, { ry: p.h });
    }
  /* Trackside floodlights stretch car shadows. */
  for (let i = 14; i < N; i += 48) {
    let b = null;
    for (const l of [-1, 1])
      for (let d = 7.6; d < 10; d += 0.6) {
        const p = T[i],
          x = p.x + Math.cos(p.h) * d * l,
          z = p.z - Math.sin(p.h) * d * l,
          y = elevation(x, z);
        if (nearest(x, z)[1] > 7 && y < 3 && (!b || y < b.y)) b = { x, z, y, p };
      }
    if (!b) continue;
    const h = Math.atan2(b.p.x - b.x, b.p.z - b.z);
    E.mesh(tower, { x: b.x, z: b.z, y: b.y - 0.2, ry: h, noFocus: true });
    E.spotlight(b.x + Math.sin(h) * 0.4, b.y + 7.4, b.z + Math.cos(h) * 0.4, {
      target: [b.p.x + Math.sin(h) * 2, b.y, b.p.z + Math.cos(h) * 2],
      color: '#ffc27a',
      power: 9,
      angle: 0.95,
      range: 26,
    });
    E.lamp(b.x + Math.sin(h), b.y + 7.4, b.z + Math.cos(h), '#ffcf90', 1.6, 0.01);
  }
  [C1, C2, AG, BA, M1, M2, P, S, G, F, B].forEach((i) => i.end());
  const m = T[0];
  E.mesh(bow, { x: m.x, z: m.z, y: elevation(m.x, m.z) - 0.2, ry: m.h });
  for (const l of [-1, 1])
    E.lamp(
      m.x + Math.cos(m.h) * 4.6 * l,
      elevation(m.x, m.z) + 4.2,
      m.z - Math.sin(m.h) * 4.6 * l + 0.8,
      '#ffd898',
      5,
      0.02,
    );
  for (const i of [8, N - 26]) {
    const p = T[i],
      x = p.x + Math.cos(p.h) * 10.5,
      z = p.z - Math.sin(p.h) * 10.5;
    E.mesh(stands, { x, z, y: groundLevel(x, z) - 0.4, ry: p.h - Math.PI / 2 });
  }
  /* Drive under the stone arch on the longest straight. */
  let k = 0,
    me = 9;
  for (let i = 60; i < N - 60; i++) {
    if (HILLS.some((l) => Math.abs(l - i) < 24)) continue;
    let c = 0;
    for (let j = -12; j <= 12; j += 4) c = Math.max(c, T[i + j].bendCurve);
    if (c < me) {
      me = c;
      k = i;
    }
  }
  const q = T[k];
  E.mesh(
    build((b) => {
      b.mat('rock').tube(
        curve(
          [
            [-9.5, -1, 0.4],
            [-8.4, 3.4, 0.2],
            [-5, 6.6, 0],
            [0, 7.6, 0],
            [5, 6.4, -0.2],
            [8.2, 3, -0.4],
            [9.4, -1, -0.4],
          ],
          18,
        ),
        [2.4, 2.2, 2, 1.9, 1.7, 1.5, 1.35, 1.25, 1.2, 1.2, 1.25, 1.35, 1.5, 1.7, 1.9, 2, 2.2, 2.4, 2.5],
        9,
        '#8e6656',
        { j: 0.06 },
      );
      for (const [x, y, z, s] of [
        [-8.6, 0.2, 1.8, 1.4],
        [8.8, 0.1, 1.7, 1.2],
        [9.2, 0.2, -2, 1.5],
        [-9, 0, -1.8, 1.1],
      ])
        b.rock(x, y, z, s, s * 0.8, s, '#83604f', { top: '#b08062', d: 2 });
    }),
    { x: q.x, z: q.z, y: elevation(q.x, q.z), ry: q.h },
  );

  const models = CARS.map((c, i) => E.mesh(auto(c, i))),
    wheels = E.instanced(wheel, 24),
    birds = E.instanced(bird, 8),
    tumbleweeds = E.instanced(tumbleweed, 6),
    R = Array.from({ length: 6 }, () => ({ x: 1e4, z: 0, v: 0, f: 0 }));
  const dust = (a, k) => {
    const s = Math.sin(a.h),
      c = Math.cos(a.h),
      u = Math.random() - 0.5;
    E.bit(a.x - s * 1.1 + c * u, a.y + 0.15, a.z - c * 1.1 - s * u, {
      color: Math.random() < 0.4 ? '#d8b490' : Math.random() < 0.5 ? '#b08c74' : '#8c6c60',
      s: (0.08 + Math.random() * Math.random() * 0.22) * k,
      grow: 0.42 * k,
      life: 0.5 + Math.random() * 0.8,
      vx: a.vx * 0.18 + Math.random() - 0.5,
      vz: a.vz * 0.18 + Math.random() - 0.5,
      vy: 0.5 + Math.random() * 1.5,
      sway: 0.4,
    });
  };

  return {
    dust,
    draw(dt, t, cars, driver, live) {
      wheels.begin();
      for (const a of cars) {
        const m = models[a.i],
          s = Math.sin(a.h),
          c = Math.cos(a.h),
          gf = groundLevel(a.x + s, a.z + c),
          gb = groundLevel(a.x - s, a.z - c),
          gl = groundLevel(a.x + c * 0.8, a.z - s * 0.8),
          gr = groundLevel(a.x - c * 0.8, a.z + s * 0.8),
          en = a.air < 0.05;
        m.position.set(a.x, a.y, a.z);
        m.rotation.set(
          -a.pitch.update(en ? Math.atan2(gf - gb, 2) : clamp(a.vy * 0.03, -0.25, 0.2), dt || 0.001),
          a.h,
          a.roll.update(
            (en ? Math.atan2(gl - gr, 1.6) : 0) + clamp((a.vl || 0) * 0.03, -0.16, 0.16),
            dt || 0.001,
          ),
          'YXZ',
        );
        for (const [x, z] of [
          [-0.62, 0.84],
          [0.62, 0.84],
          [-0.62, -0.84],
          [0.62, -0.84],
        ])
          wheels.put(
            a.x + c * x + s * z,
            a.y + 0.38 + (en ? (z > 0 ? gf - a.y : gb - a.y) * 0.7 : -0.12),
            a.z - s * x + c * z,
            { ry: a.h, rx: a.turnR },
          );
        if (a !== driver) E.light(a.x + s * 2.6, a.y + 0.7, a.z + c * 2.6, '#ffdf9c', 2);
        E.light(
          a.x - s * 1.7,
          a.y + 0.6,
          a.z - c * 1.7,
          a.turbo > 0 ? '#ff9a30' : '#ff4020',
          a.turbo > 0 ? 5 : 1.1,
        );
        if (live && en && (a.vf > 4 || a.drifting)) {
          const n = dt * (a.drifting ? 190 : 80);
          for (let i = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i > 0; i--)
            dust(a, a.drifting ? 1.4 : 0.9);
        }
        if (live && a.drifting && Math.random() < dt * 60)
          for (const x of [-0.6, 0.6])
            E.mark(MARK.shadow, a.x - s * 0.8 + c * x, a.y + 0.05, a.z - c * 0.8 - s * x, {
              r0: 0.22,
              life: 8,
              a: 0.55,
            });
        if (a.turbo > 0 && live)
          for (const x of [-0.3, 0])
            E.bit(a.x + c * x - s * 1.5, a.y + 0.42, a.z - s * x - c * 1.5, {
              color: Math.random() < 0.5 ? '#ffd060' : '#ff7a30',
              glow: 5,
              s: 0.24,
              life: 0.24,
              vx: -s * 5,
              vz: -c * 5,
            });
        if (a.drifting && a.charge > 0.4 && Math.random() < dt * 40)
          E.bit(a.x - s, a.y + 0.15, a.z - c, {
            color: a.charge > 0.9 ? '#ff9a40' : '#8ae8ff',
            glow: 5,
            s: 0.12,
            life: 0.35,
            g: -9,
            vx: (Math.random() - 0.5) * 6,
            vz: (Math.random() - 0.5) * 6,
            vy: 2.6,
          });
      }
      wheels.end();
      /* Headlights catch airborne dust. */
      const s = Math.sin(driver.h),
        c = Math.cos(driver.h);
      E.beam.pos.set(driver.x + s * 1.5, driver.y + 0.75, driver.z + c * 1.5);
      E.beam.target.set(driver.x + s * 9, driver.y - 0.3, driver.z + c * 9);
      Object.assign(E.beam, { power: 2.6, angle: 0.34, range: 12, color: '#ffe8b4' });
      E.seeThrough(driver, Math.abs(driver.k - k) < 12 ? 2.6 : 0);
      for (const g of balloons) {
        g.m.position.y = g.y + 1.4 + Math.sin(t * 0.5 + g.f) * 0.7;
        g.m.rotation.y = t * 0.08 + g.f;
        E.light(g.x, g.m.position.y + 3, g.z, '#ffa040', 2.2 + (Math.sin(t * 0.7 + g.f * 3) > 0.6 ? 4 : 0));
      }
      for (const f of fires)
        if (Math.random() < dt * 9)
          E.bit(f.x, f.y + 0.5, f.z, {
            color: '#ffa040',
            glow: 5,
            s: 0.1,
            life: 1.3,
            vy: 1.6,
            vx: 0.3,
            sway: 1,
          });
      birds.begin();
      for (let i = 0; i < 6; i++) {
        const a = t * 0.28 + i * 0.8,
          o = 9 + (i % 3) * 2.4,
          x = E.focus.x + Math.cos(a) * o + 4,
          z = E.focus.z + Math.sin(a) * o - 6;
        birds.put(x, 9 + (i % 4) * 0.7, z, { ry: -a, rz: Math.sin(t * 3 + i * 2) * 0.22, s: 0.5 });
      }
      birds.end();
      tumbleweeds.begin();
      for (const q of R) {
        if (Math.hypot(q.x - E.focus.x, q.z - E.focus.z) > 34) {
          q.x = E.focus.x - 26 + Math.random() * 10;
          q.z = E.focus.z + (Math.random() - 0.5) * 44;
          q.v = 2.4 + Math.random() * 2.6;
        }
        q.x += q.v * dt;
        q.z += Math.sin(t + q.v * 9) * dt;
        q.f += q.v * dt * 1.9;
        tumbleweeds.put(q.x, groundLevel(q.x, q.z) + 0.5 + Math.abs(Math.sin(q.f * 0.7)) * 0.5, q.z, {
          rz: -q.f,
        });
      }
      tumbleweeds.end();
      E.ambient('petals', dt, {
        rate: 9,
        area: 20,
        y: groundLevel(E.focus.x, E.focus.z) - 2,
        color: '#ffd8a0',
      });
    },
  };
}
