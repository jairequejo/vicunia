/**
 * Motor acústico de switch mecánico clicky (estilo Cherry MX Blue en carcasa PLA 3D)
 * sintetizado en tiempo real con Web Audio API, sin archivos externos.
 */
class ClickSound {
  constructor() {
    this.enabled = true;
    this.context = null;
    this.master = null;
    this.noisePool = [];
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) this.ensure();
  }

  _buildNoisePool(ctx) {
    const length = Math.max(1, Math.ceil(ctx.sampleRate * 0.032));
    this.noisePool = Array.from({ length: 4 }, () => {
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    });
  }

  ensure() {
    if (!this.context) {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctx) return null;
      this.context = new Ctx();
      if (typeof this.context.createDynamicsCompressor === "function") {
        const comp = this.context.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, this.context.currentTime);
        comp.knee.setValueAtTime(12, this.context.currentTime);
        comp.ratio.setValueAtTime(4, this.context.currentTime);
        comp.attack.setValueAtTime(0.001, this.context.currentTime);
        comp.release.setValueAtTime(0.06, this.context.currentTime);
        comp.connect(this.context.destination);
        this.master = comp;
      } else {
        this.master = this.context.destination;
      }
      this._buildNoisePool(this.context);
    }
    return this.context;
  }

  _spawnFilteredBurst(ctx, buffer, startTime, duration, filterType, freq, Q, gainPeak) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(Q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, gainPeak), startTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filter).connect(gain).connect(this.master || ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.004);
  }

  _trigger(ctx, volume) {
    if (!this.noisePool.length) this._buildNoisePool(ctx);
    const pick = () => this.noisePool[Math.floor(Math.random() * this.noisePool.length)];
    const jitter = 0.94 + Math.random() * 0.12;
    const t0 = ctx.currentTime;

    // 1. Snap agudo del click-jacket (~6–8 ms)
    this._spawnFilteredBurst(ctx, pick(), t0, 0.008, "bandpass", 4100 * jitter, 2.4, 0.52 * volume);
    this._spawnFilteredBurst(ctx, pick(), t0, 0.0035, "highpass", 6500 * jitter, 0.8, 0.24 * volume);

    // 2. Bottom-out "thock" del vástago contra carcasa PLA (~24 ms)
    const t1 = t0 + 0.011;
    this._spawnFilteredBurst(ctx, pick(), t1, 0.026, "bandpass", 580 * jitter, 3.0, 0.48 * volume);
    this._spawnFilteredBurst(ctx, pick(), t1, 0.016, "bandpass", 1850 * jitter, 1.9, 0.36 * volume);

    const thud = ctx.createOscillator();
    thud.type = "sine";
    thud.frequency.setValueAtTime(145 * jitter, t1);
    thud.frequency.exponentialRampToValueAtTime(65, t1 + 0.015);
    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.14 * volume, t1);
    thudGain.gain.exponentialRampToValueAtTime(0.0008, t1 + 0.018);
    thud.connect(thudGain).connect(this.master || ctx.destination);
    thud.start(t1);
    thud.stop(t1 + 0.022);

    // 3. Retorno upstroke "tack" al soltar la tecla (~14 ms)
    const t2 = t0 + 0.062 + Math.random() * 0.008;
    const upVol = 0.36 * volume;
    this._spawnFilteredBurst(ctx, pick(), t2, 0.014, "bandpass", 2850 * jitter, 2.1, 0.42 * upVol);
    this._spawnFilteredBurst(ctx, pick(), t2, 0.014, "bandpass", 920 * jitter, 2.5, 0.32 * upVol);
  }

  play(volume = 1) {
    if (!this.enabled) return;
    const v = Math.max(0.05, Math.min(1.5, Number(volume) || 1));
    const ctx = this.ensure();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume()
        .then(() => {
          if (this.enabled) this._trigger(ctx, v);
        })
        .catch(() => {});
      return;
    }

    this._trigger(ctx, v);
  }
}

export const sound = new ClickSound();
