/* A closed curve defines the terrain, opponent paths, minimap and lap counter. */
import { clamp, mix, smooth, noise } from '../../engine/renderer.js';
import { curve } from '../../engine/modeling.js';

export const WIDTH = 4.6,
  N = 480;
export const T = curve(
  [
    [-6, 0, -50],
    [24, 0, -52],
    [50, 0, -40],
    [52, 0, -14],
    [30, 0, -4],
    [32, 0, 18],
    [52, 0, 32],
    [40, 0, 52],
    [8, 0, 46],
    [-6, 0, 22],
    [-28, 0, 18],
    [-32, 0, 42],
    [-52, 0, 40],
    [-54, 0, 6],
    [-34, 0, -10],
    [-38, 0, -36],
  ],
  N,
  true,
)
  .slice(0, N)
  .map((p) => ({ x: p[0], z: p[2] }));
T.forEach((p, i) => {
  const q = T[(i + 1) % N],
    r = T[(i + N - 1) % N];
  p.h = Math.atan2(q.x - r.x, q.z - r.z);
});
export const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // Wrap to [-PI, PI].
T.forEach((p, i) => {
  p.bendCurve = Math.abs(turn(T[(i + 9) % N].h - T[(i + N - 3) % N].h));
});
export const nearest = (x, z, startIndex = -1) => {
  let b = 1e9,
    k = 0;
  const n = startIndex < 0 ? N : 24;
  for (let j = 0; j < n; j++) {
    const i = startIndex < 0 ? j : (startIndex + j - 8 + N) % N,
      d = (T[i].x - x) ** 2 + (T[i].z - z) ** 2;
    if (d < b) {
      b = d;
      k = i;
    }
  }
  return [k, Math.sqrt(b)];
};
export const HILLS = [40, 215, 372]; // Jumps on straights
const farAway = (a, b) => {
  const d = Math.abs(a - b) % N;
  return Math.min(d, N - d);
};
export function elevation(x, z) {
  const [i, d] = nearest(x, z),
    groundLevel =
      1.2 * noise(x * 0.05 + 9, z * 0.05) +
      HILLS.reduce((s, l) => s + 1.5 * Math.exp(-((farAway(i, l) / 5) ** 2)) * smooth(9, 5, d), 0);
  const m = noise(x * 0.05 + 40, z * 0.05 + 7) * 1.6 + noise(x * 0.13, z * 0.13 + 30) * 0.25,
    q = clamp((m - 0.62) * 3.4, 0, 3),
    mesa = (Math.floor(q) + smooth(0, 0.3, q % 1)) * 3.4; // Flat terraces form mesas.
  return groundLevel + mesa * smooth(8.5, 11.5, d) + smooth(6, 9, d) * 0.5;
}
export const L0 = 90;
const STEP = 1,
  W = (L0 * 2) / STEP + 1,
  HM = new Float32Array(W * W);
for (let i = 0; i < W; i++)
  for (let k = 0; k < W; k++) HM[i * W + k] = elevation(i * STEP - L0, k * STEP - L0);
export const groundLevel = (x, z) => {
  const a = clamp((x + L0) / STEP, 0, W - 1.01),
    b = clamp((z + L0) / STEP, 0, W - 1.01),
    i = Math.floor(a),
    k = Math.floor(b),
    u = a - i,
    v = b - k;
  return mix(
    mix(HM[i * W + k], HM[(i + 1) * W + k], u),
    mix(HM[i * W + k + 1], HM[(i + 1) * W + k + 1], u),
    v,
  );
};
