// audio.js — one job: every sound the game makes, synthesized live
// with WebAudio. No audio files, no network, all original.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.musicTimer = null;
    this.muted = false;
    this.musicStep = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
    else this.startMusic();
  }

  tone(freq, dur, type = "triangle", vol = 0.12, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.08, freq = 1200, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case "plant": this.tone(320, 0.16, "triangle", 0.12, 180); break;
      case "water":
        this.noise(0.28, 0.07, 900);
        this.tone(520, 0.12, "sine", 0.05, 380, 0.05);
        break;
      case "harvest":
        this.tone(660, 0.12, "triangle", 0.12);
        this.tone(880, 0.18, "triangle", 0.12, null, 0.09);
        break;
      case "clear": this.noise(0.15, 0.06, 500); break;
      case "compost": this.tone(240, 0.2, "sine", 0.1, 420); break;
      case "shoo": this.tone(700, 0.1, "square", 0.05, 900); break;
      case "refill": this.noise(0.35, 0.06, 700); break;
      case "coin":
        this.tone(990, 0.1, "triangle", 0.1);
        this.tone(1320, 0.16, "triangle", 0.1, null, 0.08);
        break;
      case "error": this.tone(140, 0.18, "square", 0.06, 110); break;
      case "day":
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.09, null, i * 0.11));
        break;
      case "festival":
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.25, "triangle", 0.1, null, i * 0.13));
        break;
      default: break;
    }
  }

  // A slow pentatonic loop, one soft note every 0.45 s.
  startMusic() {
    if (this.muted || this.musicTimer || !this.ensure()) return;
    const scale = [262, 294, 330, 392, 440, 523, 587];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 3, 2, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const note = scale[pattern[this.musicStep % pattern.length]];
      this.tone(note, 0.5, "sine", 0.035);
      if (this.musicStep % 4 === 0) this.tone(note / 2, 0.6, "sine", 0.025);
      this.musicStep += 1;
    }, 450);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
