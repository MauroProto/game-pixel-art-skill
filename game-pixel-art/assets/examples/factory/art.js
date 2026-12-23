/* Reverse Shift. Cool windows frame warm furnaces. Keep the strongest contrast on the playable foreground. */
import { TAU, clamp, seeded } from '../../engine/renderer.js';
import { mood } from '../../engine/moods.js';
import { build, curve } from '../../engine/modeling.js';
import { Spring } from '../../engine/animation.js';
import { BELT, FLOORS, BELTS, PRESSES, LIFTS, CARRIERS, EXIT, CYCLE } from './level.js';

export const PAL = {
  ...mood('interior'),
  key: '#9cc4e4',
  keyPower: 1.5,
  keyDir: [-0.5, 0.8, 0.34],
  amb1: '#3a5878',
  amb2: '#3a2c44',
  ambPower: 0.78,
  shafts: 0.34,
  lamps: 1,
  exposure: 1.12,
  saturation: 0.95,
  bloom: 1.05,
  mistColor: '#2c4660',
  sky1: '#141c2a',
  sky2: '#26364a',
  shadows: '#d0dcff',
  highlights: '#fff0da',
};
const AMA = '#d9a22a',
  NEG = '#1c2228',
  RED = '#b03a2c',
  ACE = '#7c8a94',
  COVER = '#a8623e',
  LAT = '#b8924a',
  CAL = '#ffb468';
const stripes = (b, x0, x1, y, z, h) => {
  const n = Math.round((x1 - x0) / 0.5);
  for (let i = 0; i < n; i++)
    b.box(x0 + ((i + 0.5) * (x1 - x0)) / n, y, z, (x1 - x0) / n, h, 0.06, i % 2 ? NEG : AMA);
};
const arch = (w, h) => {
  const p = [[w / 2, 0]];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    p.push([(Math.cos(a) * w) / 2, h - w / 2 + (Math.sin(a) * w) / 2]);
  }
  p.push([-w / 2, 0]);
  return p;
};
const gear = (R, n, c) =>
  build((b) => {
    const p = [];
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * TAU,
        q = i % 4 < 2 ? R : R * 0.84;
      p.push([Math.cos(a) * q, Math.sin(a) * q]);
    }
    const cir = (r, k) =>
      Array.from({ length: k }, (_, i) => [Math.cos((i / k) * TAU) * r, Math.sin((i / k) * TAU) * r]);
    b.mat('metal')
      .extrude(p, 0.5, c, { top: c })
      .push(0, 0, 0.3)
      .extrude(cir(R * 0.66, 18), 0.12, '#2a3440')
      .pop();
    for (let i = 0; i < 5; i++)
      b.push(0, 0, 0.34, { rz: (i / 5) * TAU })
        .box(0, 0, 0, R * 0.16, R * 0.7, 0.2, c)
        .pop();
    b.push(0, 0, 0.4)
      .extrude(cir(R * 0.2, 10), 0.4, LAT)
      .pop();
  });

/* Background machinery faces the camera and rests at y. */
const furnace = (b) => {
  b.mat('brick')
    .box(0, 0, -1, 5.6, 6, 2.6, '#7a4a42')
    .box(0, 6, -1, 4.4, 1, 2.2, '#6a4040')
    .mat('metal')
    .box(0, 0, 0.36, 5.8, 0.5, 0.3, '#4a4650')
    .box(0, 5.4, 0.36, 5.8, 0.4, 0.3, '#4a4650');
  for (const x of [-2.7, 2.7]) b.box(x, 0, 0.4, 0.34, 5.8, 0.3, '#4a4650');
  b.push(0, 0.7, 0.34).extrude(arch(3.7, 3.9), 0.2, '#4a3038').pop();
  b.mat()
    .push(0, 0.8, 0.42)
    .extrude(arch(3, 3.4), 0.1, '#ff9a3c', { glow: 1.5, j: 0.12 })
    .pop()
    .push(0, 0.8, 0.5)
    .extrude(arch(1.9, 2), 0.06, '#ffe08a', { glow: 2.4 })
    .pop();
  b.mat('metal');
  for (let i = 0; i < 6; i++)
    b.box(-1.25 + i * 0.5, 0.8, 0.62, 0.1, i > 0 && i < 5 ? 3.1 : 2.2, 0.1, '#2a2228');
  b.box(0, 1.9, 0.62, 3, 0.12, 0.1, '#2a2228').box(0, 0.55, 0.7, 3.6, 0.22, 0.5, '#5a5058');
  b.cyl(-1.2, 7, -1, 0.8, 0.7, 12, 10, COVER)
    .cyl(1.4, 7, -1, 0.5, 0.5, 3, 9, ACE)
    .tube(
      curve(
        [
          [1.4, 10, -1],
          [1.6, 11, -1],
          [3, 11.4, -1],
          [6, 11.4, -1],
        ],
        8,
      ),
      0.5,
      9,
      ACE,
    );
  for (let i = 0; i < 4; i++) b.cyl(-1.2, 8.5 + i * 2.6, -1, 0.9, 0.9, 0.3, 10, '#6a4030');
};
const boiler = (b) => {
  b.mat('metal')
    .push(0, 2.5, -0.6, { rz: Math.PI / 2 })
    .cyl(0, -3, 0, 1.7, 1.7, 6, 16, COVER)
    .pop();
  for (const x of [-3, 3]) b.push(x, 2.5, -0.6).rock(0, 0, 0, 0.6, 1.7, 1.7, '#9a5a3a', { a: 0, d: 2 }).pop();
  for (const x of [-2.4, -0.8, 0.8, 2.4]) {
    b.push(x, 2.5, -0.6, { rz: Math.PI / 2 })
      .cyl(0, -0.12, 0, 1.8, 1.8, 0.24, 16, LAT)
      .pop();
    for (let i = 0; i < 6; i++) {
      const a = i * 0.5 - 0.2;
      b.box(x, 2.5 + Math.sin(a) * 1.8, -0.6 + Math.cos(a) * 1.8, 0.1, 0.1, 0.1, '#e0c080');
    }
  }
  for (const x of [-2, 2]) b.box(x, 0, -0.6, 0.6, 1.1, 2, '#3c4650');
  b.mat();
  for (const [x, y] of [
    [-1.6, 3],
    [0, 2.7],
    [1.6, 3],
  ])
    b.push(x, y, 1.12, { rx: Math.PI / 2 })
      .cyl(0, 0, 0, 0.34, 0.34, 0.12, 10, LAT, { top: '#f0ead0' })
      .pop()
      .box(x, y, 1.26, 0.04, 0.22, 0.02, RED);
  b.mat('metal')
    .cyl(0, 4.1, -0.6, 0.4, 0.4, 2, 8, ACE)
    .tube(
      curve(
        [
          [0, 6, -0.6],
          [0, 7, -0.6],
          [2, 7.4, -0.6],
          [5, 7.4, -0.6],
        ],
        8,
      ),
      0.4,
      8,
      ACE,
    );
};
const tank = (c) => (b) => {
  b.mat('sheet')
    .cyl(0, 0.8, -0.4, 1.5, 1.5, 5.4, 14, c)
    .mat('metal')
    .cyl(0, 6.2, -0.4, 1.5, 0.5, 0.8, 14, ACE)
    .cyl(0, 7, -0.4, 0.3, 0.3, 5, 7, ACE);
  for (const y of [1, 3.4, 5.8]) b.cyl(0, y, -0.4, 1.58, 1.58, 0.22, 14, '#4a5660');
  for (const x of [-1, 1]) b.box(x, 0, -0.4, 0.3, 0.9, 1.6, '#3c4650');
  for (let i = 0; i < 12; i++) b.box(0.9, 0.4 + i * 0.5, 1.02, 0.6, 0.08, 0.08, AMA);
  for (const x of [0.6, 1.2]) b.box(x, 0.2, 1.02, 0.08, 6.2, 0.08, AMA);
  b.mat()
    .box(-0.5, 3.9, 1.06, 0.8, 0.8, 0.06, '#e8e0c8')
    .push(-0.5, 4.3, 1.1)
    .extrude(
      [
        [-0.3, -0.26],
        [0.3, -0.26],
        [0, 0.28],
      ],
      0.04,
      AMA,
    )
    .pop();
};
const scoreboard = (b) => {
  b.mat('sheet')
    .box(0, 0, 0, 3.4, 3, 0.8, '#3c5a5c')
    .push(0, 1.3, 0.55, { rx: 0.5 })
    .box(0, 0, 0, 3.4, 0.14, 1, '#6a7c80')
    .pop()
    .mat();
  const r = seeded(8);
  b.box(-0.8, 1.9, 0.42, 1.3, 0.8, 0.05, '#123028').box(-0.8, 1.98, 0.45, 1.1, 0.64, 0.02, '#5affb0', {
    glow: 0.9,
  });
  for (let i = 0; i < 5; i++) b.box(-1.28 + i * 0.24, 2, 0.47, 0.12, 0.1 + r() * 0.5, 0.02, '#123028');
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      b.box(
        0.4 + i * 0.32,
        1.95 + j * 0.28,
        0.43,
        0.16,
        0.16,
        0.05,
        r.pick(['#ff5a30', '#ffc040', '#5affb0', '#48c8ff', '#40484c']),
        { glow: r() < 0.75 ? 2 : 0 },
      );
  for (let i = 0; i < 6; i++) b.box(-1.3 + i * 0.5, 1.55, 0.62, 0.1, 0.3, 0.1, i % 2 ? RED : '#d8d0c0');
};
const vent = (b) => {
  b.mat('sheet').box(0, -2.4, -0.3, 5, 4.8, 0.5, '#46545c').mat();
  b.push(0, 0, 0.02)
    .extrude(
      Array.from({ length: 18 }, (_, i) => [
        Math.cos((i / 18) * TAU) * 2.05,
        Math.sin((i / 18) * TAU) * 2.05,
      ]),
      0.12,
      '#8ab8d8',
      { glow: 0.55 },
    )
    .pop();
  b.mat('metal');
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    b.push(Math.cos(a) * 2.12, Math.sin(a) * 2.12, 0.16, { rz: a })
      .box(0, -0.4, 0, 0.26, 0.8, 0.5, '#5c6a72')
      .pop();
  }
};
const blades = build((b) => {
  b.mat('metal');
  for (let i = 0; i < 5; i++)
    b.push(0, 0, 0.2, { rz: (i / 5) * TAU })
      .extrude(
        [
          [-0.18, 0.2],
          [0.18, 0.2],
          [0.72, 1.9],
          [-0.2, 1.95],
        ],
        0.1,
        '#2c343c',
      )
      .pop();
  b.push(0, 0, 0.3, { rx: Math.PI / 2 })
    .cyl(0, -0.1, 0, 0.36, 0.36, 0.3, 10, LAT)
    .pop();
});

function building(b) {
  const r = seeded(5);
  /* Rear brick wall and clerestory */
  for (let x = -18; x < 156; x += 6)
    for (let y = -9; y < 33; y += 6)
      b.mat('brick').box(x + 3, y, -13, 6, 6, 0.6, r() < 0.5 ? '#54505e' : '#4c4a5a', { j: 0.02 });
  for (let x = -12; x < 156; x += 12) {
    b.mat('brick')
      .box(x, -9, -12.4, 1.4, 42, 1, '#5e5866')
      .mat('metal')
      .box(x, -9, -11.8, 0.5, 42, 0.3, '#3a4854');
    for (const y of [1.5, 15]) {
      b.mat()
        .push(x + 6, y, -12.66)
        .extrude(arch(6.4, 9.4), 0.1, '#2a3444')
        .pop();
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 8; j++) {
          const px = -2.5 + i,
            py = j * 1.12 + 0.3;
          if (Math.hypot(px, Math.max(0, py + 0.5 - 6.2)) > 2.95) continue;
          const q = r();
          b.box(
            x + 6 + px,
            y + py,
            -12.54,
            0.84,
            0.98,
            0.06,
            q < 0.12 ? '#1c2836' : q < 0.3 ? '#5a88a8' : q < 0.8 ? '#7aa8c8' : '#a8cce0',
            { glow: q < 0.12 ? 0 : 0.34 + q * 0.24 },
          );
        }
      b.mat('concrete').box(x + 6, y - 0.4, -12.3, 7.2, 0.4, 0.8, '#6a6872');
    }
  }
  /* Pipe runs with flanges, valves and brackets */
  for (const [y, c, g, z] of [
    [4.9, COVER, 0.34, -9.6],
    [5.8, ACE, 0.22, -9.4],
    [11.6, LAT, 0.28, -9.6],
    [12.3, ACE, 0.18, -9.3],
    [18.8, COVER, 0.4, -9.6],
    [19.8, '#5a7a6a', 0.24, -9.4],
    [-1.8, ACE, 0.34, -9.6],
    [24.5, LAT, 0.3, -9.6],
  ]) {
    b.mat('metal').tube(
      [
        [-18, y, z],
        [156, y, z],
      ],
      g,
      9,
      c,
    );
    for (let x = -15; x < 156; x += 6 + ((y * 7) % 3)) {
      b.push(x, y, z, { rz: Math.PI / 2 })
        .cyl(0, -0.2, 0, g * 1.45, g * 1.45, 0.4, 9, '#566470')
        .pop();
      if (r() < 0.22)
        b.cyl(x + 1, y + g, z, 0.06, 0.06, 0.5, 5, ACE)
          .push(x + 1, y + g + 0.5, z)
          .cyl(0, 0, 0, 0.4, 0.4, 0.08, 9, RED)
          .pop();
    }
  }
  for (const [x, y, h] of [
    [-9, -9, 30],
    [7.4, 6, 24],
    [20.6, -9, 21],
    [31, 12, 20],
    [46.5, -9, 14],
    [59, 6, 26],
    [78, 6, 26],
    [84, -9, 14],
    [96, -9, 20],
    [113, -9, 20],
    [131, -9, 40],
  ])
    b.mat('metal').tube(
      [
        [x, y, -9],
        [x, y + h, -9],
      ],
      0.42,
      9,
      r() < 0.5 ? COVER : ACE,
    );
  /* Concrete floors with sheet metal trim */
  for (const [a, c, y] of FLOORS) {
    const w = c - a,
      m = (a + c) / 2;
    b.mat('concrete')
      .box(m, -9, -0.4, w, y + 9 - 0.55, 4.4, '#565a64', { j: 0.02 })
      .mat('wet')
      .box(m, y - 0.55, -0.35, w, 0.55, 4.7, '#5e6872', { top: '#7c868e' })
      .mat();
    stripes(b, a, c, y - 0.46, 2.04, 0.34);
    b.mat('metal');
    for (let x = a + 0.5; x < c; x += 2.2) b.box(x, y - 1.1, 1.86, 0.16, 0.16, 0.08, '#a8b0b4');
    for (let x = a + 1; x < c - 0.6; x += 2.6)
      for (let q = y - 3.4; q > -8; q -= 2.9) {
        b.mat('sheet').box(x + 0.5, q, 1.82, 2.1, 2.2, 0.08, r() < 0.3 ? '#3e4a52' : '#4a565e', { j: 0.03 });
        if (r() < 0.16) {
          b.mat('metal');
          for (let i = 0; i < 5; i++) b.box(x + 0.5, q + 0.4 + i * 0.32, 1.9, 1.4, 0.12, 0.06, '#2a3238');
        }
      }
    b.mat('metal');
    for (let x = a + 0.3; x <= c; x += (w - 0.6) / Math.max(1, Math.round(w / 2.4)))
      b.box(x, y, -2.5, 0.1, 1.25, 0.1, AMA);
    b.box(m, y + 1.2, -2.5, w, 0.1, 0.1, AMA).box(m, y + 0.62, -2.5, w, 0.07, 0.07, AMA);
  }
  for (const [a, c, y] of BELTS) {
    const w = c - a,
      m = (a + c) / 2;
    b.mat('sheet')
      .box(m, y - 0.8, 1.42, w, 0.6, 0.22, '#4a5e66')
      .box(m, y - 0.8, -1.42, w, 0.6, 0.22, '#4a5e66')
      .mat('metal');
    for (let x = a + 0.7; x < c; x += 3)
      b.box(x, y - 7, -1, 0.34, 6.3, 0.34, '#4c5a64').tube(
        [
          [x, y - 4, -1],
          [x + 1.4, y - 0.9, -1],
        ],
        0.1,
        4,
        '#4c5a64',
      );
    for (let x = a + 0.3; x < c; x += 1) b.box(x, y - 0.58, 1.55, 0.14, 0.14, 0.06, '#c8ccc8');
    b.push(a + 0.3, y - 0.5, 1.6, { rx: Math.PI / 2 })
      .cyl(0, 0, 0, 0.34, 0.34, 0.14, 9, AMA)
      .pop();
  }
  for (const [x, y] of PRESSES) {
    b.mat('sheet')
      .box(x, y + 7, -1, 3.6, 1.1, 4.2, '#3e5058')
      .mat('metal')
      .box(x, y + 8.1, -1, 2, 1.2, 2.4, '#5a6870');
    for (const q of [-1.85, 1.85])
      b.mat('sheet')
        .box(x + q, y - 0.8, -1.9, 0.5, 8.4, 0.6, '#4c6068')
        .mat('metal')
        .box(x + q, y - 0.8, -1.5, 0.14, 8, 0.2, '#a8b4b8');
    b.mat();
    stripes(b, x - 1.8, x + 1.8, y + 7.05, 1.14, 0.5);
    b.mat('metal').tube(
      curve(
        [
          [x + 0.7, y + 9.2, -1],
          [x + 1.2, y + 10.4, -1.6],
          [x + 2.6, y + 10.2, -4],
          [x + 3, y + 8, -8],
        ],
        10,
      ),
      0.16,
      6,
      NEG,
    );
  }
  for (const [x, a, c] of LIFTS) {
    b.mat('metal');
    for (const q of [-1.36, 1.36]) {
      b.box(x + q, a - 4, -1.8, 0.28, c - a + 8.8, 0.28, '#8a969c');
      for (let y = a - 3.6; y < c + 4; y += 0.8) b.box(x + q, y, -1.6, 0.34, 0.1, 0.2, '#5c6a72');
    }
    b.box(x, c + 4.7, -1.8, 3.4, 0.5, 0.9, '#4c5a64');
  }
  b.mat('metal').box(
    (CARRIERS.x0 + CARRIERS.x1) / 2,
    CARRIERS.y + 5.4,
    -1.2,
    CARRIERS.x1 - CARRIERS.x0 + 3,
    0.44,
    0.6,
    '#6c7a84',
  );
  for (let x = CARRIERS.x0; x < CARRIERS.x1 + 2; x += 5) {
    b.box(x, CARRIERS.y + 5.8, -1.2, 0.22, 16, 0.22, '#4c5a64');
    for (let i = 0; i < 5; i++) b.box(x + 0.5 + i, CARRIERS.y + 5.3, -1.2, 0.12, 0.12, 0.7, '#a8b4b8');
  }
  /* Molten metal below the carriers */
  b.mat('brick')
    .box(69.5, -9, -4.4, 21.4, 9, 0.8, '#6a4440')
    .box(69.5, -9, 2.2, 21.4, 8.1, 0.6, '#5a3c3c')
    .mat('metal')
    .box(69.5, -0.95, 2.4, 21.4, 0.3, 0.7, '#5a5058');
  /* Exit */
  b.mat('brick')
    .box(EXIT, 13, -4, 9, 9, 1.6, '#665e6a')
    .mat('metal')
    .box(EXIT - 2.7, 13, -3, 0.7, 6.2, 1.2, AMA)
    .box(EXIT + 2.7, 13, -3, 0.7, 6.2, 1.2, AMA)
    .box(EXIT, 18.6, -3, 6.1, 1.4, 1.2, AMA)
    .mat()
    .box(EXIT, 13, -3.2, 4.8, 5.6, 0.1, '#ffe2a0', { glow: 1.7 })
    .box(EXIT, 18.95, -2.36, 3.4, 0.7, 0.1, '#123028')
    .box(EXIT, 19.05, -2.3, 3, 0.5, 0.05, '#6affa8', { glow: 1.9 });
  /* Crates, drums and bins */
  const crate = (x, y, z, s, a) =>
      b
        .push(x, y, z, { ry: a, s })
        .mat('wood')
        .box(0, 0, 0, 1.2, 1.2, 1.2, '#a8784a')
        .mat()
        .box(0, 0.02, 0.61, 1.24, 0.14, 0.04, '#6a4a30')
        .box(0, 1.04, 0.61, 1.24, 0.14, 0.04, '#6a4a30')
        .box(-0.55, 0.1, 0.61, 0.12, 1, 0.04, '#6a4a30')
        .box(0.55, 0.1, 0.61, 0.12, 1, 0.04, '#6a4a30')
        .pop(),
    drum = (x, y, z, c) => {
      b.mat('metal').cyl(x, y, z, 0.5, 0.5, 1.3, 11, c, { top: '#5a646c' });
      for (const q of [0.1, 0.62, 1.14]) b.cyl(x, y + q, z, 0.54, 0.54, 0.08, 11, '#4a545c');
    };
  for (const [x, y, n] of [
    [-6, 0, 3],
    [8.6, 0, 1],
    [26, 0, 2],
    [31.4, 6, 2],
    [82.8, 3, 1],
    [119.6, 13, 3],
    [130, 13, 2],
  ]) {
    for (let i = 0; i < n; i++)
      crate(x + (i % 2) * 1.34, y + (i > 1 ? 1.2 : 0), -1.7 + (i % 2) * 0.1, 1, i * 0.2 - 0.1);
    drum(x + (n > 1 ? 2.6 : -1.1), y, -1.8, n % 2 ? '#3a6a7c' : RED);
  }
}
const cable = (b, x0, x1, y, c) =>
  b.mat().tube(
    curve(
      [
        [x0, y, -7],
        [(x0 * 2 + x1) / 3, y - c, -7],
        [(x0 + x1 * 2) / 3, y - c, -7],
        [x1, y, -7],
      ],
      14,
    ),
    0.06,
    4,
    NEG,
  );

export function createArt(E) {
  E.look.haze.set(0.045, 121);
  E.look.edge.x = 0.6;
  E.mesh(build(building));
  E.mesh(
    build((b) => {
      for (let x = -40; x < 180; x += 9) b.box(x, 34, -4, 6.4, 0.4, 40, '#fff');
    }),
    { shadowOnly: true },
  ); // Shadow-only roof and skylights
  const turns = [],
    pon = (f, x, y, z) => E.mesh(build(f), { x, y, z }),
    platform = (x0, x1, y) =>
      E.mesh(
        build((b) => {
          b.mat('sheet')
            .box((x0 + x1) / 2, y - 0.4, -7.2, x1 - x0, 0.4, 3.4, '#46565e')
            .mat('metal');
          for (let x = x0 + 0.4; x < x1; x += 3.4) b.box(x, y - 14, -7.6, 0.3, 13.6, 0.3, '#3c4a54');
          b.mat();
          stripes(b, x0, x1, y - 0.34, -5.46, 0.26);
        }),
        {},
      );
  platform(-8, 28, 0);
  platform(30, 56, 6);
  platform(78, 90, 3);
  platform(90, 133, 13);
  const H = [
    [3, 0],
    [34.4, 6],
    [53.6, 6],
    [92.6, 13],
    [111.6, 13],
  ];
  for (const [x, y] of H) {
    pon(furnace, x, y, -7);
    E.spotlight(x, y + 2, -6.1, {
      target: [x, y + 0.4, 1],
      color: '#ff8a40',
      power: 8.5,
      angle: 1.25,
      range: 15,
      flicker: 0.05,
    });
    E.lamp(x, y + 2, -5.2, '#ff7a30', 2.6, 0.1);
  }
  pon(boiler, 13, 0, -7.4);
  pon(boiler, 44, 6, -7.4);
  pon(boiler, 102.4, 13, -7.4);
  pon(tank('#4a7a80'), 23.4, 0, -7.2);
  pon(tank('#9a4438'), 26.8, 0, -7.4);
  pon(tank('#9a4438'), 48.4, 6, -7.2);
  pon(tank('#4a7a80'), 83, 3, -7.2);
  pon(tank('#b08a3c'), 86.6, 3, -7.4);
  pon(tank('#4a7a80'), 119, 13, -7.4);
  for (const [x, y] of [
    [-3.4, 0],
    [39.4, 6],
    [97.4, 13],
    [116, 13],
  ]) {
    pon(scoreboard, x, y, -6.4);
    E.lamp(x - 0.6, y + 2.3, -5.2, '#4ae8a0', 0.7, 0.02);
  }
  for (const [x, y] of [
    [8.4, 10.4],
    [28, 14],
    [40, 16],
    [64, 16],
    [76, 14],
    [100, 21.4],
    [122, 23],
  ]) {
    pon(vent, x, y, -8.4);
    const m = E.mesh(blades, { x, y, z: -8.2 });
    turns.push([m, 2.2]);
  }
  [
    [14.4, 8, 2.6, 13],
    [17.9, 10.9, 1.7, 9],
    [46.8, 14.6, 2.6, 13],
    [50.6, 16.4, 1.8, 9],
    [87, 10.2, 2.2, 11],
    [106.4, 22, 2.8, 14],
    [110.4, 20, 1.7, 9],
  ].forEach(([x, y, R, n], i) =>
    turns.push([E.mesh(gear(R, n, i % 2 ? LAT : '#6f8c94'), { x, y, z: -6.6 }), (i % 2 ? -1.6 : 1.6) / R]),
  );
  E.mesh(
    build((b) => {
      for (const [a, c, y, k] of [
        [-10, 10, 13, 2],
        [10, 26, 14, 2.4],
        [26, 48, 19, 2.6],
        [48, 70, 20, 3],
        [70, 92, 21, 3],
        [92, 112, 25.4, 2.4],
        [112, 134, 25, 2.6],
      ]) {
        cable(b, a, c, y, k);
        cable(b, a + 3, c - 2, y + 0.6, k * 0.7);
      }
    }),
  );

  /* Hanging lights aimed at the route */
  for (const [x, y] of [
    [-1.4, 7],
    [18, 7.6],
    [30, 13.4],
    [46, 13.6],
    [57.4, 11],
    [82, 11],
    [96, 20.4],
    [104, 20.6],
    [122, 20],
  ]) {
    E.mesh(
      build((b) => {
        b.box(0, 0.5, 0, 0.1, 18, 0.1, NEG)
          .mat('sheet')
          .cyl(0, 0, 0, 0.95, 0.24, 0.62, 12, '#b04a34')
          .mat()
          .cyl(0, -0.12, 0, 0.5, 0.5, 0.16, 10, '#fff0c0', { glow: 3.4 });
      }),
      { x, y, z: 1.4, noFocus: true },
    );
    E.lamp(x, y - 0.3, 1.4, '#ffcf8c', 2.1, 0.015);
    E.spotlight(x, y + 0.4, 4.4, {
      target: [x + 0.8, y - 5, -6],
      color: '#ffc27c',
      power: 6.6,
      angle: 0.85,
      range: 26,
    });
  }
  /* Floating slag and upward light cast carrier shadows on the wall. */
  E.mesh(
    build((b) => {
      for (let x = 59; x < 80; x += 0.7)
        for (let z = -4; z < 2; z += 0.7)
          b.box(
            x + 0.35,
            -1.4,
            z + 0.35,
            0.7,
            0.4,
            0.7,
            b.rnd() < 0.5 ? '#ff7a20' : b.rnd() < 0.5 ? '#ffa030' : '#ff5a18',
            { glow: 1.2 + b.rnd() * 0.8, j: 0.1 },
          );
    }),
  );
  E.spotlight(65, -0.5, -1.4, {
    target: [66, 8, -5],
    color: '#ff7a30',
    power: 11,
    angle: 1.3,
    range: 20,
    flicker: 0.04,
  });
  E.spotlight(75, -0.5, -1.4, {
    target: [74, 8, -5],
    color: '#ff7a30',
    power: 11,
    angle: 1.3,
    range: 20,
    flicker: 0.04,
  });
  for (const x of [61, 66, 71, 76, 79]) E.lamp(x, 0.1, 0, '#ff7a28', 3, 0.06);
  const ladle = E.mesh(
    build((b) => {
      b.mat('metal')
        .cyl(0, 0, 0, 1.5, 2, 3, 14, '#5a5460', { cap: false })
        .cyl(0, 0, 0, 1.5, 1.5, 0.1, 14, '#4a4450');
      for (const y of [0.3, 1.5, 2.7]) b.cyl(0, y, 0, 1.56 + y * 0.17, 1.6 + y * 0.17, 0.26, 14, '#7c6a60');
      b.mat().cyl(0, 2.5, 0, 1.78, 1.78, 0.1, 14, '#ffb040', { glow: 2.4 }).mat('metal');
      for (const s of [-1, 1])
        b.tube(
          [
            [s * 2, 1.7, 0],
            [s * 2.2, 5, 0],
            [0, 7.2, 0],
          ],
          0.16,
          5,
          ACE,
        );
      b.tube(
        [
          [0, 7, 0],
          [0, 20, 0],
        ],
        0.12,
        4,
        ACE,
      );
    }),
    { x: 70.4, y: 7.4, z: -6 },
  );
  const jet = E.mesh(
    build((b) => b.cyl(0, -1, 0, 0.3, 0.2, 1, 7, '#ffd070', { glow: 3.4 })),
    { x: 68.6, y: 9, z: -4.6, noFocus: true },
  );
  E.spotlight(EXIT, 16, -2.7, {
    target: [EXIT - 3, 13, 3],
    color: '#ffd890',
    power: 12,
    angle: 1.2,
    range: 16,
  });

  const I = {
    board: E.instanced(
      build((b) =>
        b
          .mat('metal')
          .box(0, -0.12, 0, 0.52, 0.12, 2.6, '#525e66', { top: '#6c7a82' })
          .mat()
          .box(0, -0.02, 1.2, 0.52, 0.04, 0.16, AMA),
      ),
      160,
    ),
    rod: E.instanced(
      build((b) => {
        b.mat('metal')
          .push(0, 0, 0, { rx: Math.PI / 2 })
          .cyl(0, -1.3, 0, 0.24, 0.24, 2.6, 8, ACE, { top: '#d8e0dc' })
          .pop()
          .mat()
          .box(0, 0.1, 1.34, 0.1, 0.12, 0.04, NEG);
      }),
      90,
    ),
    slag: E.instanced(
      build((b) => b.mat('rock').rock(0, 0, 0, 0.8, 0.12, 0.55, '#4a2a28', { a: 0.3 })),
      40,
    ),
    lump: E.instanced(
      build((b) => {
        b.mat('metal')
          .box(0, 0, 0, 1.3, 0.16, 1, '#5a6870')
          .mat('wood')
          .box(0, 0.16, 0, 1.05, 0.8, 0.8, '#8a6a4a')
          .mat('metal')
          .box(0, 0.4, 0.42, 1.1, 0.14, 0.04, LAT);
      }),
      40,
    ),
    pressMachine: E.instanced(
      build((b) => {
        b.mat('sheet')
          .box(0, -1, 0, 2.6, 2, 2.6, RED, { top: '#c85a40' })
          .mat('metal')
          .cyl(0, 1, 0, 0.5, 0.5, 7, 10, '#a8b4b8')
          .cyl(0, 1, 0, 0.8, 0.8, 0.3, 10, ACE)
          .box(0, -0.3, 1.32, 1.7, 0.7, 0.08, '#7a2a22')
          .box(-1.05, 0.6, 1.33, 0.18, 0.18, 0.08, '#c8c0b0')
          .box(1.05, 0.6, 1.33, 0.18, 0.18, 0.08, '#c8c0b0')
          .box(0, -1.04, 0, 2.7, 0.14, 2.7, ACE)
          .mat();
        stripes(b, -1.3, 1.3, -0.88, 1.34, 0.4);
      }),
      8,
    ),
    notice: E.instanced(
      build((b) => b.box(0, 0, 0, 0.7, 0.4, 0.4, '#ff5a30', { glow: 3.6 })),
      8,
    ),
    liftPlatform: E.instanced(
      build((b) => {
        b.mat('sheet').box(0, -0.3, 0, 2.9, 0.6, 3, '#5c7078', { top: '#8c9aa0' }).mat();
        stripes(b, -1.45, 1.45, -0.24, 1.52, 0.4);
        b.mat('metal');
        for (const x of [-1.3, 0, 1.3]) b.box(x, 0.3, -1.4, 0.12, 1.4, 0.12, AMA);
        b.box(0, 1.6, -1.4, 2.7, 0.12, 0.14, AMA).box(0, 1, -1.4, 2.7, 0.08, 0.1, AMA);
      }),
      4,
    ),
    carriers: E.instanced(
      build((b) => {
        b.mat('sheet').box(0, -0.27, 0, 3.2, 0.5, 2.6, '#4c7a86', { top: '#7aa8ac' }).mat();
        stripes(b, -1.6, 1.6, -0.24, 1.32, 0.3);
        b.mat('metal').box(0, 0.2, -1.2, 3.2, 0.3, 0.16, AMA);
        for (const x of [-1.4, 1.4])
          b.tube(
            [
              [x, 0.2, -1.2],
              [0, 5.2, -1.2],
            ],
            0.08,
            5,
            ACE,
          );
        b.push(0, 5.2, -1.2, { rx: Math.PI / 2 })
          .cyl(0, -0.3, 0, 0.44, 0.44, 0.6, 10, NEG, { top: LAT })
          .pop();
      }),
      6,
    ),
  };
  const shutter = E.mesh(
      build((b) => {
        b.mat('sheet');
        for (let i = 0; i < 9; i++) b.box(0, i * 0.62, 0, 4.7, 0.58, 0.16, i % 2 ? '#7a868a' : '#8c989c');
        b.mat();
        stripes(b, -2.35, 2.35, 0, 0.1, 0.3);
      }),
      { x: EXIT, z: -2.6 },
    ),
    readyLists = ['board', 'rod', 'pressMachine', 'notice', 'liftPlatform', 'carriers', 'slag', 'lump'];

  /* Articulated player model */
  const g = E.group(),
    t = E.group(g),
    HU = '#f0b48c',
    AZ = '#3a6ab0',
    P = (f, p, y = 0) => E.mesh(build(f), { parent: p, y }),
    ext = (x, y, f) => {
      const q = E.group(t);
      q.position.set(x, y, 0);
      P(f, q);
      return q;
    };
  P((b) => {
    b.mat('fabric')
      .box(0, 0, 0, 0.52, 0.62, 0.4, AZ)
      .box(0, 0.3, 0.02, 0.55, 0.34, 0.42, '#f0e8d4')
      .box(-0.17, 0.28, 0.03, 0.1, 0.38, 0.43, AZ)
      .box(0.17, 0.28, 0.03, 0.1, 0.38, 0.43, AZ)
      .mat()
      .box(-0.17, 0.4, 0.25, 0.07, 0.07, 0.03, '#f0d070', { glow: 0.4 })
      .box(0.17, 0.4, 0.25, 0.07, 0.07, 0.03, '#f0d070', { glow: 0.4 })
      .box(0, 0.02, 0, 0.57, 0.11, 0.45, '#6a4428')
      .box(0.28, -0.1, 0.1, 0.14, 0.26, 0.2, '#7a4e2c')
      .box(0.3, 0.1, 0.12, 0.05, 0.26, 0.05, '#c8d0d0')
      .box(-0.24, -0.08, 0.16, 0.12, 0.2, 0.14, '#7a4e2c')
      .box(0, 0.6, 0.04, 0.44, 0.13, 0.44, '#e0482c');
  }, t);
  const cab = P(
      (b) => {
        b.box(0, 0, 0, 0.44, 0.42, 0.42, HU)
          .box(0, 0.02, -0.17, 0.48, 0.5, 0.16, '#8a3a20')
          .box(-0.21, 0.02, 0.02, 0.06, 0.3, 0.3, '#8a3a20')
          .box(0.21, 0.02, 0.02, 0.06, 0.3, 0.3, '#8a3a20')
          .box(-0.11, 0.16, 0.215, 0.08, 0.12, 0.02, '#241c20')
          .box(0.11, 0.16, 0.215, 0.08, 0.12, 0.02, '#241c20')
          .box(-0.09, 0.22, 0.225, 0.03, 0.04, 0.02, '#fff', { glow: 0.6 })
          .box(0.13, 0.22, 0.225, 0.03, 0.04, 0.02, '#fff', { glow: 0.6 })
          .box(0, 0.06, 0.22, 0.12, 0.03, 0.02, '#c06a50')
          .box(-0.16, 0.08, 0.216, 0.07, 0.05, 0.01, '#f09a80')
          .box(0.17, 0.08, 0.216, 0.07, 0.05, 0.01, '#f09a80')
          .mat('paint')
          .box(0, 0.32, 0, 0.58, 0.18, 0.56, '#f6b820', { top: '#ffd04a' })
          .box(0, 0.48, 0, 0.44, 0.1, 0.42, '#f6b820', { top: '#ffd860' })
          .box(0, 0.31, 0.32, 0.5, 0.06, 0.2, '#f6b820')
          .mat()
          .box(0, 0.4, 0.3, 0.16, 0.13, 0.08, '#fff4d0', { glow: 2 });
      },
      t,
      0.68,
    ),
    tail = E.group(cab);
  tail.position.set(0, 0.12, -0.24);
  P(
    (b) =>
      b
        .mat('fabric')
        .box(0, -0.34, -0.04, 0.17, 0.38, 0.17, '#8a3a20')
        .box(0, -0.02, -0.02, 0.19, 0.08, 0.19, '#e0482c'),
    tail,
  );
  const hair = new Spring(70, 7);
  const bra = (b) =>
      b
        .mat('fabric')
        .box(0, -0.3, 0, 0.18, 0.34, 0.19, '#f0e8d4')
        .mat()
        .box(0, -0.36, 0, 0.19, 0.08, 0.2, '#d8cdb4')
        .box(0, -0.56, 0, 0.18, 0.22, 0.19, '#c8783c'),
    foot = (b) =>
      b
        .mat('fabric')
        .box(0, -0.34, 0, 0.22, 0.38, 0.25, AZ)
        .mat()
        .box(0, -0.36, 0, 0.23, 0.07, 0.26, '#5a8ad0')
        .box(0, -0.58, 0.04, 0.24, 0.24, 0.36, '#5a3a26')
        .box(0, -0.6, 0.05, 0.26, 0.06, 0.4, '#2c2020'),
    bi = ext(-0.36, 0.56, bra),
    bd = ext(0.36, 0.56, bra),
    pi = ext(-0.14, 0.04, foot),
    pd = ext(0.14, 0.04, foot);
  const pipes = [
    [7.4, 5.6, -8],
    [20.6, 5, -8],
    [31, 12, -8],
    [46.5, 5, -8],
    [59, 12, -8],
    [84, 5, -8],
    [96, 11, -8],
    [113, 11, -8],
    [5.4, 11.4, -8],
    [37, 17.4, -8],
  ];
  let nextPoint = 1;

  return {
    impact(p) {
      for (let i = 0; i < 26; i++) {
        const s = i % 2 ? 1 : -1;
        E.bit(
          p.x + s * 1.35,
          p.base + 0.1,
          Math.random() * 2.6 - 1.3,
          i < 14
            ? {
                color: '#8c98a0',
                s: 0.1 + Math.random() * 0.16,
                grow: 0.5,
                life: 0.5 + Math.random() * 0.4,
                vx: s * 3.6 * Math.random(),
                vy: 0.5 + Math.random(),
              }
            : {
                color: '#ffc060',
                glow: 5,
                s: 0.09,
                life: 0.5,
                g: -14,
                vx: s * (2 + Math.random() * 4),
                vy: 2 + Math.random() * 4,
              },
        );
      }
    },
    draw(dt, t2, { S, playerBody, turn, T, ab, visible, faces, runs, step, k, directionSign }) {
      for (const [m, v] of turns) m.rotation.z = v === 2.2 ? -turn * 1.4 - t2 * 0.4 : -turn * v;
      for (const n of readyLists) I[n].begin();
      const nearby = (x, m = 20) => Math.abs(x - E.focus.x) < m,
        corr = (turn / 2.4) * BELT;
      for (const [a, b, y] of BELTS) {
        const L = b - a,
          n = Math.round(L / 0.62);
        for (let i = 0; i < n; i++) {
          const x = a + (((((i / n) * L + corr) % L) + L) % L);
          if (nearby(x)) I.board.put(clamp(x, a + 0.25, b - 0.25), y, 0);
        }
        for (let x = a + 0.4; x < b; x += 1.02) if (nearby(x)) I.rod.put(x, y - 0.4, 0, { rz: -turn * 2 });
      }
      for (const [x0, x1, y] of [
        [-10, 29, 5.4],
        [30, 57, 11.4],
        [90, 134, 18.6],
      ]) {
        const L = x1 - x0;
        for (let i = 0; i < L / 3.6; i++) {
          const x = x0 + ((((i * 3.6 + corr * 0.5) % L) + L) % L);
          if (nearby(x)) I.lump.put(x, y - 0.1, -9.7);
        }
      } // Background machinery responds to the lever too.
      for (let i = 0; i < 26; i++)
        I.slag.put(
          60 + ((i * 3.37 + t2 * 0.16 * (1 + (i % 3))) % 19),
          -0.98 + Math.sin(t2 + i) * 0.03,
          -3.6 + ((i * 1.7) % 5),
          { ry: i + t2 * 0.05, s: 0.5 + (i % 4) * 0.22 },
        );
      for (const p of S.presses) {
        const f = (((T + p.f) % CYCLE) + CYCLE) % CYCLE,
          av = f > 0.55 && f < 1.2;
        I.pressMachine.put(p.x + (av && f < 1 ? Math.sin(t2 * 60) * 0.05 : 0), p.y, -0.1);
        if (av) {
          I.notice.put(p.x, p.base + 7.8, 1.1);
          E.light(p.x, p.base + 5.6, 2.4, '#ff4a20', 5);
        }
      }
      for (const m of S.lifts) I.liftPlatform.put(m.x, m.top, 0);
      for (const q of S.carriers) I.carriers.put(q.x, CARRIERS.y, 0);
      for (const n of readyLists) I[n].end();
      shutter.position.y = 13 + 5.6 * ab;
      shutter.scale.y = Math.max(0.02, 1 - ab);
      /* Periodic ladle pour */
      const c = (t2 * 0.16) % 1,
        v = clamp(Math.min(c - 0.3, 0.7 - c) * 9);
      ladle.rotation.z = v * 0.5;
      jet.visible = v > 0.7;
      jet.scale.y = 10;
      if (jet.visible && nearby(69, 24)) {
        E.light(68.6, 4, -3.6, '#ffa040', 6);
        for (let i = 0; i < 2; i++)
          if (Math.random() < dt * 50)
            E.bit(68.6, -0.8, -4.2, {
              color: '#ffc860',
              glow: 6,
              s: 0.1,
              life: 0.9,
              g: -11,
              vx: (Math.random() - 0.5) * 7,
              vy: 4 + Math.random() * 5,
              vz: Math.random() * 3,
            });
      }
      if (nearby(69, 26) && Math.random() < dt * 14)
        E.bit(59 + Math.random() * 21, -0.9, Math.random() * 5 - 3.6, {
          color: '#ffa040',
          glow: 5,
          s: 0.1,
          life: 1.8,
          vy: 1.6 + Math.random() * 1.4,
          sway: 1,
        });
      for (const [x, y] of H)
        if (nearby(x) && Math.random() < dt * 5)
          E.bit(x + Math.random() * 2 - 1, y + 1.4, -6, {
            color: '#ffb050',
            glow: 5,
            s: 0.09,
            life: 1.6,
            vy: 1.4,
            vz: 1.5,
            sway: 1,
          });
      if ((nextPoint -= dt) < 0) {
        nextPoint = 0.05;
        for (const [x, y, z] of pipes)
          if (nearby(x) && Math.sin(t2 * 0.7 + x) > 0.55)
            E.bit(x, y, z + 0.5, {
              color: '#a8bcc8',
              s: 0.16,
              grow: 0.85,
              life: 1.6 + Math.random(),
              vx: 0.9 + Math.random() * 0.8,
              vy: 1.5 + Math.random(),
              vz: 0.6,
            });
      }
      const so = Math.sin(t2 * 1.3) > 0.1 && Math.sin(t2 * 37) + Math.sin(t2 * 61) > -0.2;
      if (so)
        for (const [x, y] of [
          [21.4, 1.2],
          [56.4, 14],
          [108, 14.4],
        ])
          if (nearby(x)) {
            E.light(x, y, -5.4, '#a8dcff', 4 + Math.random() * 4);
            if (Math.random() < dt * 40)
              E.bit(x, y, -5.6, {
                color: '#d8f0ff',
                glow: 6,
                s: 0.08,
                life: 0.5,
                g: -12,
                vx: (Math.random() - 0.5) * 5,
                vy: Math.random() * 3,
                vz: 1,
              });
          } // Welding sparks
      const air = !playerBody.floor,
        s = Math.sin(step * 1.5),
        a = clamp(runs / 5);
      g.visible = visible;
      g.position.set(
        playerBody.x,
        playerBody.y - 0.08 + (a && !air ? Math.abs(Math.cos(step * 1.5)) * 0.08 : 0),
        0,
      );
      g.rotation.y = faces;
      g.scale.set(1.12 - k * 0.5, 1.12 + k, 1.12 - k * 0.5);
      t.rotation.x = a * 0.16;
      pi.rotation.x = air ? -0.9 : s * a;
      pd.rotation.x = air ? 0.5 : -s * a;
      bi.rotation.x = air ? -2.4 : -s * a * 1.1;
      bd.rotation.x = air ? -2.1 : s * a * 1.1;
      cab.rotation.x = air ? clamp(-playerBody.vy * 0.02, -0.25, 0.3) : Math.sin(t2 * 2.2) * 0.03;
      tail.rotation.x = hair.update(clamp(runs * 0.12 - playerBody.vy * 0.05, -1.3, 1.6), dt || 0.001);
      if (visible) {
        E.light(playerBody.x + Math.sign(faces) * 1.1, playerBody.y + 1, 1.2, '#ffe8b8', 0.9);
        E.spot(3, playerBody.x, playerBody.y - 0.76, 0, 0.55, 0.45);
      }
    },
  };
}
