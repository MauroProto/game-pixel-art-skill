/* Frame-rate independent motion. */
import { V3, TAU, mix, clamp, damp } from './renderer.js';

/* Elbow or knee between two endpoints. Bend toward the supplied direction. */
export function knee(hip, foot, l1, l2, bend) {
  const d = foot.clone().sub(hip),
    L = clamp(d.length(), 0.001, (l1 + l2) * 0.999);
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = Math.sqrt(Math.max(0, l1 * l1 - a * a)),
    side = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
  return hip.clone().addScaledVector(d, a).addScaledVector(side, h);
}
/* Distance-driven walk with planted feet. Finish the step when stopping. Hip offsets use body space. Alternate phases 0 and .5. */
export class Gait {
  constructor({
    legs,
    stride = 1.6,
    lift = 0.3,
    duty = 0.6,
    l1 = 0.4,
    l2 = 0.4,
    sway = 0.05,
    ground = () => 0,
  }) {
    Object.assign(this, { stride, lift, duty, l1, l2, sway, ground });
    this.dist = 0;
    this.still = 0;
    this.amp = 0;
    this.bob = 0;
    this.legs = legs.map((l) => ({
      ...l,
      foot: null,
      from: V3(),
      to: V3(),
      swing: false,
      land: 0,
      hip: V3(),
      kneeP: V3(),
    }));
  }
  reset() {
    for (const l of this.legs) {
      l.foot = null;
      l.swing = false;
      l.land = 0;
    }
    this.amp = this.bob = 0;
  }
  /* Body origin, heading (0 faces +z), distance this frame and elapsed seconds. onStep(foot) can trigger dust or sound. */
  update(pos, h, moved, dt, onStep) {
    const s = Math.sin(h),
      c = Math.cos(h),
      fwd = V3(s, 0, c),
      S = this.stride,
      v = Math.abs(moved) / Math.max(dt, 1e-4);
    this.dist += moved;
    this.still = v < 0.12 ? this.still + dt : 0;
    this.amp = damp(this.amp, clamp(v / 2), 9, dt);
    const quiet = this.still > 0.06;
    for (const l of this.legs) {
      l.hip.set(pos.x + c * l.x + s * l.z, pos.y + l.y + this.bob, pos.z - s * l.x + c * l.z);
      const base = V3(l.hip.x, 0, l.hip.z);
      base.y = this.ground(base.x, base.z);
      if (!l.foot) l.foot = base.clone();
      const ph = (((this.dist / S + l.phase) % 1) + 1) % 1,
        down = () => {
          l.swing = false;
          l.land = 0;
          l.foot.y = this.ground(l.foot.x, l.foot.z);
          onStep?.(l.foot);
        };
      if (quiet) {
        // Finish with a short settling step.
        if (!l.land && (l.swing || l.foot.distanceTo(base) > S * 0.3)) {
          l.land = 1e-4;
          l.from.copy(l.foot);
          l.to.copy(base);
        }
        if (l.land) {
          l.land = Math.min(1, l.land + dt / 0.16);
          l.foot.lerpVectors(l.from, l.to, l.land);
          l.foot.y = Math.max(
            l.foot.y,
            mix(l.from.y, l.to.y, l.land) + Math.sin(l.land * Math.PI) * this.lift * 0.4 * (l.swing ? 0 : 1),
          );
          if (l.land >= 1) down();
        }
      } else if (ph >= this.duty) {
        if (!l.swing) {
          l.swing = true;
          l.from.copy(l.foot);
        }
        l.land = 0;
        const k = (ph - this.duty) / (1 - this.duty),
          t = base.clone().addScaledVector(fwd, S * ((1 - k) * (1 - this.duty) + this.duty / 2));
        t.y = this.ground(t.x, t.z);
        l.foot.lerpVectors(l.from, t, k);
        l.foot.y = mix(l.from.y, t.y, k) + Math.sin(k * Math.PI) * this.lift;
      } else {
        if (l.swing || l.land) down();
        if (l.foot.distanceTo(base) > S) l.foot.copy(base);
      }
      l.kneeP.copy(knee(l.hip, l.foot, this.l1, this.l2, l.back ? fwd.clone().negate() : fwd));
    }
    this.bob = Math.sin((this.dist / S) * TAU * 2) * this.sway * this.amp;
  }
}
/* Stable spring for suspension, antennae, fabric and recoil. */
export class Spring {
  constructor(k = 120, d = 12) {
    this.k = k;
    this.d = d;
    this.x = 0;
    this.v = 0;
  }
  update(target, dt) {
    const n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((target - this.x) * this.k - this.v * this.d) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v) {
    this.v += v;
  }
}
