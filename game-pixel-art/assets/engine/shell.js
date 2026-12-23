/* Shared menus, state, pause, restart, input, gamepads and test hooks. Set colors, type and placement in theme. */
import { createEngine, compatible } from './renderer.js';
import { createAudio } from './audio.js';
const el = (tag, cls, html, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  parent?.append(e);
  return e;
};
const CSS = `
:root{--ink:#fff;--background:#15161c;--accent:#ffcf4a;--onAccent:#15161c;--font:"Jersey 15",ui-monospace,monospace;--title:var(--font)}
*{box-sizing:border-box}html,body{height:100%;margin:0;overflow:hidden;background:var(--background);color:var(--ink);font:24px/1.15 var(--font);user-select:none;-webkit-user-select:none}
#c{display:block;position:fixed;left:0;top:0;image-rendering:pixelated;touch-action:none;outline:0}[hidden]{display:none!important}
button{font:inherit;cursor:pointer;touch-action:manipulation;border:0}button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.outlined{text-shadow:0 2px 0 var(--background),2px 0 0 var(--background),-2px 0 0 var(--background),0 -2px 0 var(--background)}
#hud{position:fixed;inset:0;pointer-events:none;padding:14px 16px}#hud button{pointer-events:auto}
.screen{position:fixed;inset:0;display:flex;flex-direction:column;gap:14px;padding:24px max(6vw,20px);justify-content:center;align-items:flex-start;background:linear-gradient(90deg,color-mix(in srgb,var(--background) 88%,transparent),color-mix(in srgb,var(--background) 45%,transparent) 45%,transparent 75%)}
.screen.center{align-items:center;text-align:center;background:color-mix(in srgb,var(--background) 62%,transparent)}.screen.bottom{justify-content:flex-end;background:linear-gradient(0deg,color-mix(in srgb,var(--background) 92%,transparent) 20%,transparent 75%)}
.screen h1{margin:0;font-family:var(--title);font-weight:400;font-size:clamp(56px,10vw,140px);line-height:.82;max-width:7em;text-wrap:balance}.screen p{margin:0;max-width:27em;font-size:26px}
.keys{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:0;text-align:left}.keys dt{color:var(--accent)}.keys dd{margin:0}
.btn{background:var(--accent);color:var(--onAccent);font-size:32px;line-height:1;padding:12px 28px 14px;min-height:48px}.btn:hover{filter:brightness(1.1)}.btn.b{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 3px var(--ink)}.row{display:flex;gap:14px;flex-wrap:wrap}
.tools{position:absolute;right:14px;top:14px;display:flex;gap:8px}.tools button{width:46px;height:46px;background:color-mix(in srgb,var(--background) 70%,transparent);color:var(--ink);font-size:24px}
.touch{position:fixed;right:16px;bottom:18px;display:flex;gap:12px;align-items:flex-end}.touch button{min-width:78px;height:78px;padding:0 10px;background:color-mix(in srgb,var(--background) 62%,transparent);color:var(--ink);box-shadow:inset 0 0 0 3px var(--ink);pointer-events:auto;touch-action:none}.touch button.on{background:var(--accent);color:var(--onAccent)}
#stick{position:fixed;width:120px;height:120px;margin:-60px;border-radius:50%;box-shadow:inset 0 0 0 3px var(--ink);opacity:.6;pointer-events:none}#stick i{position:absolute;left:38px;top:38px;width:44px;height:44px;border-radius:50%;background:var(--ink)}
#debug{position:fixed;left:10px;bottom:10px;font:14px/1.3 ui-monospace,monospace;background:#000b;color:#9f9;padding:8px;white-space:pre;pointer-events:none}
@media(max-width:640px){.screen{justify-content:flex-end;padding-bottom:30px;background:linear-gradient(0deg,color-mix(in srgb,var(--background) 94%,transparent) 45%,transparent 88%)}.screen p{font-size:23px}}`;

/* Override bindings in keys. Read movement through I.x and I.y. */
const KEYS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  a: ['Space', 'KeyJ'],
  b: ['KeyE', 'KeyK'],
  c: ['ShiftLeft', 'KeyL'],
};
export function createGame({
  title,
  tagline = '',
  help = [],
  touchHelp = null,
  theme = {},
  placement = '',
  engine = {},
  keys = {},
  touch = {},
  step = 1 / 120,
  init,
  update,
  draw,
  tests = {},
}) {
  document.head.prepend(el('style', '', CSS));
  /* Insert first so page styles take precedence. */ for (const k in theme)
    document.documentElement.style.setProperty('--' + k, theme[k]);
  document.title ||= title;
  const cv = document.getElementById('c') || el('canvas', '', '', document.body);
  cv.id = 'c';
  cv.tabIndex = 0;
  const support = compatible();
  if (!support.ok) {
    const p = el('section', 'screen center', `<p>${support.reason}</p>`, document.body);
    window.__game = { error: support.reason };
    throw new Error(support.reason);
  }
  const E = createEngine({ canvas: cv, ...engine }),
    A = createAudio(),
    K = { ...KEYS, ...keys };

  /* Axes range from -1 to 1. Use I.hold('a'), I.press('a') and I.pointer. */
  const bottom = new Set(),
    pul = new Set(),
    touches = new Map(),
    I = {
      x: 0,
      y: 0,
      touch: matchMedia('(pointer:coarse)').matches,
      pointer: { x: innerWidth / 2, y: innerHeight / 2, on: false, press: false },
      hold: (a) => gamepad.has(a) || touched(a) || K[a]?.some((k) => bottom.has(k)) || !!I.robot?.[a],
      press: (a) => pul.has(a),
    },
    gamepad = new Set(),
    touched = (a) => [...touches.values()].some((d) => d.a === a);
  let lastRobot = {};
  const stick = el('div', '', '<i></i>', document.body);
  stick.id = 'stick';
  stick.hidden = true;
  const release = () => {
    bottom.clear();
    touches.clear();
    gamepad.clear();
    I.pointer.on = false;
    stick.hidden = true;
    document.querySelectorAll('.touch .on').forEach((b) => b.classList.remove('on'));
  };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = e.target.tagName === 'BUTTON';
    if (state === 'playing' && /^(Arrow|Space|Tab)/.test(e.code) && !onButton) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP')
      return state === 'playing' ? pause(true) : state === 'paused' ? pause(false) : 0;
    if (e.code === 'KeyM') return toggleMute();
    if (e.code === 'F2') {
      debug.hidden = !debug.hidden;
      e.preventDefault();
      return;
    }
    if (onButton && /Space|Enter/.test(e.code)) return;
    bottom.add(e.code);
    for (const a in K) if (K[a].includes(e.code)) pul.add(a);
  });
  addEventListener('keyup', (e) => bottom.delete(e.code));
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      release();
      pause(true);
    }
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    A.start();
    if (e.pointerType === 'touch') {
      enableTouch();
      if (touch.stick && e.clientX < innerWidth / 2 && ![...touches.values()].some((d) => d.p)) {
        touches.set(e.pointerId, { p: 1, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
        stick.hidden = false;
        stick.style.left = e.clientX + 'px';
        stick.style.top = e.clientY + 'px';
        stick.firstChild.style.transform = '';
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {}
        return;
      }
    }
    Object.assign(I.pointer, {
      x: e.clientX,
      y: e.clientY,
      on: true,
      press: true,
      id: e.pointerId,
      btn: e.button,
    });
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
  });
  cv.addEventListener('pointermove', (e) => {
    const d = touches.get(e.pointerId);
    if (d?.p) {
      const x = e.clientX - d.x,
        y = e.clientY - d.y,
        l = Math.max(48, Math.hypot(x, y));
      d.dx = x / l;
      d.dy = y / l;
      stick.firstChild.style.transform = `translate(${d.dx * 48}px,${d.dy * 48}px)`;
    } else if (e.pointerType !== 'touch' || e.pointerId === I.pointer.id) {
      I.pointer.x = e.clientX;
      I.pointer.y = e.clientY;
    }
  });
  const end = (e) => {
    const d = touches.get(e.pointerId);
    if (d?.p) stick.hidden = true;
    if (d) touches.delete(e.pointerId);
    else if (e.pointerId === I.pointer.id) I.pointer.on = false;
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, end);
  function readInput() {
    let x = 0,
      y = 0;
    const e = (k) => K[k].some((c) => bottom.has(c));
    if (e('left')) x--;
    if (e('right')) x++;
    if (e('up')) y++;
    if (e('down')) y--;
    for (const d of touches.values())
      if (d.p) {
        x += d.dx;
        y -= d.dy;
      }
    const g = navigator.getGamepads?.().find?.((q) => q);
    const previous = new Set(gamepad);
    gamepad.clear();
    if (g) {
      if (Math.hypot(g.axes[0], g.axes[1]) > 0.2) {
        x += g.axes[0];
        y -= g.axes[1];
      }
      if (g.buttons[14]?.pressed) x--;
      if (g.buttons[15]?.pressed) x++;
      if (g.buttons[12]?.pressed) y++;
      if (g.buttons[13]?.pressed) y--;
      [
        ['a', 0],
        ['b', 2],
        ['c', 1],
      ].forEach(([a, i]) => {
        if (g.buttons[i]?.pressed) {
          gamepad.add(a);
          if (!previous.has(a)) pul.add(a);
        }
      });
      if (g.buttons[9]?.pressed) {
        if (!readInput.st)
          state === 'playing' ? pause(true) : state === 'paused' ? pause(false) : startGame();
        readInput.st = 1;
      } else readInput.st = 0;
    }
    if (I.robot) {
      x += I.robot.x || 0;
      y += I.robot.y || 0;
      for (const a of ['a', 'b', 'c']) {
        if (I.robot[a] && !lastRobot[a]) pul.add(a);
      }
      lastRobot = { ...I.robot };
    }
    const l = Math.max(1, Math.hypot(x, y));
    I.x = x / l;
    I.y = y / l;
  }

  /* Screens */
  let state = 'menu',
    t = 0,
    ac = 0;
  const hud = el('div', 'outlined', '', document.body);
  hud.id = 'hud';
  const data = el('div', '', '', hud),
    tools = el('div', 'tools', '', hud),
    bS = el('button', '', '♪', tools),
    bP = el('button', '', 'II', tools);
  bS.ariaLabel = 'Sound';
  bP.ariaLabel = 'Pause';
  const itemsList = (l) =>
      `<dl class="keys">${l.map(([k, d]) => `<dt>${k}</dt><dd>${d}</dd>`).join('')}</dl>`,
    menu = el(
      'section',
      'screen outlined ' + placement,
      `<h1>${title}</h1><p>${tagline}</p><div class="ay"></div>`,
      document.body,
    ),
    bI = el('button', 'btn', 'Play', menu);
  bI.id = 'play';
  const overlay = el('section', 'screen outlined ' + placement, '<h1></h1><p></p>', document.body),
    actionsRow = el('div', 'row', '', overlay),
    bC = el('button', 'btn', 'Resume', actionsRow),
    bR = el('button', 'btn b', 'Restart', actionsRow);
  overlay.hidden = true;
  bC.id = 'resume';
  bR.id = 'restart';
  const buttons = el('div', 'touch outlined', '', document.body);
  buttons.hidden = true;
  for (const [a, n] of touch.buttons || []) {
    const b = el('button', '', n, buttons);
    b.onpointerdown = (e) => {
      e.preventDefault();
      A.start();
      touches.set(e.pointerId, { a });
      pul.add(a);
      b.classList.add('on');
      b.setPointerCapture(e.pointerId);
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          touches.delete(e.pointerId);
          b.classList.remove('on');
        };
  }
  function enableTouch() {
    if (!I.touch) {
      I.touch = true;
      showUI();
    }
  }
  const showUI = () => {
    const j = state === 'playing';
    E.idle(!j);
    menu.hidden = state !== 'menu';
    overlay.hidden = !['paused', 'won', 'lost'].includes(state);
    hud.hidden = state === 'menu';
    tools.hidden = !j;
    buttons.hidden = !(j && I.touch);
    menu.querySelector('.ay').innerHTML = itemsList((I.touch && touchHelp) || help);
  };
  showUI();
  const finishGame = (e, h, p) => {
    if (state !== 'playing') return;
    state = e;
    release();
    overlay.querySelector('h1').textContent = h;
    overlay.querySelector('p').textContent = p;
    bC.hidden = true;
    bR.className = 'btn';
    bR.textContent = 'Play again';
    showUI();
    setTimeout(() => bR.focus({ preventScroll: true }), 400);
  };
  function startGame() {
    A.start();
    release();
    pul.clear();
    E.clearFx();
    J.time = 0;
    ac = 0;
    state = 'playing';
    init(J);
    showUI();
    cv.focus({ preventScroll: true });
  }
  function pause(v) {
    if (v && state === 'playing') {
      state = 'paused';
      release();
      A.pause(true);
      overlay.querySelector('h1').textContent = 'Pause';
      overlay.querySelector('p').textContent = '';
      bC.hidden = false;
      bR.className = 'btn b';
      bR.textContent = 'Restart';
      showUI();
      bC.focus({ preventScroll: true });
    } else if (!v && state === 'paused') {
      state = 'playing';
      A.pause(false);
      showUI();
      cv.focus({ preventScroll: true });
    }
  }
  const toggleMute = () => {
    bS.style.opacity = A.mute() ? 0.4 : 1;
  };
  bI.onclick = startGame;
  bC.onclick = () => pause(false);
  bR.onclick = () => {
    A.pause(false);
    startGame();
  };
  bP.onclick = () => pause(true);
  bS.onclick = () => {
    toggleMute();
    bS.blur();
  };
  const debug = el('div', '', '', document.body);
  debug.id = 'debug';
  debug.hidden = !/debug/.test(location.hash);

  /* J exposes elapsed seconds, HUD updates and terminal states. */
  const J = {
    E,
    A,
    I,
    time: 0,
    get state() {
      return state;
    },
    setHUD: (h) => {
      if (data._h !== h) data.innerHTML = data._h = h;
    },
    win: (h = 'You won', p = '') => finishGame('won', h, p),
    lose: (h = 'You lost', p = '') => finishGame('lost', h, p),
    pause,
    restart: startGame,
  };
  init(J);
  let fps = 60,
    nd = 0;
  /* Fixed simulation step with one draw per frame. */
  E.run((dt, tt) => {
    t = tt;
    readInput();
    if (state === 'playing') {
      ac = Math.min(ac + dt, 0.25);
      while (ac >= step - 1e-9 && state === 'playing') {
        ac -= step;
        J.time += step;
        update(step, J);
        pul.clear();
        I.pointer.press = false;
      }
    } else {
      pul.clear();
      I.pointer.press = false;
    }
    draw(dt, tt, J);
    if (!debug.hidden && ((fps += (1 / dt - fps) * 0.05), ++nd % 20 === 0))
      debug.textContent = JSON.stringify(
        { state, fps: Math.round(fps), ...E.stats(), ...tests.data?.() },
        null,
        1,
      ).replace(/[{}",]/g, '');
  });
  /* scripts/test.py uses tests.player(), tests.bot(J) and tests.badBot(J). Bots supply virtual input through I.robot. */
  window.__game = {
    E,
    J,
    I,
    state: () => state,
    tick: (dt, n = 1, d = true) => E.tick(dt, n, d),
    init: startGame,
    pause,
    restart: startGame,
    tests,
  };
  return J;
}
