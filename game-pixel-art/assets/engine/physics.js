/* Use Body for platforms, SpatialGrid for crowds and findPath for grid navigation. */
import { clamp } from './renderer.js';

/* Centered boxes in XY. One-way platforms allow upward passage. */
export class Body {
  constructor(x, y, w, h) {
    Object.assign(this, { x, y, w, h, vx: 0, vy: 0, floor: null, coyote: 0, buffer: 0, crushed: false });
  }
  /* Jump buffering and coyote time */
  jump(wants, dt, force, graceTime = 0.1) {
    this.buffer = wants ? graceTime : this.buffer - dt;
    this.coyote = this.floor ? graceTime : this.coyote - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = force + Math.max(0, this.floor?.vy || 0);
      this.buffer = this.coyote = 0;
      this.floor = null;
      return true;
    }
    return false;
  }
  move(solids, dt, gravity = 40) {
    const E = 0.001,
      dx = (s) => (this.w + s.w) / 2 - Math.abs(this.x - s.x),
      dy = (s) => (this.h + s.h) / 2 - Math.abs(this.y - s.y),
      touchesTarget = (s) => dx(s) > 0 && dy(s) > 0;
    if (this.floor) {
      this.x += (this.floor.vx || 0) * dt;
      this.y += (this.floor.vy || 0) * dt;
    }
    this.vy = Math.max(this.vy - gravity * dt, -30);
    this.crushed = false;
    this.wall = 0;
    /* Resolve shallow lateral overlap away from the top edge. */
    this.x += this.vx * dt;
    for (const s of solids)
      if (
        !s.oneWay &&
        touchesTarget(s) &&
        dx(s) < Math.abs(this.vx - (s.vx || 0)) * dt + 0.12 &&
        dy(s) > 0.12
      ) {
        const l = Math.sign(this.x - s.x) || 1;
        this.x = s.x + l * ((this.w + s.w) / 2 + E);
        if (this.vx * l < 0) this.vx = 0;
        this.wall = -l;
      }
    /* Resolve ceilings before floors. Remaining overlap means the body is crushed. */
    const previous = this.y - this.h / 2;
    this.y += this.vy * dt;
    this.floor = null;
    for (const s of solids)
      if (!s.oneWay && touchesTarget(s) && this.y < s.y && previous < s.y) {
        this.y = s.y - (s.h + this.h) / 2 - E;
        this.vy = Math.min(this.vy, s.vy || 0);
      }
    for (const s of solids)
      if (
        touchesTarget(s) &&
        this.y > s.y &&
        this.vy <= (s.vy || 0) + 0.01 &&
        previous >= s.y + s.h / 2 - 0.25
      ) {
        this.y = s.y + (s.h + this.h) / 2 - E;
        this.vy = 0;
        this.floor = s;
      }
    if (this.floor)
      for (const s of solids)
        if (s !== this.floor && !s.oneWay && s.y > this.y && touchesTarget(s) && dy(s) > 0.1)
          this.crushed = true;
  }
}
/* Slide a circle out of other circles in XZ. */
export function pushOut(p, r, itemsList) {
  let impact = null;
  for (const s of itemsList) {
    const x = p.x - s.x,
      z = p.z - s.z,
      m = r + s.r,
      d2 = x * x + z * z;
    if (d2 < m * m) {
      const d = Math.sqrt(d2) || 0.001;
      p.x = s.x + (x / d) * m;
      p.z = s.z + (z / d) * m;
      impact = s;
    }
  }
  return impact;
}
/* Rebuild every step before querying neighbors. */
export class SpatialGrid {
  constructor(sideLength = 3) {
    this.l = sideLength;
    this.m = new Map();
  }
  clear() {
    this.m.clear();
    return this;
  }
  k(x, z) {
    return (Math.floor(x / this.l) * 73856093) ^ (Math.floor(z / this.l) * 19349663);
  }
  place(o) {
    const k = this.k(o.x, o.z),
      c = this.m.get(k);
    c ? c.push(o) : this.m.set(k, [o]);
  }
  nearby(x, z, r, fn) {
    const n = Math.ceil(r / this.l),
      v = new Set();
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const k = this.k(x + i * this.l, z + j * this.l);
        if (v.has(k)) continue;
        v.add(k);
        const c = this.m.get(k);
        if (c)
          for (const o of c) {
            const d = Math.hypot(o.x - x, o.z - z);
            if (d <= r) fn(o, d);
          }
      }
  }
}
/* Shortest walkable path as coordinate pairs, or null. */
export function findPath(w, h, walkable, a, b) {
  const I = (x, y) => y * w + x,
    cameFrom = new Map([[I(...a), -1]]),
    g = new Map([[I(...a), 0]]),
    ab = [[0, a[0], a[1]]],
    H = (x, y) => Math.abs(x - b[0]) + Math.abs(y - b[1]);
  while (ab.length) {
    let m = 0;
    for (let i = 1; i < ab.length; i++) if (ab[i][0] < ab[m][0]) m = i;
    const [, x, y] = ab.splice(m, 1)[0];
    if (x === b[0] && y === b[1]) {
      const r = [];
      let k = I(x, y);
      while (k >= 0) {
        r.push([k % w, Math.floor(k / w)]);
        k = cameFrom.get(k);
      }
      return r.reverse();
    }
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const p = x + i,
        q = y + j,
        k = I(p, q),
        c = g.get(I(x, y)) + 1;
      if (p < 0 || q < 0 || p >= w || q >= h || !walkable(p, q) || (g.has(k) && g.get(k) <= c)) continue;
      g.set(k, c);
      cameFrom.set(k, I(x, y));
      ab.push([c + H(p, q), p, q]);
    }
  }
  return null;
}
