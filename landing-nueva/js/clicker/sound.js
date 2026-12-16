/**
 * Sonido corto de switch mecánico generado con Web Audio API (sin archivos).
 */
class ClickSound {
  constructor() {
    this.enabled = true;
    this.context = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) this.ensure();
  }

  ensure() {
    if (!this.context) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.context = new Ctx();
    }
    if (this.context.state === "suspended") {
      this.context.resume().catch(() => {});
    }
    return this.context;
  }

  play(volume = 1) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.055;
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 2400;
    band.Q.value = 1.1;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.22 * volume;
    noise.connect(band).connect(noiseGain).connect(ctx.destination);
    noise.start(now);

    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(430, now);
    body.frequency.exponentialRampToValueAtTime(165, now + 0.06);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.18 * volume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
    body.connect(bodyGain).connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.1);

    const tick = ctx.createOscillator();
    tick.type = "square";
    tick.frequency.value = 1900;
    const tickGain = ctx.createGain();
    tickGain.gain.setValueAtTime(0.045 * volume, now);
    tickGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.02);
    tick.connect(tickGain).connect(ctx.destination);
    tick.start(now);
    tick.stop(now + 0.025);
  }
}

export const sound = new ClickSound();
