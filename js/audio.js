// Tiny procedural sound engine (WebAudio, no audio files needed).
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noise = null;
    this.lastGem = 0;
    this.gemStep = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.34;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;
    } catch (e) {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.02);
    }
  }

  _tone({ freq = 440, endFreq = null, type = 'sine', dur = 0.15, vol = 0.25, delay = 0, attack = 0.008 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  _noise({ dur = 0.25, vol = 0.2, type = 'lowpass', f0 = 800, f1 = null, q = 1, delay = 0, attack = 0.01 }) {
    if (!this.ctx || this.muted || !this.noise) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(f0, t0);
    if (f1 != null) filt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  play(name, opt = {}) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'click':
        this._tone({ freq: 620, endFreq: 880, type: 'triangle', dur: 0.08, vol: 0.16 });
        break;
      case 'jump':
        this._tone({ freq: 260, endFreq: 610, type: 'sine', dur: 0.19, vol: 0.24 });
        this._tone({ freq: 520, endFreq: 880, type: 'triangle', dur: 0.12, vol: 0.08 });
        break;
      case 'land':
        this._tone({ freq: 150, endFreq: 75, type: 'sine', dur: 0.12, vol: 0.22 });
        this._noise({ dur: 0.1, vol: 0.09, type: 'lowpass', f0: 600, f1: 180 });
        break;
      case 'glide':
        this._noise({ dur: 0.38, vol: 0.1, type: 'bandpass', f0: 550, f1: 1300, q: 1.2 });
        this._tone({ freq: 660, endFreq: 990, type: 'sine', dur: 0.22, vol: 0.06 });
        break;
      case 'gem': {
        const now = performance.now();
        if (now - this.lastGem > 2200) this.gemStep = 0;
        this.lastGem = now;
        const step = Math.min(this.gemStep++, 9);
        const base = 784 * Math.pow(2, step / 12);
        this._tone({ freq: base, type: 'triangle', dur: 0.16, vol: 0.18 });
        this._tone({ freq: base * 1.5, type: 'sine', dur: 0.2, vol: 0.14, delay: 0.045 });
        this._tone({ freq: base * 2, type: 'sine', dur: 0.22, vol: 0.07, delay: 0.08 });
        break;
      }
      case 'fire':
        this._noise({ dur: 0.55, vol: 0.22, type: 'bandpass', f0: 1300, f1: 380, q: 0.7 });
        this._noise({ dur: 0.3, vol: 0.14, type: 'lowpass', f0: 420, f1: 160 });
        this._tone({ freq: 160, endFreq: 90, type: 'sawtooth', dur: 0.3, vol: 0.07 });
        break;
      case 'fireHit':
        this._noise({ dur: 0.16, vol: 0.1, type: 'bandpass', f0: 1800, f1: 500, q: 1.4 });
        break;
      case 'charge':
        this._noise({ dur: 0.34, vol: 0.24, type: 'bandpass', f0: 450, f1: 2600, q: 1.1 });
        this._tone({ freq: 170, endFreq: 760, type: 'sawtooth', dur: 0.28, vol: 0.12 });
        this._tone({ freq: 340, endFreq: 1220, type: 'triangle', dur: 0.22, vol: 0.1, delay: 0.04 });
        break;
      case 'bounce':
        this._tone({ freq: 170, endFreq: 720, type: 'sine', dur: 0.42, vol: 0.26 });
        this._tone({ freq: 340, endFreq: 1440, type: 'triangle', dur: 0.3, vol: 0.08, delay: 0.03 });
        this._noise({ dur: 0.2, vol: 0.08, type: 'bandpass', f0: 500, f1: 1800 });
        break;
      case 'heal':
        [523, 659, 784, 1047].forEach((f, i) => this._tone({ freq: f, type: 'sine', dur: 0.28, vol: 0.17, delay: i * 0.07 }));
        this._noise({ dur: 0.45, vol: 0.05, type: 'highpass', f0: 3200, attack: 0.15 });
        break;
      case 'hit':
        this._tone({ freq: 180, endFreq: 60, type: 'square', dur: 0.24, vol: 0.18 });
        this._noise({ dur: 0.22, vol: 0.22, type: 'lowpass', f0: 900, f1: 160 });
        break;
      case 'defeat':
        this._noise({ dur: 0.18, vol: 0.2, type: 'bandpass', f0: 1300, f1: 300, q: 0.8 });
        this._tone({ freq: 420, endFreq: 150, type: 'triangle', dur: 0.22, vol: 0.18 });
        this._tone({ freq: 880, endFreq: 1320, type: 'sine', dur: 0.16, vol: 0.09, delay: 0.08 });
        break;
      case 'rescue':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
          this._tone({ freq: f, type: i < 2 ? 'triangle' : 'sine', dur: 0.38, vol: 0.18, delay: i * 0.085 });
          this._tone({ freq: f * 2, type: 'sine', dur: 0.26, vol: 0.05, delay: i * 0.085 + 0.02 });
        });
        this._noise({ dur: 0.7, vol: 0.06, type: 'highpass', f0: 4200, attack: 0.2 });
        break;
      case 'cage':
        this._noise({ dur: 0.24, vol: 0.22, type: 'bandpass', f0: 900, f1: 240, q: 0.8 });
        this._tone({ freq: 240, endFreq: 70, type: 'square', dur: 0.16, vol: 0.12 });
        break;
      case 'full':
        this._tone({ freq: 700, endFreq: 920, type: 'sine', dur: 0.12, vol: 0.08 });
        break;
      case 'checkpoint':
        this._tone({ freq: 660, type: 'sine', dur: 0.22, vol: 0.1 });
        this._tone({ freq: 990, type: 'sine', dur: 0.3, vol: 0.09, delay: 0.08 });
        break;
      case 'death':
        this._tone({ freq: 520, endFreq: 130, type: 'triangle', dur: 0.7, vol: 0.2 });
        this._noise({ dur: 0.5, vol: 0.12, type: 'lowpass', f0: 700, f1: 120 });
        break;
      case 'victory': {
        const notes = [523, 659, 784, 1047, 1319, 1568, 2093, 1568, 2093, 2637];
        notes.forEach((f, i) => {
          this._tone({ freq: f, type: 'triangle', dur: 0.48, vol: 0.17, delay: i * 0.115 });
          this._tone({ freq: f / 2, type: 'sine', dur: 0.4, vol: 0.09, delay: i * 0.115 });
        });
        this._noise({ dur: 1.2, vol: 0.06, type: 'highpass', f0: 5000, attack: 0.35 });
        break;
      }
      default:
        break;
    }
  }
}
