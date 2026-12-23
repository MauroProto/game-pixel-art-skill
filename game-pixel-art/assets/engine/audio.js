/* Synthesized music and sound. Select a style or supply your own pattern. */
const E16 = (s) => [...s].map((c) => (c === 'x' ? 1 : c === 'o' ? 0.5 : 0));
export const STYLES = {
  action: {
    bpm: 148,
    rootNote: 40,
    scale: [0, 3, 5, 6, 7, 10],
    kickDrum: 'x...x...x...x.o.',
    snare: '....x.......x...',
    cymbal: 'x.x.x.x.x.x.x.xo',
    bass: '0.0.0.3.0.0.5.4.',
    voice: '0..2..4...3.2...',
    waveform: 'sawtooth',
    padLevel: 0,
  },
  tension: {
    bpm: 84,
    rootNote: 36,
    scale: [0, 1, 3, 6, 7, 8],
    kickDrum: 'x..x............',
    snare: '................',
    cymbal: '........o.......',
    bass: '0...............',
    voice: '........1.......',
    waveform: 'sine',
    padLevel: 0.8,
  },
  march: {
    bpm: 112,
    rootNote: 43,
    scale: [0, 2, 3, 5, 7, 10],
    kickDrum: 'x...o...x...o...',
    snare: 'x..xx.x.x..xx.xx',
    cymbal: '................',
    bass: '0...4...0...3...',
    voice: '0...2.3.4.......',
    waveform: 'square',
    padLevel: 0.35,
  },
  machine: {
    bpm: 126,
    rootNote: 38,
    scale: [0, 2, 3, 7, 9, 10],
    kickDrum: 'x...x...x...x...',
    snare: '..o...o...o...oo',
    cymbal: 'xoooxoooxoooxooo',
    bass: '0..0..0.0..0..3.',
    voice: '4...2...4...1...',
    waveform: 'square',
    padLevel: 0,
  },
  calm: {
    bpm: 72,
    rootNote: 45,
    scale: [0, 3, 5, 7, 10, 12],
    kickDrum: '................',
    snare: '................',
    cymbal: '................',
    bass: '0.......3.......',
    voice: '..2...4.....5...',
    waveform: 'triangle',
    padLevel: 1,
  },
  toy: {
    bpm: 132,
    rootNote: 48,
    scale: [0, 2, 4, 7, 9, 12],
    kickDrum: 'x.......x.......',
    snare: '....o.......o...',
    cymbal: '..o...o...o...o.',
    bass: '0...3...4...3...',
    voice: '0.2.4.2.5.4.2...',
    waveform: 'triangle',
    padLevel: 0,
  },
};
export function createAudio({ musicLevel = 0.5, effects = 0.8 } = {}) {
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12),
    A = { c: null, on: true, loops: {} };
  let step = 0,
    nextBeat = 0,
    est = null,
    layer = 1,
    vm = musicLevel,
    ve = effects;
  A.start = () => {
    // Resume audio from a user gesture.
    if (A.c) {
      if (A.c.state === 'suspended' && !A.asleep) A.c.resume();
      return;
    }
    try {
      A.c = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    const c = A.c;
    A.out = c.createGain();
    A.out.gain.value = A.on ? 0.7 : 0;
    A.out.connect(c.createDynamicsCompressor()).connect(c.destination);
    A.mu = c.createGain();
    A.mu.gain.value = vm;
    A.mu.connect(A.out);
    A.fx = c.createGain();
    A.fx.gain.value = ve;
    A.fx.connect(A.out);
    const ir = c.createBuffer(2, c.sampleRate * 2, c.sampleRate);
    for (let q = 0; q < 2; q++) {
      const d = ir.getChannelData(q);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    A.rev = c.createConvolver();
    A.rev.buffer = ir;
    const g = c.createGain();
    g.gain.value = 0.45;
    A.rev.connect(g).connect(A.out);
    A.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const n = A.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  };
  const voice = (bus, f, t, d, v, type, to, wet) => {
    const c = A.c,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0004, t + d);
    o.connect(g);
    g.connect(bus);
    if (wet) {
      const w = c.createGain();
      w.gain.value = wet;
      g.connect(w).connect(A.rev);
    }
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const soundNoise = (bus, t, d, v, type, f, to) => {
    const c = A.c,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = A.noise;
    s.loop = true;
    s.playbackRate.value = 0.9 + Math.random() * 0.2;
    b.type = type;
    b.frequency.setValueAtTime(f, t);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    s.connect(b).connect(g).connect(bus);
    s.start(t);
    s.stop(t + d);
  };
  /* Vary repeated sounds slightly. Use to for a frequency sweep. */
  A.tone = (f, d = 0.2, v = 0.15, { type = 'triangle', at = 0, wet = 0.2, to = 0 } = {}) => {
    if (A.c) {
      const k = 1 + (Math.random() - 0.5) * 0.04;
      voice(A.fx, f * k, A.c.currentTime + at, d, v, type, to && to * k, wet);
    }
  };
  A.hit = (d = 0.3, f = 900, v = 0.3, { type = 'lowpass', to = 80, at = 0 } = {}) => {
    if (A.c) soundNoise(A.fx, A.c.currentTime + at, d, v, type, f, to);
  };
  /* Continuous noise for engines, wind, crowds or machines */
  A.loop = (name, type, freq, level) => {
    if (!A.c) return;
    let l = A.loops[name];
    if (!l) {
      const s = A.c.createBufferSource(),
        f = A.c.createBiquadFilter(),
        g = A.c.createGain();
      g.gain.value = 0;
      s.buffer = A.noise;
      s.loop = true;
      f.type = type;
      s.connect(f).connect(g).connect(A.fx);
      s.start();
      l = A.loops[name] = { g, f };
    }
    l.f.frequency.setTargetAtTime(freq, A.c.currentTime, 0.08);
    l.g.gain.setTargetAtTime(level, A.c.currentTime, 0.1);
  };
  /* Call each frame. Intensity layers bass, percussion and melody. Pass null to stop. */
  A.music = (style, intensity = 1) => {
    const c = A.c;
    if (!c || c.state !== 'running') return;
    est = typeof style === 'string' ? STYLES[style] : style;
    layer = intensity;
    if (!est) {
      nextBeat = 0;
      return;
    }
    const t = c.currentTime,
      L = 60 / est.bpm / 4;
    if (nextBeat < t - 0.3) {
      nextBeat = t + 0.05;
      step = 0;
    }
    while (nextBeat < t + 0.15) {
      const i = step % 16,
        n = (k) => est.rootNote + est.scale[k % est.scale.length],
        P = (k) => (est['_' + k] ||= E16(est[k]))[i],
        beat = Math.floor(step / 16) % 4;
      if (P('kickDrum') && layer > 0.2) voice(A.mu, 130, nextBeat, 0.16, 0.5 * P('kickDrum'), 'sine', 42);
      if (P('snare') && layer > 0.45) soundNoise(A.mu, nextBeat, 0.12, 0.18 * P('snare'), 'highpass', 1400);
      if (P('cymbal') && layer > 0.6) soundNoise(A.mu, nextBeat, 0.035, 0.07 * P('cymbal'), 'highpass', 7000);
      if (est.bass[i] !== '.')
        voice(
          A.mu,
          hz(n(+est.bass[i]) + (beat === 3 ? -2 : 0)),
          nextBeat,
          L * 2.4,
          0.16,
          est.waveform === 'sine' ? 'sine' : 'triangle',
        );
      if (est.voice[i] !== '.' && layer > 0.35 && (beat % 2 || layer > 0.75))
        voice(
          A.mu,
          hz(n(+est.voice[i]) + 24 + (beat === 3 ? -2 : 0)),
          nextBeat,
          L * 3,
          0.05,
          est.waveform,
          0,
          0.5,
        );
      if (est.padLevel && i === 0 && !(step % 32))
        for (const k of [0, 2, 4])
          voice(A.mu, hz(n(k) + 12), nextBeat, L * 34, 0.035 * est.padLevel, 'triangle', 0, 0.8);
      step++;
      nextBeat += L;
    }
  };
  A.volume = (m, e) => {
    vm = m ?? vm;
    ve = e ?? ve;
    if (A.c) {
      A.mu.gain.setTargetAtTime(vm, A.c.currentTime, 0.05);
      A.fx.gain.setTargetAtTime(ve, A.c.currentTime, 0.05);
    }
  };
  A.mute = (v) => {
    A.on = v === undefined ? !A.on : !v;
    if (A.c) A.out.gain.setTargetAtTime(A.on ? 0.7 : 0, A.c.currentTime, 0.05);
    return !A.on;
  };
  A.pause = (v) => {
    A.asleep = v;
    if (A.c) v ? A.c.suspend() : A.c.resume();
  };
  A.dispose = () => {
    A.c?.close();
    A.c = null;
    A.loops = {};
  };
  return A;
}
