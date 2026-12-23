/* Flat faces with vertex colors. Keep details at least one art pixel wide at the chosen pixelsPerUnit. */
import { T, TAU, V3, clamp, seeded, materialId } from './renderer.js';
const _k = new T.Color(),
  cache = {};
export const linear = (h) => (Array.isArray(h) ? h : (cache[h] ||= (_k.set(h), [_k.r, _k.g, _k.b])));

/* Part options include glow (0 matte, 2–3 window, 5+ light), wind, lit (piece index), up (ground normal), mat (texture) and j (face color variation, default .07). */
export class Builder {
  constructor(seed = 7) {
    this.p = [];
    this.n = [];
    this.c = [];
    this.f = [];
    this.t = [];
    this.mt = 0;
    this.m = new T.Matrix4();
    this.s = [];
    this.sw = 0;
    this.sy = 0;
    this.rnd = seeded(seed);
  }
  push(x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, s = 1 } = {}) {
    this.s.push(this.m.clone());
    this.m.multiply(
      new T.Matrix4().compose(
        V3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
        V3(s, s, s),
      ),
    );
    return this;
  }
  pop() {
    if (!this.s.length) throw new Error('pop() without a matching push()');
    this.m = this.s.pop();
    return this;
  }
  /* Set a default with b.mat('wood'), reset with b.mat() or override per part. */
  mat(n = '') {
    this.mt = materialId(n);
    return this;
  }
  sway(k = 0, y0 = 0) {
    this.sw = k;
    this.sy = y0;
    return this;
  }
  tri(a, b, c, col, { glow = 0, wind = null, lit = null, j = 0.07, up = false, mat = null } = {}) {
    const mt = mat === null ? this.mt : materialId(mat);
    this.t.push(mt, mt, mt);
    const l = [a, b, c],
      q = l.map((v) => V3(...v).applyMatrix4(this.m)),
      n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize(),
      tres = Array.isArray(col) && typeof col[0] === 'string',
      K = tres ? col.map(linear) : [linear(col)],
      t = 1 + this.rnd.range(-j, j);
    q.forEach((v, i) => {
      const k = K[tres ? i : 0];
      this.p.push(v.x, v.y, v.z);
      up ? this.n.push(0, 1, 0) : this.n.push(n.x, n.y, n.z);
      this.c.push(k[0] * t, k[1] * t, k[2] * t, glow);
      this.f.push(
        lit !== null ? -(lit + 1) : wind !== null ? wind : Math.max(0, (l[i][1] - this.sy) * this.sw),
      );
    });
    return this;
  }
  quad(a, b, c, d, col, o) {
    return this.tri(a, b, c, col, o).tri(a, c, d, col, o);
  }
  /* Base at y. Use top to tint the upper face. */
  box(x, y, z, w, h, d, col, o = {}) {
    const a = x - w / 2,
      b = x + w / 2,
      e = z - d / 2,
      f = z + d / 2,
      g = y + h;
    this.quad([a, y, f], [b, y, f], [b, g, f], [a, g, f], col, o);
    this.quad([b, y, e], [a, y, e], [a, g, e], [b, g, e], col, o);
    this.quad([b, y, f], [b, y, e], [b, g, e], [b, g, f], col, o);
    this.quad([a, y, e], [a, y, f], [a, g, f], [a, g, e], col, o);
    this.quad([a, g, f], [b, g, f], [b, g, e], [a, g, e], o.top || col, o);
    return this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], col, o);
  }
  /* Cylinder with s sides or cone when r1 = 0 */
  cyl(x, y, z, r0, r1, h, s, col, o = {}) {
    const P = (i, r, yy) => [x + Math.cos((i / s) * TAU) * r, yy, z + Math.sin((i / s) * TAU) * r],
      q = { j: 0.03, ...o };
    for (let i = 0; i < s; i++) {
      const a = P(i, r0, y),
        b = P(i + 1, r0, y),
        c = P(i + 1, r1, y + h),
        d = P(i, r1, y + h);
      if (r1 > 0.001) this.quad(a, d, c, b, col, q);
      else this.tri(a, [x, y + h, z], b, col, q);
      if (o.cap !== false && r1 > 0.001) this.tri(d, [x, y + h, z], c, o.top || col, q);
    }
    return this;
  }
  /* Organic form with irregularity, subdivisions and optional top color */
  rock(x, y, z, rx, ry, rz, col, o = {}) {
    const g = new T.IcosahedronGeometry(1, o.d ?? 1),
      a = g.attributes.position,
      sd = this.rnd() * 99,
      am = o.a ?? 0.22,
      q = { j: 0.1, ...o };
    const f = (i) => {
      const v = V3().fromBufferAttribute(a, i),
        k =
          1 +
          (am * (Math.sin(v.x * 3.1 + sd) + Math.sin(v.y * 4.3 + sd * 2) + Math.sin(v.z * 3.7 + sd * 3))) / 2;
      return [x + v.x * rx * k, y + v.y * ry * k, z + v.z * rz * k];
    };
    for (let i = 0; i < a.count; i += 3) {
      const p = [f(i), f(i + 1), f(i + 2)],
        n = V3(...p[1])
          .sub(V3(...p[0]))
          .cross(V3(...p[2]).sub(V3(...p[0])))
          .normalize();
      this.tri(...p, o.top && n.y > (o.ty ?? 0.6) ? o.top : col, q);
    }
    return this;
  }
  /* Variable-radius tube with shared rings at bends */
  tube(pts, rs, s, col, o = {}) {
    const P = pts.map((p) => V3(...p)).filter((p, i, l) => !i || p.distanceTo(l[i - 1]) > 1e-5),
      n = P.length,
      R = (i) => (Array.isArray(rs) ? rs[Math.min(i, rs.length - 1)] : rs);
    if (n < 2) return this;
    const dir = (i) =>
        P[Math.min(n - 1, i + 1)]
          .clone()
          .sub(P[Math.max(0, i - 1)])
          .normalize(),
      tr = (i) => P[i + 1].clone().sub(P[i]).normalize();
    let u = null;
    const an = P.map((p, i) => {
      const a0 = i ? tr(i - 1) : tr(0),
        a1 = i < n - 1 ? tr(i) : a0,
        d = a0.clone().add(a1);
      if (d.length() < 0.05) d.copy(a1);
      d.normalize();
      if (!u) u = Math.abs(d.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0);
      u = u.clone().addScaledVector(d, -u.dot(d)).normalize();
      const v = d.clone().cross(u),
        e = 1 / Math.max(0.55, Math.sqrt(Math.max(0, (1 + a0.dot(a1)) / 2))),
        f = a1.clone().sub(a0);
      f.length() > 0.01 ? f.normalize() : f.set(0, 0, 0);
      return Array.from({ length: s + 1 }, (_, k) => {
        const t = (k / s) * TAU,
          q = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
        q.addScaledVector(f, q.dot(f) * (e - 1));
        return [p.x + q.x * R(i), p.y + q.y * R(i), p.z + q.z * R(i)];
      });
    });
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < s; k++) this.quad(an[i][k], an[i][k + 1], an[i + 1][k + 1], an[i + 1][k], col, o);
    if (o.cap)
      for (const i of [0, n - 1])
        for (let k = 0; k < s; k++) this.tri([P[i].x, P[i].y, P[i].z], an[i][k], an[i][k + 1], col, o);
    return this;
  }
  /* Extrude an XY outline along z for gears, signs or structures. */
  extrude(pts, depth, col, o = {}) {
    const c = pts.map((p) => new T.Vector2(...p));
    if (T.ShapeUtils.isClockWise(c)) c.reverse();
    const f = T.ShapeUtils.triangulateShape(c, []),
      z = depth / 2;
    for (const [a, b, d] of f) {
      this.tri([c[a].x, c[a].y, z], [c[b].x, c[b].y, z], [c[d].x, c[d].y, z], o.top || col, o);
      this.tri([c[d].x, c[d].y, -z], [c[b].x, c[b].y, -z], [c[a].x, c[a].y, -z], o.top || col, o);
    }
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length];
      this.quad([p.x, p.y, -z], [q.x, q.y, -z], [q.x, q.y, z], [p.x, p.y, z], col, o);
    });
    return this;
  }
  /* Loft sections along z from tail to nose. Each section supplies half-width, upper and lower spans and axis height. Angle runs from -PI/2 at the belly through 0 at the side to PI/2 at the back. Use sq below 1 for flatter faces. */
  loft(sec, color, { N = 28, M = 18, sq = 0.85, glow = 0, flat = false } = {}) {
    sec = [...sec].sort((a, b) => a.z - b.z).filter((q, i, l) => !i || q.z - l[i - 1].z > 1e-4);
    if (sec.length < 2) throw new Error('loft needs at least two sections at different z positions');
    if (typeof color !== 'function') {
      const c = color;
      color = () => c;
    }
    const z0 = sec[0].z,
      z1 = sec[sec.length - 1].z,
      keys = ['w', 'up', 'down', 'y'];
    const at = (z) => {
      let i = 0;
      while (i < sec.length - 2 && z > sec[i + 1].z) i++;
      const A = sec[Math.max(0, i - 1)],
        B = sec[i],
        C = sec[i + 1],
        D = sec[Math.min(sec.length - 1, i + 2)],
        h = C.z - B.z,
        t = clamp((z - B.z) / h),
        t2 = t * t,
        t3 = t2 * t,
        r = {};
      for (const k of keys) {
        const m1 = (((C[k] || 0) - (A[k] || 0)) / (C.z - A.z || 1)) * h,
          m2 = (((D[k] || 0) - (B[k] || 0)) / (D.z - B.z || 1)) * h;
        r[k] =
          (2 * t3 - 3 * t2 + 1) * (B[k] || 0) +
          (t3 - 2 * t2 + t) * m1 +
          (3 * t2 - 2 * t3) * (C[k] || 0) +
          (t3 - t2) * m2;
        if (k !== 'y') r[k] = Math.max(0.01, r[k]);
      }
      return r;
    };
    const pt = (i, j) => {
      const z = z0 + (z1 - z0) * clamp(i / N),
        q = at(z),
        a = (j / M) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      return V3(Math.sign(c) * Math.pow(Math.abs(c), sq) * q.w, q.y + (s > 0 ? q.up : q.down) * s, z);
    };
    const nm = new T.Matrix3().getNormalMatrix(this.m),
      nor = (i, j) =>
        pt(Math.min(N, i + 1), j)
          .sub(pt(Math.max(0, i - 1), j))
          .cross(pt(i, j + 1).sub(pt(i, j - 1)))
          .normalize()
          .negate();
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const v = pt(i + 0.5, j + 0.5),
          a = ((((j + 0.5) / M) * TAU + Math.PI) % TAU) - Math.PI,
          k = linear(
            color(v.x, v.y, v.z, a > Math.PI / 2 ? Math.PI - a : a < -Math.PI / 2 ? -Math.PI - a : a),
          );
        const put = (i2, j2) => {
          const q = pt(i2, j2).applyMatrix4(this.m),
            n = (flat ? nor(i + 0.5, j + 0.5) : nor(i2, j2)).applyMatrix3(nm).normalize();
          this.t.push(this.mt);
          this.p.push(q.x, q.y, q.z);
          this.n.push(n.x, n.y, n.z);
          this.c.push(...k, glow);
          this.f.push(0);
        };
        put(i, j);
        put(i + 1, j);
        put(i + 1, j + 1);
        put(i, j);
        put(i + 1, j + 1);
        put(i, j + 1);
      }
    return this;
  }
  /* Faceted terrain uses height, color and optional material callbacks. Use part to split and cull tiles, soft to blend vertex colors and y below zero for submerged terrain. */
  terrain(size, n, h, color, o = {}) {
    const q = { j: 0.05, ...o },
      s = size / n,
      P = (i, k) => {
        const x = i * s - size / 2,
          z = k * s - size / 2;
        return [x, h(x, z), z];
      };
    const T3 = (a, b, c) => {
      const n2 = V3(...b)
        .sub(V3(...a))
        .cross(V3(...c).sub(V3(...a)))
        .normalize();
      const col = o.soft
        ? [a, b, c].map((p) => color(p[0], p[1], p[2], n2.y))
        : color((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3, n2.y);
      if (col)
        this.tri(
          a,
          b,
          c,
          col,
          o.mats
            ? {
                ...q,
                mat: o.mats(
                  (a[0] + b[0] + c[0]) / 3,
                  (a[1] + b[1] + c[1]) / 3,
                  (a[2] + b[2] + c[2]) / 3,
                  n2.y,
                ),
              }
            : q,
        );
    };
    const [i0, i1, k0, k1] = o.part || [0, n, 0, n];
    for (let i = i0; i < i1; i++)
      for (let k = k0; k < k1; k++) {
        const a = P(i, k),
          b = P(i + 1, k),
          c = P(i + 1, k + 1),
          d = P(i, k + 1);
        if ((i + k) % 2) {
          T3(a, d, c);
          T3(a, c, b);
        } else {
          T3(a, d, b);
          T3(b, d, c);
        }
      }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry(),
      A = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
    A('position', this.p, 3);
    A('normal', this.n, 3);
    A('aCol', this.c, 4);
    A('aFx', this.f, 1);
    if (this.t.some((x) => x)) A('aMat', this.t, 1);
    return g;
  }
}
/* Sample n + 1 points along a smooth curve. */
export const curve = (pts, n = 16, closed = false) =>
  new T.CatmullRomCurve3(
    pts.map((p) => V3(...p)),
    closed,
  )
    .getPoints(n)
    .map((p) => [p.x, p.y, p.z]);
/* Split into m × m tiles for E.mesh(g, { cull: true }). */
export const tiles = (size, n, m, h, color, o = {}) => {
  const q = Math.ceil(n / m),
    l = [];
  for (let i = 0; i < n; i += q)
    for (let k = 0; k < n; k += q)
      l.push(
        build(
          (b) => b.terrain(size, n, h, color, { ...o, part: [i, Math.min(n, i + q), k, Math.min(n, k + q)] }),
          i * 7 + k + 1,
        ),
      );
  return l;
};
export const build = (fn, seed) => {
  const b = new Builder(seed);
  fn(b);
  return b.geo();
};
