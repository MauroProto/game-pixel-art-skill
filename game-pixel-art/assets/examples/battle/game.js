/* Broken Pass. Issue orders by choosing a squad and a destination or enemy. Weapon matchups and flanking affect morale. */
import { V3, TAU, clamp, damp, angDiff, MARK } from '../../engine/renderer.js';
import { SpatialGrid, pushOut } from '../../engine/physics.js';
import { createGame } from '../../engine/shell.js';
import { N, RIVALS, GATE, WIDTH, LENGTH, height, trees } from './field.js';
import { PAL, COL, createArt } from './art.js';

const TYPE = {
  spear: { n: 'Spears', speed: 3.1, hp: 3.2, da: 1, reach: 1.75, beats: { sword: 1.7 } },
  sword: { n: 'Swords', speed: 4.1, hp: 3.6, da: 1, reach: 1.05, beats: { bow: 1.9 } },
  bow: { n: 'Bows', speed: 3.6, hp: 2.1, da: 0.5, reach: 1, projectile: 13, beats: { spear: 1.35 } },
};
const ALLIES = [
  ['sword', -13, 9],
  ['spear', -4.6, 7.5],
  ['spear', 4.6, 7.5],
  ['sword', 13, 9],
  ['bow', -4.4, 13],
  ['bow', 4.4, 13],
];
const WAVES = [
  [
    2,
    [
      ['sword', -7],
      ['spear', 0],
      ['sword', 7],
    ],
  ],
  [
    36,
    [
      ['sword', -20, 1],
      ['spear', -4],
      ['bow', 4],
    ],
  ],
  [
    74,
    [
      ['sword', 20, 1],
      ['spear', -5],
      ['spear', 5],
      ['bow', 0],
    ],
  ],
]; // Time in seconds, then [weapon, x, flank]

let E, J0, squads, arrows, selected, capture, waveIndex, casualties, slowMode, breath, dragForce, art;
const G = new SpatialGrid(2.5),
  spotlight = V3(),
  tip = V3();

/* Squads */
class Squad {
  constructor(kindId, team, x, z, flankRoute = 0) {
    Object.assign(this, {
      kindId,
      T: TYPE[kindId],
      team,
      x,
      z,
      h: team ? 0 : Math.PI,
      flankRoute,
      morale: 100,
      fleeing: false,
      order: null,
      fighting: 0,
      thinking: Math.random(),
    });
    this.troops = Array.from({ length: team ? RIVALS : N }, (_, i) => {
      const [a, b] = this.rank(i);
      return {
        x: a,
        z: b,
        hp: this.T.hp,
        cd: Math.random(),
        f: Math.random() * TAU,
        h: this.h,
        aim: Math.random() * 0.2,
        impact: 0,
        obj: null,
      };
    });
  }
  rank(i) {
    const c = this.kindId === 'bow' ? 6 : 4,
      a = ((i % c) - (c - 1) / 2) * 1.05,
      b = -(Math.floor(i / c) - 0.8) * 1.05,
      s = Math.sin(this.h),
      k = Math.cos(this.h);
    return [this.x + a * k + b * s, this.z - a * s + b * k];
  }
  get alive() {
    return !this.fleeing && this.troops.length > 0;
  }
  move(dt) {
    const o = this.order,
      T = this.T;
    let v = 0;
    if (this.fleeing && !this.team && this.z > 15 && this.troops.length > 3) {
      this.fleeing = false;
      this.morale = 45;
      this.order = null;
      J0.A.tone(294, 0.3, 0.15, { type: 'square', to: 440 });
    } // Friendly squads regroup at the gate.
    this.fighting = Math.max(0, this.fighting - dt);
    if (this.fighting <= 0) this.morale = Math.min(100, this.morale + 3 * dt);
    if (this.fleeing) {
      this.z += (this.team ? -1 : 1) * 5 * dt;
    } else if (o) {
      if (o.obj && !o.obj.alive) this.order = null;
      else {
        const x = o.obj ? o.obj.x : o.x,
          z = o.obj ? o.obj.z : o.z,
          dx = x - this.x,
          dz = z - this.z,
          d = Math.hypot(dx, dz),
          end = o.obj ? (T.projectile ? T.projectile * 0.8 : 1.6) : 0.25;
        if (d > end) {
          v = o.obj && this.fighting > 0 && !T.projectile ? 0 : T.speed;
          this.h += clamp(angDiff(this.h, Math.atan2(dx, dz)), -3 * dt, 3 * dt);
          this.x += (dx / d) * v * dt;
          this.z += (dz / d) * v * dt;
        } else if (!o.obj) this.order = null;
      }
    }
    this.stationary = v ? 0 : (this.stationary || 0) + dt;
    if (!this.fleeing) {
      let sx = 0,
        sz = 0;
      for (const s of this.troops) {
        sx += s.x;
        sz += s.z;
      }
      sx /= this.troops.length;
      sz /= this.troops.length;
      const k = this.fighting > 0 && !o ? 2 : 0.5;
      this.x = damp(this.x, sx, k, dt);
      this.z = damp(this.z, sz, k, dt);
    } // Center follows the troops.
    if (!v && !this.fleeing) {
      const e = closestPoint(this, T.projectile || 9);
      if (e) this.h += clamp(angDiff(this.h, Math.atan2(e.x - this.x, e.z - this.z)), -1.2 * dt, 1.2 * dt);
    } // Turning toward an attacker takes time, which rewards flanking.
    this.x = clamp(this.x, -WIDTH, WIDTH);
  }
}
const closestPoint = (e, r = 1e9, f = () => 1) => {
  let b = null,
    m = r;
  for (const o of squads)
    if (o.team !== e.team && o.alive) {
      const d = Math.hypot(o.x - e.x, o.z - e.z) * f(o);
      if (d < m) {
        m = d;
        b = o;
      }
    }
  return b;
};
const command = (e, o) => {
  if (e?.alive) e.order = o;
};

function strike(a, ea, s, es, da, arrow) {
  const flank = Math.abs(angDiff(es.h, Math.atan2(a.x - s.x, a.z - s.z))),
    k = arrow ? 1 : flank > 2 ? 2.2 : flank > 1.15 ? 1.6 : 1,
    hill = height(a.x, a.z) > height(s.x, s.z) + 0.6 ? 1.3 : 1;
  s.hp -= 0.85 * da * (ea.T.beats[es.kindId] || 1) * k * hill * (es.kindId === 'sword' && arrow ? 0.6 : 1);
  s.impact = 1;
  es.fighting = 1.2;
  if (!arrow) ea.fighting = 1.2;
  es.morale -= 1.1 * k;
  const y = height(s.x, s.z);
  E.burst(s.x, y + 0.6, s.z, 3, '#ffffff', { speed: 2, glow: 0.1, size: 0.12, g: -8, life: 0.4 });
  if (s.hp > 0) return;
  es.troops.splice(es.troops.indexOf(s), 1);
  es.morale -= 6 * k;
  casualties[es.team]++;
  E.burst(s.x, y + 0.4, s.z, 12, '#eef4fc', { speed: 2.6, glow: 0.1, size: 0.26, g: -5, life: 0.8 });
  E.burst(s.x, y + 0.6, s.z, 4, COL[es.team].c, { speed: 3, glow: 0.1, size: 0.18, g: -10, life: 0.8 }); // Snow covers fallen soldiers.
}
function soldiers(dt, J) {
  G.clear();
  for (const e of squads)
    for (const s of e.troops) {
      s.e = e;
      G.place(s);
    }
  let soundNoise = 0;
  for (const e of squads) {
    const T = e.T;
    for (let i = 0; i < e.troops.length; i++) {
      const s = e.troops[i];
      s.impact = Math.max(0, s.impact - dt * 4);
      s.cd -= dt;
      if (s.obj && (s.obj.hp <= 0 || (s.obj.e.fleeing && e.fighting <= 0))) s.obj = null;
      if (!e.fleeing && (s.aim -= dt) <= 0) {
        s.aim = 0.2;
        let m = 2.6,
          b = null;
        G.nearby(s.x, s.z, 2.6, (o, d) => {
          if (o.e.team !== e.team && d < m) {
            m = d;
            b = o;
          }
        });
        s.obj = b;
        if (!b && T.projectile && e.stationary > 0.4 && s.cd <= 0) {
          const q = e.order?.obj || closestPoint(e, T.projectile + 1.5);
          if (q?.alive && Math.hypot(q.x - s.x, q.z - s.z) < T.projectile + 2) {
            const o = q.troops[Math.floor(Math.random() * q.troops.length)],
              d = Math.hypot(o.x - s.x, o.z - s.z);
            arrows.push({
              x: s.x,
              z: s.z,
              y: height(s.x, s.z) + 0.9,
              tx: o.x + (Math.random() - 0.5) * 1.4,
              tz: o.z + (Math.random() - 0.5) * 1.4,
              t: 0,
              d: 0.35 + d * 0.055,
              e,
              s,
            });
            s.cd = 2.1 + Math.random() * 0.5;
            s.impact = 0.6;
            soundNoise |= 2;
          }
        }
      }
      let tx,
        tz,
        v = T.speed * 1.25;
      if (e.fleeing) {
        tx = s.x + Math.sin(s.f) * 2;
        tz = s.z + (e.team ? -6 : 6);
        v = 5;
      } else if (s.obj && (!e.order || e.order.obj || T.projectile)) {
        const d = Math.hypot(s.obj.x - s.x, s.obj.z - s.z);
        s.h += clamp(angDiff(s.h, Math.atan2(s.obj.x - s.x, s.obj.z - s.z)), -9 * dt, 9 * dt);
        if (d < T.reach + 0.35) {
          v = 0;
          if (s.cd <= 0) {
            s.cd = 0.8 + Math.random() * 0.35;
            s.attacks = 1;
            soundNoise |= 1;
            strike(s, e, s.obj, s.obj.e, T.da);
          }
        }
        tx = s.obj.x;
        tz = s.obj.z;
      } else [tx, tz] = e.rank(i);
      const dx = tx - s.x,
        dz = tz - s.z,
        d = Math.hypot(dx, dz),
        w = v ? Math.min(v, d * 5) : 0;
      if (d > 0.06 && w > 0.05) {
        s.x += (dx / d) * w * dt;
        s.z += (dz / d) * w * dt;
        if (w > 0.6) s.h += clamp(angDiff(s.h, Math.atan2(dx, dz)), -8 * dt, 8 * dt);
      } else if (!s.obj) s.h += clamp(angDiff(s.h, e.h), -5 * dt, 5 * dt);
      s.v = w;
      s.f += w * dt * 3.2;
      s.attacks = Math.max(0, (s.attacks || 0) - dt * 4);
      G.nearby(s.x, s.z, 0.78, (o, q) => {
        if (o !== s && q > 0) {
          const k = ((0.78 - q) * 6 * dt) / q;
          s.x += (s.x - o.x) * k;
          s.z += (s.z - o.z) * k;
        }
      });
      pushOut(s, 0.25, trees);
      if (s.z > GATE.z - 0.2 && !e.fleeing) s.z = GATE.z - 0.2;
    }
    if (e.fleeing) e.troops = e.troops.filter((s) => Math.abs(s.z) < 36);
    else if (e.troops.length && (e.morale <= 0 || e.troops.length <= 3)) {
      e.fleeing = true;
      if (selected === e) selected = null;
      J.A.tone(e.team ? 392 : 196, 0.5, 0.2, { type: 'square', to: e.team ? 588 : 130 });
      for (const o of squads) if (o.team === e.team && Math.hypot(o.x - e.x, o.z - e.z) < 9) o.morale -= 12;
    }
  } // Panic spreads.
  for (const f of arrows)
    if ((f.t += dt / f.d) >= 1) {
      let b = null,
        m = 0.95;
      G.nearby(f.tx, f.tz, 1, (o, d) => {
        if (o.e.team !== f.e.team && d < m && o.hp > 0) {
          m = d;
          b = o;
        }
      });
      if (b) strike(f.s, f.e, b, b.e, 0.85, true);
      else art.pin(f);
    }
  arrows = arrows.filter((f) => f.t < 1);
  squads = squads.filter((e) => e.troops.length);
  if (soundNoise & 1 && Math.random() < 0.5)
    J.A.hit(0.07, 3200 + Math.random() * 2600, 0.1, { type: 'bandpass', to: 1800 });
  if (soundNoise & 2 && Math.random() < 0.5) J.A.hit(0.12, 1200, 0.06, { type: 'highpass', to: 3000 });
}
/* Prefer favorable matchups and flanking routes. Advance on the gate when unopposed. */
function rival(e, dt) {
  if ((e.thinking -= dt) > 0) return;
  e.thinking = 0.8 + Math.random() * 0.5;
  if (e.flankRoute && e.z < 4 && !e.fighting) return command(e, { x: Math.sign(e.x) * (WIDTH - 4), z: 6 });
  e.flankRoute = 0;
  const o = closestPoint(e, 1e9, (q) => (e.T.beats[q.kindId] ? 0.55 : 1) * (q.T.beats[e.kindId] ? 1.3 : 1)),
    d = o ? Math.hypot(o.x - e.x, o.z - e.z) : 99;
  if (e.T.projectile) {
    const c = closestPoint(e, 5.5);
    if (c && !c.T.projectile) return command(e, { x: e.x + (e.x - c.x), z: Math.max(-LENGTH, e.z - 6) });
  }
  command(e, o && d < 17 ? { obj: o } : { x: GATE.x + (e.x > 0 ? 1.5 : -1.5), z: GATE.z - 2 });
}
const choose = (e) => {
  selected = e?.alive ? e : null;
  if (selected) J0.A.tone(440, 0.08, 0.1, { type: 'square' });
};
/* Tap to select allies, attack enemies or move to ground. */
function tap(x, z) {
  let b = null,
    m = 2.6;
  for (const e of squads)
    if (e.alive) {
      const d = Math.min(
        Math.hypot(e.x - x, e.z - z) - 0.8,
        ...e.troops.map((s) => Math.hypot(s.x - x, s.z - z)),
      );
      if (d < m) {
        m = d;
        b = e;
      }
    }
  if (b && !b.team) return choose(b);
  if (!selected) return;
  command(
    selected,
    b ? { obj: b } : { x: clamp(x, -WIDTH + 2, WIDTH - 2), z: clamp(z, -LENGTH, GATE.z - 2) },
  );
  J0.A.tone(330, 0.1, 0.12, { type: 'square', to: 440 });
  if (b) E.mark(MARK.ring, b.x, height(b.x, b.z) + 0.1, b.z, { r0: 3, r1: 1.6, life: 0.5 });
  else E.mark(MARK.ring, x, height(x, z) + 0.1, z, { r0: 1.6, r1: 0.5, life: 0.5 });
}

createGame({
  title: 'Broken Pass',
  tagline: 'Six squads against ten. Hold the gate.',
  placement: 'center',
  help: [
    ['Click', 'pick a squad, then a destination or enemy'],
    ['1–6', 'select a squad'],
    ['Space', 'slow time to plan'],
    ['WASD', 'pan the camera'],
  ],
  touchHelp: [
    ['Tap', 'pick a squad, then a destination or enemy'],
    ['Drag', 'pan the camera'],
    ['Slow', 'slow time to plan'],
  ],
  touch: { buttons: [['a', 'Slow']] },
  step: 1 / 60,
  theme: {
    font: '"Jersey 10",ui-monospace,monospace',
    title: '"Jacquard 12","Jersey 10",serif',
    ink: '#fdf6ea',
    background: '#1d2238',
    accent: '#f0c04a',
    onAccent: '#1d2238',
    rival: '#8fc4ea',
  },
  engine: {
    yaw: 0.22,
    pitch: 0.98,
    viewHeight: 33,
    minWidth: 27,
    pixelsPerUnit: 12.5,
    shadowArea: 44,
    maxMarks: 1500,
    maxBits: 1300,
    maxSpots: 4,
  },

  init(J) {
    J0 = J;
    if (!E) {
      E = J.E;
      art = createArt(E);
      document.getElementById('hud').addEventListener('pointerdown', (e) => {
        const b = e.target.closest('[data-e]');
        if (b) choose(squads.find((q) => q.id === +b.dataset.e));
      });
      addEventListener('keydown', (e) => {
        const n = +e.key;
        if (n >= 1 && n <= 6 && J.state === 'playing') choose(squads.find((q) => q.id === n));
      });
    }
    squads = ALLIES.map(([t, x, z], i) => Object.assign(new Squad(t, 0, x, z), { id: i + 1 }));
    arrows = [];
    selected = null;
    capture = 0;
    waveIndex = 0;
    casualties = [0, 0];
    slowMode = 1;
    breath = 0;
    dragForce = null;
    E.focus.set(0, 0, 3);
  },

  update(dtr, J) {
    const { I } = J;
    slowMode = damp(slowMode, I.hold('a') ? 0.15 : 1, 10, dtr);
    const dt = dtr * slowMode,
      p = I.pointer;
    J.timer = J.time < dtr * 1.5 ? 0 : (J.timer || 0) + dt;
    if (p.press) dragForce = { x: p.x, y: p.y, f: E.focus.clone(), m: 0 };
    if (dragForce) {
      dragForce.m = Math.max(dragForce.m, Math.hypot(p.x - dragForce.x, p.y - dragForce.y));
      if (dragForce.m > 14) {
        const a = E.toGround(dragForce.x, dragForce.y),
          b = E.toGround(p.x, p.y);
        spotlight.add(a.sub(b));
        dragForce.x = p.x;
        dragForce.y = p.y;
      }
      if (!p.on) {
        if (dragForce.m <= 14) {
          let y = 0;
          for (let i = 0; i < 4; i++) {
            tip.copy(E.toGround(p.x, p.y, y));
            y = height(tip.x, tip.z);
          }
          tap(tip.x, tip.z);
        }
        dragForce = null;
      }
    }
    if (
      waveIndex < WAVES.length &&
      (J.timer >= WAVES[waveIndex][0] ||
        (breath = waveIndex && !squads.some((e) => e.team && e.alive) ? breath + dt : 0) > 7)
    ) {
      breath = 0;
      for (const [t, x, r] of WAVES[waveIndex][1]) squads.push(new Squad(t, 1, x, -LENGTH - 2, r));
      waveIndex++;
      J.A.tone(146, 0.9, 0.22, { type: 'sawtooth', to: 220, wet: 0.6 });
    }
    for (const e of squads) {
      if (e.team && e.alive) rival(e, dt);
      e.move(dt);
    }
    soldiers(dt, J);
    const invades = squads.some((e) => e.team && e.alive && Math.hypot(e.x - GATE.x, e.z - GATE.z) < 5.5),
      guarding = squads.some((e) => !e.team && e.alive && Math.hypot(e.x - GATE.x, e.z - GATE.z) < 6.5);
    capture = clamp(capture + (invades && !guarding ? dt / 7 : -dt / 14));
    if (capture >= 1) J.lose('Gate lost', 'Keep one squad within reach of the gate.');
    else if (!squads.some((e) => !e.team && (e.alive || e.troops.length > 3)))
      J.lose('Retreat', 'Flank enemies to break their morale faster.');
    else if (waveIndex === WAVES.length && !squads.some((e) => e.team && e.alive))
      J.win(
        'Pass secured',
        `Survivors · ${squads.filter((e) => !e.team).reduce((s, e) => s + e.troops.length, 0)} of ${N * 6}.`,
      );
  },

  draw(dt, t, J) {
    const { I, A } = J,
      menu = J.state === 'menu';
    E.applyMood(PAL);
    if (!menu && J.state === 'playing') {
      const d = E.moveDir(I.x, I.y);
      spotlight.addScaledVector(d, 18 * dt);
    }
    if (menu) spotlight.set(Math.sin(t * 0.1) * 6, 0, 1);
    spotlight.x = clamp(spotlight.x, -14, 14);
    spotlight.z = clamp(spotlight.z, -12, 10);
    E.focus.copy(spotlight);
    art.draw(dt, t, { squads, arrows, selected });
    const live = J.state === 'playing',
      mess = squads.some((e) => e.fighting > 0);
    A.loop('breeze', 'bandpass', 420, live ? 0.04 : 0);
    A.music(live ? 'march' : null, mess ? 1 : 0.5);
    if (!menu) {
      const v = squads.filter((e) => e.team && e.alive).length,
        q = WAVES.slice(waveIndex).reduce((s, o) => s + o[1].length, 0);
      J.setHUD(
        `<div id="statusPanel">Enemies · <b>${v}</b>${q ? ` · Incoming <b>${q}</b>` : ''}</div>${capture > 0.01 ? `<div>Enemies at the gate</div><div id="gate"><i style="width:${Math.round(capture * 100)}%"></i></div>` : ''}${slowMode < 0.6 ? '<div id="slowMode">Slow motion</div>' : ''}<div id="deck">${ALLIES.map(
          ([t], i) => {
            const e = squads.find((o) => o.id === i + 1 && o.alive);
            return `<button data-e="${i + 1}" class="${!e ? 'no' : e === selected ? 'sel' : ''}"><b>${e ? e.troops.length : 0}</b>${TYPE[t].n}<u><i style="width:${e ? Math.round(Math.max(0, e.morale) / 5) * 5 : 0}%"></i></u></button>`;
          },
        ).join('')}</div>`,
      );
    }
  },

  tests: {
    data: () => ({
      friendly: squads.filter((e) => !e.team && e.alive).length,
      rivals: squads.filter((e) => e.team && e.alive).length,
      soldiers: squads.reduce((s, e) => s + e.troops.length, 0),
    }),
    screen: (i) => {
      const e = squads.find((e) => e.id === i);
      return E.toScreen(V3(e.x, height(e.x, e.z), e.z));
    },
    order: (i) => {
      const e = squads.find((e) => e.id === i),
        o = e?.order;
      return [!!e && e === selected, o ? (o.obj ? 'attacks' : [Math.round(o.x), Math.round(o.z)]) : null];
    },
    squads: () =>
      squads.map((e) =>
        [e.team, e.kindId, Math.round(e.x), Math.round(e.z), e.troops.length, Math.round(e.morale)].join(' '),
      ),
    badBot: () => {
      for (const e of squads) if (!e.team) command(e, { x: e.id < 4 ? -23 : 23, z: -20 });
      return {};
    },
    /* Hold spears in front, protect archers and flank engaged enemies with swords. */
    bot(J) {
      if (J.time - (J.uo || -9) > 1 || J.time < (J.uo || 0)) {
        J.uo = J.time;
        for (const e of squads)
          if (!e.team && e.alive) {
            const c = closestPoint(
              e,
              1e9,
              (q) => (e.T.beats[q.kindId] ? 0.6 : 1) * (q.fighting > 0 ? 0.8 : 1),
            );
            if (!c || (c.z < -7 && !(c.T.projectile && e.kindId === 'sword'))) {
              const [, x, z] = ALLIES[e.id - 1];
              if (Math.hypot(e.x - x, e.z - z) > 3 && !e.fighting) command(e, { x, z });
              continue;
            }
            if (e.kindId === 'bow') {
              const m = closestPoint(e, 5);
              if (m && !m.T.projectile) command(e, { x: e.x + (e.x > 0 ? 3 : -3), z: Math.min(16, e.z + 4) });
              else if (Math.hypot(c.x - e.x, c.z - e.z) > 13) command(e, { obj: c });
              else e.order = null;
              continue;
            }
            command(e, { obj: c });
          }
      }
      return {};
    },
  },
});
