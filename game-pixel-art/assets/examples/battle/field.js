/* Shared bounds, elevations and obstacles keep movement aligned with visible terrain. */
import { TAU, noise, seeded, smooth } from '../../engine/renderer.js';

export const N = 12,
  RIVALS = 9,
  GATE = { x: 0, z: 19.5 },
  WIDTH = 27,
  LENGTH = 25;
export const height = (x, z) =>
  3.2 * Math.exp(-(((x + 11) / 8) ** 2) - ((z + 4) / 6) ** 2) +
  2 * Math.exp(-(((x - 14) / 7) ** 2) - ((z + 1) / 7) ** 2) +
  0.5 * noise(x * 0.12 + 5, z * 0.12) +
  smooth(WIDTH - 1, WIDTH + 9, Math.abs(x)) * (4 + 5 * noise(x * 0.1, z * 0.1 + 9));
export const FIRES = [
  [8.6, -3.4],
  [-20, 9.5],
  [21, 11],
]; // Burning cart and two braziers double as obstacles.
export const footprint = (z) => Math.sin(z * 0.16) * 2.4; // Path center x at each z
export const pines = [],
  trees = FIRES.map(([x, z]) => ({ x, z, r: 0.9 }));
{
  const r = seeded(12);
  for (let i = 0; i < 1500 && pines.length < 250; i++) {
    const x = r.range(-48, 48),
      z = r.range(-44, 17),
      forest = Math.hypot(x - 4, z + 8) < 3.2 || Math.hypot(x + 19, z - 2) < 3;
    if ((Math.abs(x) < WIDTH - 1 && !forest) || pines.some((a) => Math.hypot(a.x - x, a.z - z) < 2)) continue;
    pines.push({ x, z, ry: r() * TAU, s: r.range(0.8, 1.5), t: Math.floor(r() * 3) });
    trees.push({ x, z, r: 0.4 });
  }
}
