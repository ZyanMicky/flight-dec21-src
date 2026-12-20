// Procedural WebAudio: engine hum tied to throttle, ring chime, cargo thud, warning, fanfare. No files.
export class FlightAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      const osc = this.ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 72;
      const sub = this.ctx.createOscillator(); sub.type = 'triangle'; sub.frequency.value = 36;
      const gain = this.ctx.createGain(); gain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      osc.connect(filter); sub.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      osc.start(); sub.start();
      this.engine = { osc, sub, gain, filter };
    } catch { this.ctx = null; }
  }
  setEngine(throttle, speed, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    const on = flying && !this.muted;
    this.engine.gain.gain.setTargetAtTime(on ? 0.018 + throttle * 0.035 : 0, t, 0.12);
    this.engine.osc.frequency.setTargetAtTime(58 + throttle * 74 + speed * 0.12, t, 0.1);
    this.engine.sub.frequency.setTargetAtTime(29 + throttle * 37, t, 0.1);
    this.engine.filter.frequency.setTargetAtTime(320 + throttle * 620, t, 0.1);
  }
  tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  ring(combo) { this.tone(880 + combo * 60, 0.22, 'sine', 0.14); this.tone(1320 + combo * 60, 0.3, 'sine', 0.1, 0.07); }
  cargo() { this.tone(180, 0.18, 'triangle', 0.16); this.tone(660, 0.24, 'sine', 0.1, 0.1); }
  rescue() { [660, 880, 990].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.11, i * 0.09)); }
  warn() { this.tone(220, 0.16, 'square', 0.05); }
  crash() { this.tone(90, 0.5, 'sawtooth', 0.18); this.tone(55, 0.7, 'triangle', 0.16, 0.05); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.13, i * 0.13)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
