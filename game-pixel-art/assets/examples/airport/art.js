/* Morning terminal. An invisible roof channels daylight through windows and skylights onto polished tiles. */
import { TAU, clamp, damp, angDiff, seeded, MARK } from '../../engine/renderer.js';
import { mood } from '../../engine/moods.js';
import { build, curve } from '../../engine/modeling.js';

export const W = 13,
  H = 7,
  X = (c) => (c - 6) * 2,
  Z = (f) => (f - 3) * 2,
  DIR = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  CIN = { '>': 0, '<': 1, v: 2, '^': 3 };
export const PAL = {
  ...mood('noon'),
  key: '#ffdca4',
  keyPower: 3,
  keyDir: [-0.62, 0.56, -0.42],
  amb1: '#6f98c0',
  amb2: '#6a6478',
  ambPower: 0.95,
  shafts: 0.34,
  lamps: 1,
  clouds: 0.25,
  exposure: 1.04,
  saturation: 1,
  bloom: 1,
  sky1: '#8fb4cc',
  sky2: '#f0e4cc',
  mistColor: '#c8d4d8',
  shadows: '#d8e4ff',
  highlights: '#fff6e4',
};
export const COL = [
  ['#cc2a72', '#f6e6d0'],
  ['#5c7a44', '#d8c49a'],
  ['#8a5c3c', '#e0c8a0'],
  ['#4e5670', '#b8c0d0'],
];
const PE = '#2e6a74',
  CR = '#e8e0d0',
  MA = '#cc2a72',
  AM = '#f0b41c',
  OS = '#22303a';

const number9 = (b, x, y, z, s, c, g) =>
  [
    [0, 4],
    [1, 4],
    [2, 4],
    [0, 3],
    [2, 3],
    [0, 2],
    [1, 2],
    [2, 2],
    [2, 1],
    [0, 0],
    [1, 0],
    [2, 0],
  ].forEach(([i, j]) => b.box(x + (i - 1) * s, y + j * s, z, s * 0.96, s * 0.96, 0.06, c, { glow: g }));
const plant = (b, x, y, z, s, sd) => {
  const r = seeded(sd);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      l = r.range(0.7, 1.15) * s;
    b.tube(
      curve(
        [
          [x, y, z],
          [x + Math.cos(a) * l * 0.4, y + l * 1.1, z + Math.sin(a) * l * 0.4],
          [x + Math.cos(a) * l, y + l * (0.9 + r() * 0.3), z + Math.sin(a) * l],
        ],
        5,
      ),
      [0.04, 0.1, 0.15, 0.14, 0.08, 0.02],
      4,
      r.pick(['#3f8a50', '#5aa85c', '#2f7048']),
      { glow: 0.05 },
    );
  }
};
const bodyPart = (b, c, p, h) =>
  b
    .box(-0.15, 0, 0, 0.2, 0.46, 0.24, p)
    .box(0.15, 0, 0, 0.2, 0.46, 0.24, p)
    .box(-0.15, 0, 0.05, 0.22, 0.1, 0.34, '#2a2226')
    .box(0.15, 0, 0.05, 0.22, 0.1, 0.34, '#2a2226')
    .mat('fabric')
    .box(0, 0.44, 0, 0.62, 0.64, 0.4, c)
    .mat()
    .box(0, 1.08, 0, 0.44, 0.42, 0.4, h);

/* Per-flight scenery */
export const furniture = (minimap) =>
  build((b) => {
    const r = seeded(9),
      en = (c, f) => minimap[f]?.[c];
    for (let c = 0; c < W; c++)
      for (let f = 0; f < H; f++) {
        const k = en(c, f),
          x = X(c),
          z = Z(f),
          t = (c * 7 + f * 3) % 4;
        if (k === '#') {
          b.push(x, 0, z);
          if (t === 0) {
            b.mat('wood')
              .box(0, 0, 0, 1.9, 1, 1.5, '#9a6a44')
              .mat('paint')
              .box(0, 1, 0, 2, 0.1, 1.6, CR)
              .mat('metal')
              .box(0, 0.12, 0.77, 1.7, 0.1, 0.04, '#c8b890')
              .mat()
              .box(-0.4, 1.1, -0.2, 0.7, 0.5, 0.08, OS)
              .box(-0.4, 1.16, -0.14, 0.6, 0.38, 0.02, '#8ae8e0', { glow: 1.1 })
              .box(-0.55, 1.42, -0.12, 0.2, 0.05, 0.01, '#fff', { glow: 1.6 })
              .box(-0.36, 1.3, -0.12, 0.4, 0.04, 0.01, '#fff', { glow: 1.4 })
              .box(0.35, 1.1, 0.2, 0.5, 0.05, 0.34, '#f4f0e4')
              .box(0.7, 1.1, -0.3, 0.16, 0.26, 0.16, '#c8402c')
              .box(0.7, 1.36, -0.3, 0.05, 0.2, 0.05, '#5aa85c');
            b.mat('fabric')
              .box(0.1, 1.02, -0.62, 0.5, 0.5, 0.26, '#2c4a6a')
              .mat()
              .box(0.1, 1.52, -0.62, 0.36, 0.34, 0.3, '#e0aa84')
              .box(0.1, 1.78, -0.64, 0.4, 0.14, 0.34, '#4a2c22');
          }
          if (t === 1) {
            for (const q of [-0.5, 0.5]) {
              b.mat('paint')
                .box(q, 0, 0, 0.74, 1.3, 0.7, PE)
                .push(q, 1.24, 0.1, { rx: -0.5 })
                .mat()
                .box(0, 0, 0, 0.72, 0.7, 0.1, OS)
                .box(0, 0.07, 0.06, 0.6, 0.54, 0.02, '#7ad8f0', { glow: 1.2 })
                .box(0, 0.42, 0.08, 0.44, 0.1, 0.01, '#fff', { glow: 1.5 })
                .box(-0.12, 0.16, 0.08, 0.2, 0.16, 0.01, AM, { glow: 1.5 })
                .pop()
                .box(q, 0.6, 0.37, 0.3, 0.06, 0.04, '#5affb0', { glow: 1.6 });
            }
            b.mat('metal').box(0, 0, -0.5, 1.9, 0.2, 0.5, '#5c6a72');
          }
          if (t === 2) {
            b.mat('wood').box(0, 0, 0, 1.9, 0.5, 1.6, '#b88a5c').box(0, 0.5, -0.5, 1.9, 1.3, 0.16, '#a87a50');
            for (let i = 0; i < 3; i++) {
              b.box(0, 0.5 + i * 0.42, -0.2 + i * -0.02, 1.9, 0.06, 0.5, '#c89a68').mat();
              for (let j = 0; j < 7; j++)
                b.box(
                  -0.78 + j * 0.26,
                  0.56 + i * 0.42,
                  -0.18,
                  0.15,
                  0.2 + r() * 0.1,
                  0.14,
                  r.pick(['#d8483a', '#f0b41c', '#3a9a9a', '#e88aa8', '#5a8a44', '#7a5aa0', '#f4ecd8']),
                  { glow: 0.08 },
                );
              b.mat('wood');
            }
            for (let j = 0; j < 5; j++)
              b.mat().box(
                -0.7 + j * 0.35,
                0.5,
                0.46,
                0.26,
                0.12 + r() * 0.16,
                0.34,
                r.pick(['#e8c060', '#d86a4a', '#6ab0b0']),
              );
            b.box(0, 1.82, -0.42, 1.8, 0.06, 0.3, '#fff0c8', { glow: 1.6 });
          }
          if (t === 3) {
            b.mat('concrete')
              .box(0, 0, 0, 1.8, 0.62, 1.6, '#c8c0b4')
              .mat('dirt')
              .box(0, 0.6, 0, 1.56, 0.04, 1.36, '#5a4434')
              .mat();
            plant(b, -0.4, 0.6, 0, 1, c + f);
            plant(b, 0.45, 0.6, 0.1, 0.8, c * 3 + f);
            for (let i = 0; i < 6; i++)
              b.rock(
                r.range(-0.7, 0.7),
                0.68,
                r.range(-0.5, 0.6),
                0.12,
                0.12,
                0.12,
                r.pick(['#ff7ab0', '#fff0d0', '#ffc040']),
                { glow: 0.1, d: 0 },
              );
          }
          b.pop();
        }
        if (k === '=') {
          b.push(x, 0, z).mat('metal');
          for (const q of [-0.7, 0.7])
            b.box(0, 0, q, 1, 0.1, 0.1, '#98a4a8').box(0, 0.1, q, 0.1, 0.28, 0.1, '#98a4a8');
          b.mat('fabric');
          for (const q of [-0.46, 0.46])
            b.box(0.06, 0.36, q, 1.2, 0.16, 0.82, '#d8703c')
              .push(-0.56, 0.46, q, { rz: 0.16 })
              .box(0, 0, 0, 0.15, 0.82, 0.82, '#c4602e')
              .pop();
          b.mat('metal')
            .box(0, 0.5, 0, 1, 0.34, 0.06, '#98a4a8')
            .box(0, 0.5, 0.92, 1, 0.34, 0.06, '#98a4a8')
            .box(0, 0.5, -0.92, 1, 0.34, 0.06, '#98a4a8')
            .mat();
          if ((c + f) % 3) {
            const q = (c + f) % 2 ? 0.46 : -0.46,
              cl = r.pick(['#5a7a9a', '#a85a6a', '#d8b860', '#6a9a7a']);
            b.push(0.05, 0.5, q, { ry: Math.PI / 2 })
              .mat('fabric')
              .box(0, 0, 0.02, 0.56, 0.62, 0.36, cl)
              .mat()
              .box(0, 0.62, 0.02, 0.4, 0.4, 0.38, '#e0aa84')
              .box(0, 0.92, -0.02, 0.44, 0.14, 0.44, r.pick(['#3a2a28', '#a8663a', '#d8c090']))
              .box(-0.13, -0.02, 0.34, 0.2, 0.16, 0.5, '#3a4458')
              .box(0.13, -0.02, 0.34, 0.2, 0.16, 0.5, '#3a4458')
              .box(-0.13, -0.44, 0.54, 0.18, 0.44, 0.18, '#3a4458')
              .box(0.13, -0.44, 0.54, 0.18, 0.44, 0.18, '#3a4458')
              .push(0, 0.3, 0.52, { rx: -0.5 })
              .box(0, 0, 0, 0.66, 0.44, 0.03, '#f4f0e4')
              .box(-0.16, 0.26, 0.02, 0.24, 0.1, 0.01, '#4a4a50')
              .box(0.14, 0.1, 0.02, 0.24, 0.2, 0.01, '#a8a49c')
              .pop()
              .pop();
          }
          b.pop();
        }
        if (CIN[k] !== undefined) {
          const h = k === '>' || k === '<',
            l = [
              [0, 1],
              [0, -1],
            ];
          b.mat('metal').box(x, 0, z, h ? 2 : 1.74, 0.06, h ? 1.74 : 2, '#2c3238');
          for (const [, s] of l) {
            b.mat('glass')
              .box(
                h ? x : x + s * 0.92,
                0.06,
                h ? z + s * 0.92 : z,
                h ? 2 : 0.05,
                0.5,
                h ? 0.05 : 2,
                '#a8d0d4',
              )
              .mat('paint')
              .box(h ? x : x + s * 0.92, 0.56, h ? z + s * 0.92 : z, h ? 2 : 0.16, 0.1, h ? 0.16 : 2, OS)
              .mat()
              .box(
                h ? x : x + s * 0.82,
                0.07,
                h ? z + s * 0.82 : z,
                h ? 2 : 0.05,
                0.03,
                h ? 0.05 : 2,
                '#6affb0',
                { glow: 1.8 },
              );
          }
        }
        if (k === '~') {
          b.mat('wet').box(x, 0, z, 1.98, 0.025, 1.98, '#8cb8c8').mat();
          if (en(c, f - 1) !== '~' && en(c - 1, f) !== '~')
            for (const s of [-1, 1])
              b.push(x - 0.7, 0, z - 0.74, { rx: s * 0.24 })
                .box(0, 0, s * 0.17, 0.44, 0.72, 0.04, '#f8d020')
                .box(0, 0.3, s * 0.17 + s * 0.03, 0.2, 0.2, 0.02, OS)
                .pop();
        }
        if (k === 'G')
          b.mat('fabric')
            .box(x, 0, z, 1.98, 0.04, 1.98, MA)
            .mat()
            .box(x, 0.04, z + (en(c, f + 1) === 'G' ? -0.94 : 0.94), 1.98, 0.03, 0.08, '#ffd8a0', {
              glow: 1.4,
            });
      }
  });

/* Permanent terminal fixtures */
function hall(b) {
  const r = seeded(3);
  b.mat('tile').box(4, -0.5, 26, 64, 0.5, 70, '#bdb4a6', { j: 0 }).mat('paint');
  for (const x of [-13.4, 13.6]) b.box(x, 0, 3.4, 0.22, 0.02, 24, PE);
  for (const z of [-7.6, 7.6]) b.box(0, 0, z, 27, 0.02, 0.22, PE); // Floor trim
  b.mat('fabric')
    .box(1, 0, 11.4, 19, 0.03, 3.4, '#8a3a56')
    .box(1, 0.01, 11.4, 18.4, 0.03, 2.8, '#a84a68')
    .mat();
  /* Window frames with clear sky between mullions */
  const ven = (x, z, ry, n) => {
    b.push(x, 0, z, { ry })
      .mat('concrete')
      .box(n * 1.95, 0, 0, n * 3.9, 0.55, 0.5, '#c8c4bc')
      .mat('paint')
      .box(n * 1.95, 7.4, 0, n * 3.9 + 0.4, 0.8, 0.7, PE);
    for (let i = 0; i <= n; i++) b.box(i * 3.9, 0, 0, 0.34, 7.6, 0.5, CR);
    for (let i = 0; i < n; i++) {
      for (const y of [2.8, 5.2]) b.box(i * 3.9 + 1.95, y, 0, 3.6, 0.1, 0.14, CR);
      b.box(i * 3.9 + 1.95, 0.5, 0, 0.1, 7, 0.14, CR);
    }
    b.mat().pop();
  };
  ven(-15.4, -9, 0, 10);
  ven(-15.4, 14.4, Math.PI / 2, 6);
  for (const [x, z] of [
    [-8, -6.7],
    [4, -6.7],
    [16.6, -6.7],
    [-13.9, 9.4],
    [16.4, 9.4],
  ]) {
    b.mat('concrete')
      .cyl(x, 0, z, 0.62, 0.52, 7.6, 14, '#d8d2c6')
      .mat('metal')
      .cyl(x, 0, z, 0.74, 0.74, 0.3, 14, '#a8a088')
      .mat();
    b.cyl(x, 2.5, z, 0.56, 0.56, 0.1, 14, '#ffe4b0', { glow: 1.6 });
  }
  /* Amber departure board */
  b.mat('metal')
    .box(-1.9, 6.6, -8, 0.1, 1.2, 0.1, OS)
    .box(-6.1, 6.6, -8, 0.1, 1.2, 0.1, OS)
    .mat()
    .box(-4, 3.7, -8, 6.6, 3, 0.34, '#141c22')
    .box(-4, 6.36, -7.8, 6.4, 0.06, 0.04, AM, { glow: 1.5 });
  for (let j = 0; j < 6; j++) {
    let x = -7;
    const c = j === 2 ? '#ff6aa0' : j === 4 ? '#6affb0' : '#ffb840';
    while (x < -1.1) {
      const w = r.pick([0.12, 0.12, 0.2]),
        h = r() < 0.85;
      if (h) b.box(x + w / 2, 3.92 + j * 0.4, -7.81, w, 0.2, 0.02, c, { glow: 1.5 });
      x += w + 0.06 + (r() < 0.14 ? 0.34 : 0);
    }
  }
  /* Gate 9 */
  b.mat('paint')
    .box(15.6, 0, -3.6, 1.2, 4.6, 0.5, CR)
    .box(15.6, 0, 1.8, 1.2, 4.6, 0.5, CR)
    .box(15.6, 4.2, -0.9, 1.2, 1, 5.9, PE)
    .mat()
    .box(16, 0, -0.9, 0.1, 4.2, 4.9, '#ffe8c0', { glow: 1.1 })
    .mat('metal')
    .box(14.9, 0, 2.6, 0.1, 1.05, 0.1, AM)
    .box(14.9, 0, 4.4, 0.1, 1.05, 0.1, AM)
    .mat('fabric')
    .box(14.9, 0.8, 3.5, 0.06, 0.16, 1.8, MA)
    .mat()
    .push(15.4, 5.1, 2.08)
    .box(0, 0, 0, 2.4, 2.1, 0.2, OS)
    .pop();
  number9(b, 15.4, 5.32, 2.2, 0.32, '#ffd040', 2.2);
  /* Coffee shop */
  b.push(20.6, 0, -6.6)
    .mat('wood')
    .box(0, 0, 0, 6.4, 1.15, 1.2, '#8a5a38')
    .mat('paint')
    .box(0, 1.15, 0, 6.6, 0.12, 1.4, '#f0e8d8')
    .mat('wood')
    .box(0, 0, -1.9, 7, 5, 0.4, '#6a4430')
    .mat();
  for (let i = 0; i < 3; i++) {
    b.mat('wood')
      .box(-0.4, 1.9 + i * 0.9, -1.5, 5.4, 0.1, 0.5, '#a87a50')
      .mat();
    for (let j = 0; j < 13; j++)
      b.box(
        -2.9 + j * 0.4,
        2 + i * 0.9,
        -1.5,
        0.2,
        0.3 + r() * 0.28,
        0.2,
        r.pick(['#d8a050', '#a85a34', '#6a9a8a', '#f0e4c8', '#c84a38']),
        { glow: 0.25 },
      );
  }
  b.mat('fabric');
  for (let i = 0; i < 10; i++)
    b.quad(
      [-3.5 + i * 0.7, 4.2, -1.4],
      [-2.8 + i * 0.7, 4.2, -1.4],
      [-2.8 + i * 0.7, 3.5, 1.1],
      [-3.5 + i * 0.7, 3.5, 1.1],
      i % 2 ? '#fff4e0' : '#c8402c',
    );
  b.mat('metal')
    .box(2, 1.27, 0, 1.1, 0.8, 0.7, '#c8ccc8')
    .mat()
    .box(1.7, 1.5, 0.37, 0.14, 0.14, 0.04, '#ff5a30', { glow: 2 })
    .box(2.1, 1.5, 0.37, 0.14, 0.14, 0.04, '#6affb0', { glow: 2 });
  for (let i = 0; i < 4; i++)
    b.cyl(-2.4 + i * 0.7, 1.27, 0.2, 0.12, 0.16, 0.26, 7, '#fff8ec').cyl(
      -2.4 + i * 0.7,
      1.5,
      0.2,
      0.13,
      0.13,
      0.02,
      7,
      '#6a3a20',
    );
  b.push(0.4, 1.1, -0.8)
    .mat('fabric')
    .box(0, 0, 0, 0.62, 0.7, 0.4, '#2f6a50')
    .mat()
    .box(0, 0.7, 0, 0.42, 0.42, 0.4, '#c88a60')
    .box(0, 1.04, -0.02, 0.46, 0.16, 0.46, '#f4ecd8')
    .pop()
    .pop();
  for (const [x, z] of [
    [18.6, -2.4],
    [22, -1.6],
    [19.8, 1.4],
  ]) {
    b.mat('metal')
      .cyl(x, 0, z, 0.5, 0.1, 0.1, 9, '#5a6468')
      .cyl(x, 0.1, z, 0.08, 0.08, 0.9, 6, '#5a6468')
      .mat('paint')
      .cyl(x, 1, z, 0.8, 0.8, 0.1, 14, '#f0e8d8')
      .mat()
      .cyl(x + 0.2, 1.1, z, 0.1, 0.14, 0.22, 7, '#fff8ec');
    for (const a of [0.6, 3.4])
      b.mat('wood').cyl(x + Math.cos(a) * 1.15, 0, z + Math.sin(a) * 1.15, 0.3, 0.34, 0.56, 9, '#a87a50', {
        top: '#c8402c',
      });
  }
  for (const [x, z, s, k] of [
    [-13.6, 6.6, 1.5, 1],
    [-13.6, -6.9, 1.6, 2],
    [12.6, -7.2, 1.4, 3],
    [12.4, 8.8, 1.3, 4],
    [-9.6, 13.6, 1.4, 5],
    [10.4, 13.8, 1.5, 6],
  ]) {
    b.mat('concrete').cyl(x, 0, z, 0.6, 0.78, 0.95, 12, '#e4dccc', { top: '#5a4636' }).mat();
    plant(b, x, 0.9, z, s, k);
  }
  /* Queue barriers */
  b.mat('metal');
  for (let i = 0; i < 7; i++)
    for (const z of [9, 9.9])
      b.cyl(-6 + i * 2, 0, z, 0.2, 0.2, 0.06, 8, '#c8a850').cyl(
        -6 + i * 2,
        0,
        z,
        0.05,
        0.05,
        1,
        6,
        '#c8a850',
      );
  b.mat('fabric');
  for (const z of [9, 9.9]) b.box(0, 0.82, z, 12, 0.12, 0.03, '#2a4a6a');
  /* Airfield, jet bridge and control tower */
  b.mat('asphalt')
    .box(0, -1.4, -24, 90, 0.4, 29, '#6c7076')
    .box(-30, -1.4, 6, 28, 0.4, 40, '#6c7076')
    .mat('grass')
    .box(-10, -1.36, -33, 100, 0.4, 10, '#7a9a54')
    .box(-34, -1.36, 8, 14, 0.4, 50, '#7a9a54')
    .mat();
  for (let x = -40; x < 40; x += 4) b.box(x, -0.99, -27, 2, 0.03, 0.3, '#f4ecd0');
  for (let i = 0; i < 22; i++) b.box(-24 + i * 2.4, -0.99, -12, 1.6, 0.03, 0.18, '#f0c030');
  for (let x = -40; x < 40; x += 5) b.box(x, -0.98, -28.6, 0.2, 0.2, 0.2, '#6ad8ff', { glow: 2 });
  b.mat('metal').box(18.4, 0.2, -11.4, 3, 2.6, 5, '#c4c8c8').box(18.4, 2.8, -11.4, 3.2, 0.2, 5.2, PE);
}
const plane = (c) =>
  build((b) => {
    b.mat('paint').loft(
      [
        { z: -9.6, w: 0.2, up: 0.3, down: 0.2, y: 1 },
        { z: -6, w: 1.2, up: 1.3, down: 1.1, y: 0.1 },
        { z: 6, w: 1.5, up: 1.5, down: 1.5 },
        { z: 8.4, w: 1, up: 0.9, down: 1.1, y: -0.2 },
        { z: 9.4, w: 0.3, up: 0.2, down: 0.4, y: -0.4 },
      ],
      (x, y) => (y < -0.4 ? c : y < -0.1 ? '#f0b41c' : '#f4f2ec'),
      { N: 26, M: 16 },
    );
    b.box(0, -0.5, 0.4, 17, 0.26, 2.6, '#dcdedc')
      .box(0, 1.1, -8.2, 0.26, 3.6, 2, c)
      .box(0, 0.9, -8.6, 5.6, 0.18, 1.3, '#dcdedc');
    for (const s of [-1, 1]) {
      b.push(s * 4, -0.9, 1.4, { rx: Math.PI / 2 })
        .cyl(0, -1, 0, 0.5, 0.62, 2, 12, c)
        .mat('metal')
        .cyl(0, 0.98, 0, 0.54, 0.54, 0.08, 12, '#3a3e44')
        .mat('paint')
        .pop();
      b.mat();
      for (let i = 0; i < 13; i++) b.box(s * 1.42, 0.34, -4.6 + i * 0.8, 0.2, 0.36, 0.3, '#2a4058');
      b.box(s * 8.5, -0.4, 0.4, 0.2, 0.2, 0.2, s > 0 ? '#5affa0' : '#ff4a40', { glow: 4 }).mat('paint');
    }
    b.mat('glass').box(0, 0.5, 7.6, 1.6, 0.5, 1, '#24384c').mat();
    for (const [x, z] of [
      [0, 6],
      [-1.4, -1],
      [1.4, -1],
    ])
      b.cyl(x, -2.4, z, 0.1, 0.1, 1.2, 5, '#8a8e90')
        .push(x, -2.3, z, { rz: Math.PI / 2 })
        .cyl(0, -0.2, 0, 0.4, 0.4, 0.4, 8, '#2a2a30')
        .pop();
  });
const person = ([c, d], n) =>
  build((b) => {
    const p = n ? '#2c2c38' : '#7c1a46';
    bodyPart(b, c, p, '#e6b08a');
    b.mat('fabric')
      .push(0, 0.78, 0, { rz: 0.75 })
      .box(0, -0.5, 0, 0.15, 1, 0.46, n ? d : '#f8d84c')
      .pop()
      .box(-0.4, 0.5, 0.04, 0.17, 0.52, 0.22, c)
      .box(0.4, 0.5, 0.04, 0.17, 0.52, 0.22, c)
      .mat()
      .box(-0.4, 0.42, 0.06, 0.15, 0.13, 0.16, '#e6b08a')
      .box(0.4, 0.42, 0.06, 0.15, 0.13, 0.16, '#e6b08a')
      .box(-0.11, 1.24, 0.21, 0.07, 0.1, 0.02, '#2a2028')
      .box(0.11, 1.24, 0.21, 0.07, 0.1, 0.02, '#2a2028')
      .box(0, 1.14, 0.21, 0.1, 0.03, 0.02, '#b8604c')
      .box(0, 0.94, 0.21, 0.3, 0.14, 0.02, '#fff8ec');
    if (n) b.box(0, 0.7, 0.215, 0.09, 0.3, 0.02, ['', '#d8a030', '#a83028', '#3a8ac0'][n]);
    if (!n)
      b.box(0, 1.36, -0.05, 0.56, 0.28, 0.54, '#3a2430')
        .box(0, 1.08, -0.2, 0.56, 0.36, 0.2, '#3a2430')
        .rock(0, 1.8, -0.12, 0.23, 0.19, 0.23, '#3a2430')
        .box(-0.25, 1.2, 0.06, 0.05, 0.1, 0.05, '#ffd860', { glow: 0.8 })
        .box(0.25, 1.2, 0.06, 0.05, 0.1, 0.05, '#ffd860', { glow: 0.8 })
        .mat('paint')
        .box(0.17, 0.78, 0.23, 0.12, 0.12, 0.03, '#ffe08a', { glow: 0.3 });
    else if (n === 1)
      b.mat('fabric')
        .cyl(0, 1.48, 0, 0.48, 0.46, 0.06, 12, d)
        .cyl(0, 1.52, 0, 0.29, 0.25, 0.26, 12, d)
        .cyl(0, 1.54, 0, 0.3, 0.3, 0.07, 12, '#7a4a30');
    else if (n === 2)
      b.box(0, 1.46, -0.03, 0.48, 0.13, 0.46, '#ece8e0')
        .box(0, 1.1, 0.24, 0.28, 0.12, 0.06, '#ece8e0')
        .box(-0.23, 1.2, -0.02, 0.05, 0.26, 0.36, '#ece8e0')
        .box(0.23, 1.2, -0.02, 0.05, 0.26, 0.36, '#ece8e0');
    else
      b.box(0, 1.44, 0, 0.5, 0.18, 0.48, '#d8a240')
        .box(-0.11, 1.24, 0.225, 0.17, 0.12, 0.02, '#2a2028')
        .box(0.11, 1.24, 0.225, 0.17, 0.12, 0.02, '#2a2028');
  });
const suitcase = (c) =>
  build((b) => {
    b.mat('paint')
      .box(0, 0.12, 0, 0.52, 0.74, 0.32, c)
      .mat('metal')
      .box(0, 0.86, 0, 0.28, 0.32, 0.05, '#5a6066')
      .mat()
      .box(0, 0.3, 0.17, 0.46, 0.04, 0.02, '#fff4e0')
      .box(0, 0.62, 0.17, 0.46, 0.04, 0.02, '#fff4e0')
      .box(-0.14, 0.44, 0.17, 0.14, 0.12, 0.02, AM);
    for (const x of [-0.18, 0.18]) b.box(x, 0, 0, 0.08, 0.12, 0.2, OS);
  });

export function createArt(E) {
  E.mesh(build(hall)); /* Shadow-only roof and walls */
  E.mesh(
    build((b) => {
      const y = 8.2;
      for (const [x0, x1] of [
        [-16, -9.6],
        [-7.4, -1.6],
        [0.6, 6.4],
        [8.6, 14.4],
        [16.6, 26],
      ])
        b.box((x0 + x1) / 2, y, 3.4, x1 - x0, 0.3, 26, '#fff');
      for (const z of [-9, -3, 3, 9, 15.6]) b.box(4, y, z, 42, 0.3, 1.8, '#fff');
      b.box(25, 0, 3, 0.3, 8, 26, '#fff');
    }),
    { shadowOnly: true },
  );
  const shapes = COL.map((c, n) => ({ g: E.mesh(person(c, n)), v: E.mesh(suitcase(c[0])) })),
    A1 = E.mesh(plane(MA), { x: 4, y: 1.6, z: -16.6, ry: Math.PI / 2 }),
    A2 = E.mesh(plane('#2f7a8a'), { y: 1.4, z: -27, ry: -Math.PI / 2 });
  const I = {
    cart: E.instanced(
      build((b) => {
        b.mat('paint')
          .box(0, 0.22, 0, 1.56, 0.2, 1.76, AM)
          .box(0, 0.42, -0.82, 1.56, 1.1, 0.1, '#d89a14')
          .mat('metal')
          .box(-0.72, 0.42, 0, 0.06, 0.5, 1.7, '#a8a090')
          .box(0.72, 0.42, 0, 0.06, 0.5, 1.7, '#a8a090')
          .mat();
        for (const [x, y, z, c, w] of [
          [-0.34, 0.42, 0.2, '#8a4a2c', 0.66],
          [0.36, 0.42, 0.15, PE, 0.64],
          [0, 0.94, 0.12, '#b83a3a', 0.8],
          [0.1, 1.42, 0.06, '#5a6a3c', 0.66],
        ])
          b.mat('fabric')
            .box(x, y, z, w, 0.48, 1.1, c)
            .mat()
            .box(x, y + 0.2, z + 0.56, w * 0.9, 0.06, 0.02, '#e8d8a8')
            .box(x, y + 0.48, z, w * 0.4, 0.05, 0.2, OS);
        for (const x of [-0.6, 0.6])
          for (const z of [-0.62, 0.62])
            b.push(x, 0.16, z, { rz: Math.PI / 2 })
              .cyl(0, -0.08, 0, 0.18, 0.18, 0.16, 8, OS)
              .pop();
        b.box(0, 1.52, -0.82, 0.3, 0.2, 0.2, '#ff9a30', { glow: 3.4 });
      }),
      6,
    ),
    arrow: E.instanced(
      build((b) =>
        b
          .push(0, 0.07, 0, { rx: -Math.PI / 2 })
          .extrude(
            [
              [-0.7, -0.6],
              [0, 0.1],
              [0.7, -0.6],
              [0.7, -0.05],
              [0, 0.7],
              [-0.7, -0.05],
            ],
            0.06,
            '#ffb820',
            { glow: 1.1 },
          )
          .pop(),
      ),
      10,
    ),
    slat: E.instanced(
      build((b) =>
        b
          .mat('metal')
          .box(0, 0.05, 0, 0.34, 0.05, 1.56, '#5c666e')
          .mat()
          .box(-0.16, 0.06, 0, 0.05, 0.05, 1.56, '#c8a030'),
      ),
      160,
    ),
  };
  const people = ['#5a7a9a', '#a85a6a', '#d8b860', '#6a9a7a', '#7a6aa8'].map((c, i) =>
      E.instanced(
        build((b) => {
          bodyPart(
            b,
            c,
            ['#3a4458', '#4a3a3a', '#2c3a34'][i % 3],
            ['#e6b08a', '#b87a54', '#f0c8a0', '#8a5a40'][i % 4],
          );
          b.mat('fabric')
            .box(-0.39, 0.5, 0.02, 0.16, 0.5, 0.2, c)
            .box(0.39, 0.5, 0.02, 0.16, 0.5, 0.2, c)
            .mat()
            .box(0, 1.38, -0.04, 0.48, 0.2, 0.48, ['#3a2a28', '#d8b070', '#5a3222', '#1c1a20', '#a8562c'][i])
            .box(0, 1.1, -0.2, 0.46, 0.3, 0.1, ['#3a2a28', '#d8b070', '#5a3222', '#1c1a20', '#a8562c'][i]);
          if (i % 2) b.mat('fabric').box(0, 0.56, -0.3, 0.44, 0.5, 0.24, AM);
        }),
        14,
      ),
    ),
    bag = E.instanced(suitcase('#5a5a68'), 40);
  const r = seeded(6),
    stillProps = [
      [-10.6, 9.3],
      [-3, 9.5],
      [-1, 9.4],
      [1.2, 9.5],
      [3.2, 9.4],
      [5.2, 9.5],
      [19.6, -4.6],
      [21.6, -4.9],
      [18.6, 5.6],
      [21.4, 7.2],
      [-5.6, 14],
      [-4.4, 13.7],
      [7.2, 13.9],
      [-11.6, 12.6],
      [20.8, 11.4],
    ].map(([x, z], i) => ({ x, z, h: i > 0 && i < 6 ? Math.PI / 2 : r() * TAU, k: i % 5, b: i % 2 })),
    walkers = Array.from({ length: 13 }, (_, i) => ({
      d: i % 2 ? 1 : -1,
      z: [11, 11.9, -7.5, 12.5][i % 4],
      v: 1 + r() * 0.9,
      f: r() * 60,
      k: (i * 2) % 5,
    }));
  E.lamp(-4, 4.6, -6.4, '#ffb040', 3, 0.01);
  E.lamp(18.6, 3, -5.4, '#ffc070', 3, 0.01);
  E.lamp(22, 3, -5.4, '#ffc070', 3, 0.01);
  E.spotlight(20.6, 3.4, -5, { target: [20, 0, -1], color: '#ffb868', power: 5, angle: 1.2, range: 14 });
  E.spotlight(15.8, 3.2, -0.9, { target: [11, 0, -0.4], color: '#ffd8b0', power: 6, angle: 1.05, range: 13 });
  E.lamp(15.4, 6, 3.2, '#ffcf50', 2, 0.01);
  let room = null;

  return {
    level(minimap) {
      if (room) E.remove(room);
      room = E.mesh(furniture(minimap));
      minimap.forEach((l, f) => [...l].forEach((k, c) => 0));
    },
    draw(dt, t, { people: G, carts, minimap, k, moving, roundIndex, onCart }) {
      const u = (t * 0.012) % 1;
      A2.position.x = 60 - ((t * 3) % 120);
      A1.position.y = 1.6 + Math.sin(t * 0.8) * 0.02;
      void u;
      for (const p of G) {
        const { g, v } = shapes[p.n],
          s = moving && p.jumpHeight ? Math.sin(k * Math.PI) : 0;
        p.vh = (p.vh ?? p.h) + angDiff(p.vh ?? p.h, p.h) * (1 - Math.exp(-14 * dt));
        g.position.set(p.x, s * 0.35 + (p.stun ? 0.2 : 0), p.z);
        g.rotation.set(p.stun ? -1.4 : s * 0.12, p.vh, Math.sin(t * 2 + p.n) * 0.02, 'YXZ');
        g.scale.set(1.2, 1.2 + Math.sin(t * 3 + p.n * 2) * 0.015, 1.2);
        const a = Math.sin(p.vh),
          c = Math.cos(p.vh);
        p.vx = damp(p.vx ?? p.x, p.x - a * 0.75 + c * 0.3, 12, dt);
        p.vz = damp(p.vz ?? p.z, p.z - c * 0.75 - a * 0.3, 12, dt);
        v.position.set(p.vx, 0, p.vz);
        v.rotation.set(-0.25, p.vh, 0, 'YXZ');
        E.spot(MARK.shadow, p.x, 0.05, p.z, 0.5, 0.4);
        if (!p.n) {
          E.light(p.x + 0.5, 2.4, p.z + 1.3, '#fff0e0', 1.5);
          E.look.glow.setRGB(1, 0.3, 0.6);
          E.spot(MARK.glow, p.x, 0.06, p.z, 0.95, 0.45);
          E.spot(MARK.ring, p.x, 0.07, p.z, 1, 0.9);
        }
        if (p.stun)
          for (let i = 0; i < 3; i++) {
            const q = t * 5 + i * 2.1;
            E.bit(p.x + Math.cos(q) * 0.5, 1.1, p.z + Math.sin(q) * 0.5, {
              color: '#ffe060',
              glow: 3,
              s: 0.12,
              life: 0.05,
            });
          }
      }
      for (const q in I) I[q].begin();
      for (const o of carts) {
        const a = o.a || o.c,
          x = X(a[0]) + (X(o.c[0]) - X(a[0])) * k,
          z = Z(a[1]) + (Z(o.c[1]) - Z(a[1])) * k,
          q = onCart(o.r, roundIndex + 1),
          h = Math.atan2(q[0] - o.c[0], q[1] - o.c[1]);
        I.cart.put(x, 0, z, { ry: h });
        E.light(x, 1.9, z, '#ff9a30', 1 + Math.max(0, Math.sin(t * 6 + x)) * 1.6);
        if (k === 1) I.arrow.put(X(q[0]), 0.02 + Math.sin(t * 6) * 0.02, Z(q[1]), { ry: h + Math.PI });
      }
      minimap.forEach((l, f) =>
        [...l].forEach((q, c) => {
          const i = CIN[q];
          if (i === undefined) return;
          for (let j = 0; j < 5; j++) {
            const w = (((j / 5 + t * 0.5) % 1) - 0.5) * 2;
            I.slat.put(X(c) + DIR[i][0] * w, 0, Z(f) + DIR[i][1] * w, {
              ry: [0, Math.PI, -Math.PI / 2, Math.PI / 2][i],
            });
          }
        }),
      );
      for (const q in I) I[q].end();
      people.forEach((i) => i.begin());
      bag.begin();
      for (const p of stillProps) {
        people[p.k].put(p.x, 0, p.z, {
          ry: p.h + Math.sin(t * 0.4 + p.x) * 0.16,
          s: 1.12,
          sy: 1.12 + Math.sin(t * 2 + p.z) * 0.012,
        });
        if (p.b) bag.put(p.x + 0.6, 0, p.z - 0.2, { ry: p.h });
      }
      for (const p of walkers) {
        const L = 40,
          x = ((((p.f + t * p.v * p.d) % L) + L) % L) - 16,
          s = Math.abs(Math.sin(t * p.v * 3.4)) * 0.08;
        people[p.k].put(x, s, p.z, { ry: (p.d * Math.PI) / 2, rz: 0, rx: 0.06, s: 1.12 });
        bag.put(x - p.d * 0.8, 0, p.z + 0.25, { ry: (p.d * Math.PI) / 2, rx: -0.3 });
      }
      people.forEach((i) => i.end());
      bag.end();
      if (Math.random() < dt * 3)
        E.bit(18.4 + Math.random() * 3, 1.9, -6.2, {
          color: '#f0ece4',
          s: 0.1,
          grow: 0.2,
          life: 1.6,
          vy: 0.6,
        });
      if (Math.random() < dt * 10)
        E.bit(
          E.focus.x + (Math.random() - 0.5) * 26,
          1 + Math.random() * 5,
          E.focus.z + (Math.random() - 0.5) * 16,
          { color: '#fff0d0', glow: 0.5, s: 0.07, life: 4, vy: -0.08, vx: 0.1, sway: 0.3 },
        ); // Dust in sunlight
    },
  };
}
