/* Dust Cup. Six cars share a dirt circuit. Hold a drift to charge boost and release to fire it. */
import { V3, clamp, damp } from '../../engine/renderer.js';
import { Spring } from '../../engine/animation.js';
import { createGame } from '../../engine/shell.js';
import { T, N, WIDTH, turn, nearest, groundLevel } from './track.js';
import { CARS, PAL, createArt } from './art.js';

const LAPS = 3,
  pathLine =
    'M' +
    T.filter((_, i) => i % 6 === 0)
      .map((p) => `${p.x | 0} ${p.z | 0}`)
      .join('L') +
    'Z',
  pos = V3();
let E,
  art,
  cars,
  driver,
  end,
  noticeTime,
  notice,
  order,
  mapTimer = 0;

/* Identical physics for all drivers */
class Car {
  constructor(i) {
    const p = T[(N - 6 - i * 5) % N],
      l = i % 2 ? 1.7 : -1.7;
    Object.assign(this, {
      i,
      x: p.x + Math.cos(p.h) * l,
      z: p.z - Math.sin(p.h) * l,
      h: p.h,
      vx: 0,
      vz: 0,
      vy: 0,
      gx: 0,
      k: N - 6 - i * 5,
      lap: 0,
      charge: 0,
      turbo: 0,
      lane: l,
      turnR: 0,
      roll: new Spring(90, 9),
      pitch: new Spring(110, 10),
      y: 0,
      air: 0,
      rank: 0,
      finished: 0,
      stuck: 0,
      skill: 0.955 - i * 0.024,
    });
    this.y = groundLevel(this.x, this.z);
  }
  get progress() {
    return this.lap * N + this.k;
  }
  move(gas, dir, drift, dt) {
    const s = Math.sin(this.h),
      c = Math.cos(this.h);
    let vf = this.vx * s + this.vz * c,
      vl = this.vx * c - this.vz * s;
    const [k, d] = nearest(this.x, this.z, this.k),
      outside = d > WIDTH + 0.8,
      floor = this.air <= 0;
    if (k < this.k - N / 2) this.lap++;
    else if (k > this.k + N / 2) this.lap--;
    this.k = k;
    this.d = d;
    this.turbo = Math.max(0, this.turbo - dt);
    const max = (outside ? 10 : 18.5) + (this.turbo > 0 ? 7 : 0);
    drift = drift && vf > 6;
    if (floor) {
      vf +=
        (gas > 0
          ? (this.turbo > 0 ? 34 : 17) * Math.max(0, 1 - vf / max)
          : gas < 0
            ? -(vf > 0 ? 30 : 8)
            : -3 * Math.sign(vf)) * dt;
      if (vf > max) vf = damp(vf, max, 2.5, dt);
      vf = Math.max(vf, -5);
      vl *= Math.exp(-(drift ? 1.7 : 7.5) * dt);
    }
    this.h += dir * (drift ? 2.75 : 2.15) * clamp(vf / 7, -1, 1) * (floor ? 1 : 0.3) * -1 * dt;
    this.drifting = drift && Math.abs(dir) > 0.2 && floor;
    if (this.drifting) this.charge = Math.min(1, this.charge + dt * (0.5 + Math.abs(vl) * 0.16));
    else if (this.charge > 0 && !drift) {
      if (this.charge > 0.25) {
        this.turbo = this.charge * 1.7;
        this.shot = this.charge;
      }
      this.charge = 0;
    }
    this.vx = s * vf + c * vl;
    this.vz = c * vf - s * vl;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.vf = vf;
    this.vl = vl;
    this.turnR += (vf * dt) / 0.36;
    const g = groundLevel(this.x, this.z);
    if (g > this.y + 0.9 && d > 7) {
      const p = T[k],
        dx = p.x - this.x,
        dz = p.z - this.z,
        l = Math.hypot(dx, dz) || 1;
      this.x += (dx / l) * 0.12;
      this.z += (dz / l) * 0.12;
      this.vx *= 0.96;
      this.vz *= 0.96;
      this.crash = Math.max(this.crash || 0, Math.abs(vf) * 0.06);
    } // Bounce back onto the track.
    this.vy -= 26 * dt;
    this.y += this.vy * dt;
    const gg = Math.min(groundLevel(this.x, this.z), this.y + 1.2);
    if (this.y <= gg) {
      if (this.air > 0.25) {
        this.pitch.kick(-this.air * 3);
        this.fell = this.air;
      }
      this.vy = Math.min(6.5, Math.max(-4, (gg - (this.gy ?? gg)) / dt));
      this.y = gg;
      this.air = 0;
    } else this.air += dt;
    this.gy = gg;
  }
  /* Look ahead, brake for turns and steer around slower cars. */
  decide(dt) {
    const v = Math.max(4, this.vf || 0),
      a = T[(this.k + Math.round(5 + v * 0.55)) % N];
    let car = this.lane;
    for (const o of cars)
      if (o !== this) {
        const dx = o.x - this.x,
          dz = o.z - this.z,
          f = dx * Math.sin(this.h) + dz * Math.cos(this.h),
          l = dx * Math.cos(this.h) - dz * Math.sin(this.h);
        if (f > 0 && f < 7 && Math.abs(l) < 1.8) car -= Math.sign(l || this.lane || 1) * 2.2;
      }
    car = clamp(car, -2.9, 2.9);
    const e = turn(
        Math.atan2(a.x + Math.cos(a.h) * car - this.x, a.z - Math.sin(a.h) * car - this.z) - this.h,
      ),
      max = 18.5 * this.skill * (1 - 0.3 * clamp(T[(this.k + 12) % N].bendCurve - 0.5, 0, 1));
    this.stuck = Math.abs(this.vf) < 2 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    if (this.stuck > 1.2) {
      const p = T[this.k];
      this.x = p.x;
      this.z = p.z;
      this.h = p.h;
      this.y = groundLevel(p.x, p.z);
      this.stuck = 0;
    }
    const right = this.charge > 0 ? Math.abs(e) > 0.12 && this.charge < 0.98 : Math.abs(e) > 0.34;
    return [v > max ? 0 : 1, clamp(-e * 2.6, -1, 1), right];
  }
}

createGame({
  title: 'Dust Cup',
  tagline: 'Race five rivals through three canyon laps. Finish in the top three.',
  placement: 'bottom',
  help: [
    ['W S', 'accelerate and brake'],
    ['A D', 'steer'],
    ['Space', 'drift to charge boost, release to fire'],
  ],
  touchHelp: [
    ['Stick', 'steer'],
    ['Drift', 'hold to charge boost, release to fire'],
  ],
  touch: { stick: true, buttons: [['a', 'Drift']] },
  theme: {
    font: '"Jersey 25",ui-monospace,monospace',
    ink: '#fff4de',
    background: '#3c1420',
    accent: '#2cc4d4',
    onAccent: '#2a1010',
  },
  engine: {
    yaw: 0.45,
    pitch: 0.82,
    viewHeight: 27,
    minWidth: 20,
    shadowArea: 34,
    shaftTop: 9,
    maxBits: 2200,
    maxLights: 28,
  },

  init(J) {
    if (!E) {
      E = J.E;
      art = createArt(E);
    }
    cars = CARS.map((_, i) => new Car(i));
    driver = cars[0];
    Object.assign(driver, new Car(3));
    driver.i = 0;
    cars[3] = new Car(0);
    cars[3].i = 3;
    cars[3].skill = 0.87;
    end = 0;
    noticeTime = 1.6;
    notice = 'Go!';
    order = [...cars];
    E.focus.set(driver.x, driver.y, driver.z);
  },

  update(dt, J) {
    const { I, A } = J;
    noticeTime -= dt;
    for (const a of cars) {
      const [g, d, r] =
        a !== driver || a.finished
          ? a.decide(dt)
          : [I.touch && !I.robot ? 1 : I.y > 0.2 ? 1 : I.y < -0.2 ? -1 : 0, I.x, I.hold('a')];
      a.move(a.finished ? 0.4 * g : g, d, r, dt);
    }
    for (let i = 0; i < 6; i++)
      for (let j = i + 1; j < 6; j++) {
        const a = cars[i],
          b = cars[j],
          x = b.x - a.x,
          z = b.z - a.z,
          d = Math.hypot(x, z) || 0.01;
        if (d < 1.75 && Math.abs(a.y - b.y) < 1) {
          const n = (1.75 - d) / 2,
            u = x / d,
            w = z / d,
            v = (b.vx - a.vx) * u + (b.vz - a.vz) * w;
          a.x -= u * n;
          a.z -= w * n;
          b.x += u * n;
          b.z += w * n;
          if (v < 0) {
            a.vx += u * v * 0.7;
            a.vz += w * v * 0.7;
            b.vx -= u * v * 0.7;
            b.vz -= w * v * 0.7;
            if (a === driver || b === driver) driver.crash = Math.max(driver.crash || 0, -v * 0.07);
          }
        }
      }
    order.sort((a, b) => (a.finished || 99) - (b.finished || 99) || b.progress - a.progress);
    for (const a of cars)
      if (!a.finished && a.lap > LAPS) {
        a.finished = ++end;
        if (a === driver) {
          noticeTime = 9;
          notice = a.finished + '.º';
        }
      }
    if (driver.lap > (driver.uv ?? 1) && driver.lap <= LAPS) {
      noticeTime = 1.6;
      notice = driver.lap === LAPS ? 'Final lap' : 'Lap ' + driver.lap;
      A.tone(660, 0.3, 0.2, { type: 'square', to: 990 });
    }
    driver.uv = Math.max(driver.uv ?? 1, driver.lap);
    if (driver.shot) {
      A.hit(0.6, 400, 0.3, { type: 'bandpass', to: 2400 });
      E.shake(0.12);
      driver.shot = 0;
    }
    if (driver.fell) {
      A.hit(0.25, 300, 0.4);
      E.shake(0.2);
      for (let i = 0; i < 12; i++) art.dust(driver, 1.6);
      driver.fell = 0;
    }
    if (driver.crash > 0.15) {
      A.hit(0.18, 1400, Math.min(0.5, driver.crash), { to: 200 });
      E.shake(driver.crash * 0.4);
    }
    driver.crash = 0;
    if (driver.finished) {
      driver.finish = (driver.finish || 0) + dt;
      if (driver.finish > 1.6)
        driver.finished <= 3
          ? J.win(
              ['', 'Champion!', 'Second', 'Third'][driver.finished],
              `Your time was ${J.time.toFixed(1)} seconds.`,
            )
          : J.lose(
              'Off the podium',
              `You finished in position ${driver.finished}. Longer drifts build more boost.`,
            );
    } else if (end >= 3) J.lose('Off the podium', 'Three rivals crossed the line ahead of you.');
  },

  draw(dt, t, J) {
    const { A } = J,
      live = J.state === 'playing',
      dem = J.state === 'menu';
    E.applyMood(PAL);
    art.draw(dt, t, cars, driver, live);
    if (dem) {
      const p = T[Math.floor(t * 5) % N];
      E.follow(pos.set(p.x, 0, p.z), dt, 1.5);
    } else E.follow(pos.set(driver.x + driver.vx * 0.32, driver.y, driver.z + driver.vz * 0.32), dt, 5);
    const v = clamp((driver.vf || 0) / 24);
    A.loop('engine', 'lowpass', 120 + v * 520 + (driver.turbo > 0 ? 300 : 0), live ? 0.1 + v * 0.16 : 0);
    A.loop('tire', 'bandpass', 1700, live && driver.drifting ? 0.06 : 0);
    if (live) A.music('action', driver.lap >= LAPS ? 1 : 0.7);
    else A.music(null);
    if (!dem && (mapTimer -= dt) <= 0) {
      mapTimer = 0.08;
      const pu = order.indexOf(driver) + 1;
      J.setHUD(
        `<div id="pos">${pu}<small>/6</small></div><div id="lap">Lap ${clamp(driver.lap, 1, LAPS)}/${LAPS}</div><svg id="minimap" viewBox="-64 -62 126 124"><path d="${pathLine}"/>${cars
          .filter((a) => a !== driver)
          .map((a) => `<circle cx="${a.x | 0}" cy="${a.z | 0}" r="4"/>`)
          .join(
            '',
          )}<circle class="driver" cx="${driver.x | 0}" cy="${driver.z | 0}" r="6"/></svg><div id="turbo" class="${driver.turbo > 0 ? 'on' : ''}"><i style="width:${Math.round(100 * (driver.turbo > 0 ? driver.turbo / 1.7 : driver.charge))}%"></i></div>${noticeTime > 0 ? `<div id="shout">${notice}</div>` : ''}`,
      );
    }
  },

  tests: {
    player: () => ({ x: driver.x, y: driver.y, z: driver.z }),
    bot() {
      const [g, d, r] = driver.decide(1 / 30);
      driver.skill = 1.02;
      return { x: d, y: g || -0.1, a: r };
    },
    badBot: () => ({ x: 0.3, y: 0.2 }),
    cars: () =>
      cars.map((a) => [
        a.i,
        +(a.progress / N).toFixed(2),
        +(a.d || 0).toFixed(1),
        +(a.vf || 0).toFixed(1),
        a.finished,
      ]),
    data: () => ({ rank: order.indexOf(driver) + 1, speed: (driver.vf || 0).toFixed(1) }),
  },
});
