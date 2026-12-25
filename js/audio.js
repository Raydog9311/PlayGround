// FIXWIRE — tiny WebAudio synth for tactile UI + repair sounds
let ctx = null;
let master = null;

function ac() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0, attack = 0.006 } = {}) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.03);
}

function noise(dur, { gain = 0.12, freq = 1800, q = 0.8, delay = 0, type = 'bandpass' } = {}) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const filt = c.createBiquadFilter(); filt.type = type; filt.frequency.value = freq; filt.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filt); filt.connect(g); g.connect(master);
  src.start(t); src.stop(t + dur + 0.02);
}

const arp = (notes, step = 0.075, opts = {}) => notes.forEach((f, i) => tone(f, opts.dur || 0.16, { type: opts.type || 'triangle', gain: opts.gain || 0.11, delay: i * step }));

export const FX = {
  unlock() { ac(); },
  click() { tone(520, 0.06, { type: 'triangle', gain: 0.08, slide: -120 }); },
  hover() { tone(700, 0.03, { type: 'sine', gain: 0.025 }); },
  select() { tone(440, 0.07, { type: 'triangle', gain: 0.08 }); tone(660, 0.09, { type: 'triangle', gain: 0.07, delay: 0.06 }); },
  error() { tone(170, 0.16, { type: 'sawtooth', gain: 0.07, slide: -50 }); tone(130, 0.18, { type: 'square', gain: 0.035, delay: 0.08 }); },
  pop() { tone(380, 0.06, { type: 'sine', gain: 0.12, slide: 420 }); noise(0.04, { gain: 0.04, freq: 2600 }); },
  screw() { noise(0.05, { gain: 0.08, freq: 3200, q: 2 }); tone(190, 0.05, { type: 'square', gain: 0.035, slide: -60 }); },
  screwDone() { tone(300, 0.07, { type: 'triangle', gain: 0.1, slide: 340 }); noise(0.06, { gain: 0.06, freq: 1800 }); },
  ratchet() { for (let i = 0; i < 3; i++) noise(0.025, { gain: 0.05, freq: 2800 + i * 200, q: 3, delay: i * 0.05 }); },
  install() { tone(240, 0.08, { type: 'triangle', gain: 0.11 }); tone(360, 0.09, { type: 'triangle', gain: 0.1, delay: 0.07 }); tone(540, 0.14, { type: 'triangle', gain: 0.1, delay: 0.14 }); },
  scrub() { noise(0.07, { gain: 0.028, freq: 1200 + Math.random() * 900, q: 0.6, type: 'bandpass' }); },
  cleanDone() { arp([660, 880, 1100], 0.05, { gain: 0.08, dur: 0.1 }); noise(0.2, { gain: 0.035, freq: 4200, q: 0.7 }); },
  solderStart() { noise(0.25, { gain: 0.045, freq: 5200, q: 0.5, type: 'highpass' }); },
  solderGood() { noise(0.16, { gain: 0.09, freq: 3600, q: 0.8 }); tone(880, 0.1, { type: 'sine', gain: 0.07, delay: 0.03 }); },
  overheat() { noise(0.25, { gain: 0.11, freq: 900, q: 0.7 }); tone(140, 0.2, { type: 'sawtooth', gain: 0.06, slide: -60 }); },
  padTone(i) {
    const notes = [392, 523.25, 659.25, 783.99];
    tone(notes[i % 4], 0.32, { type: 'triangle', gain: 0.11 });
    tone((notes[i % 4]) * 2, 0.2, { type: 'sine', gain: 0.025 });
  },
  scanStart() { tone(220, 0.3, { type: 'sine', gain: 0.05, slide: 220 }); noise(0.3, { gain: 0.025, freq: 1600, q: 2 }); },
  scanDone() { arp([523.25, 659.25, 783.99, 1046.5], 0.06, { gain: 0.08, dur: 0.18 }); },
  success() { arp([523.25, 659.25, 783.99, 1046.5], 0.085, { gain: 0.11, dur: 0.3 }); tone(1318.5, 0.45, { type: 'triangle', gain: 0.07, delay: 0.3 }); },
  cash() { tone(1318.5, 0.08, { type: 'square', gain: 0.045 }); tone(1568, 0.08, { type: 'square', gain: 0.045, delay: 0.07 }); arp([1046.5, 1318.5, 1568, 2093], 0.06, { gain: 0.08, dur: 0.25, delay: 0.13 }); },
  arrive() { tone(783.99, 0.28, { type: 'sine', gain: 0.085 }); tone(659.25, 0.4, { type: 'sine', gain: 0.085, delay: 0.18 }); },
  fail() { tone(440, 0.2, { type: 'triangle', gain: 0.08, slide: -150 }); tone(293.66, 0.34, { type: 'triangle', gain: 0.08, slide: -80, delay: 0.16 }); },
  levelUp() { arp([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568], 0.07, { gain: 0.1, dur: 0.3 }); },
  close() { tone(300, 0.08, { type: 'triangle', gain: 0.06, slide: -80 }); },
};

export function playSfx(name, ...args) {
  if (!window.__fixwireSound) return;
  const fn = FX[name];
  if (fn) { try { fn(...args); } catch { /* audio is best-effort */ } }
}
