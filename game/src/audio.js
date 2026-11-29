// Audio: every sound is synthesized with WebAudio — no audio files, no network.
// A punch is a filtered noise burst under a low thump; a block is a metallic
// tick; the bell is two struck sines; the KO is a low boom. Created on the
// first user gesture, so it never blocks page load.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  blip(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  }

  noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  punch() { this.noise(0.09, 0.5, 900); this.blip(160, 0.1, 'sine', 0.5, 60); }
  kick() { this.noise(0.12, 0.6, 600); this.blip(120, 0.14, 'sine', 0.55, 45); }
  uppercut() { this.noise(0.16, 0.7, 1400); this.blip(220, 0.18, 'sawtooth', 0.25, 70); }
  block() { this.blip(1400, 0.05, 'square', 0.12, 900); this.noise(0.04, 0.2, 4000); }
  whiff() { this.noise(0.08, 0.12, 2500); }
  bell() { this.blip(880, 0.5, 'sine', 0.3); this.blip(1320, 0.4, 'sine', 0.15); }
  ko() { this.blip(70, 0.7, 'sine', 0.8, 30); this.noise(0.5, 0.5, 300); }
}
