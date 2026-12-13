// audio.js — every sound is synthesized with WebAudio: bow twang, spear
// thunk, miss whoosh, tide wash, the bell itself. No audio assets, and
// nothing plays until the first click or keypress (browser policy).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, filterFreq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

// One entry point: playSound('hit') etc. Unknown names stay silent.
export function playSound(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'select': tone(660, 0.07, 'triangle', 0.06); break;
    case 'step': noise(0.06, 0.05, 700); break;
    case 'move': noise(0.14, 0.06, 900); tone(330, 0.1, 'triangle', 0.04, 440); break;
    case 'bow': tone(900, 0.16, 'sawtooth', 0.05, 300); noise(0.1, 0.05, 2400); break;
    case 'swing': noise(0.12, 0.09, 1600); break;
    case 'hit': tone(160, 0.14, 'square', 0.1, 70); noise(0.1, 0.1, 500); break;
    case 'crit': tone(220, 0.2, 'square', 0.12, 60); tone(880, 0.18, 'triangle', 0.08, 1320); break;
    case 'miss': noise(0.2, 0.07, 2600); break;
    case 'counter': tone(440, 0.1, 'square', 0.07, 330); break;
    case 'mark': tone(1180, 0.12, 'sine', 0.08); tone(1560, 0.16, 'sine', 0.07, null, 0.07); break;
    case 'heal': tone(523, 0.16, 'sine', 0.08); tone(659, 0.16, 'sine', 0.08, null, 0.09);
      tone(784, 0.22, 'sine', 0.08, null, 0.18); break;
    case 'push': noise(0.3, 0.12, 600); tone(200, 0.28, 'sine', 0.09, 90); break;
    case 'chant': tone(196, 0.4, 'sawtooth', 0.05); tone(294, 0.4, 'sawtooth', 0.04, null, 0.12); break;
    case 'bell': tone(392, 1.1, 'sine', 0.16); tone(587, 0.9, 'sine', 0.08);
      tone(784, 0.7, 'sine', 0.05); break;
    case 'bellHit': tone(330, 0.7, 'sine', 0.14, 300); noise(0.2, 0.12, 900); break;
    case 'death': tone(300, 0.35, 'triangle', 0.1, 80); break;
    case 'turn': tone(494, 0.09, 'triangle', 0.06); break;
    case 'victory': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.14));
      tone(392, 1.2, 'sine', 0.1, null, 0.55); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.18)); break;
    case 'denied': tone(180, 0.12, 'square', 0.06, 140); break;
  }
}
