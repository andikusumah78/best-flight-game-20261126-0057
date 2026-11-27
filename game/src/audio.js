// Sky Courier — synthesised sound, no audio files.
// One clear job: every sound the game makes, built live with WebAudio:
// engine hum, wind, ring chimes, landing thud and crash.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
    } catch {
      return false;
    }
    return true;
  }

  function startEngine() {
    if (started || !ensure()) return;
    started = true;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 70;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    // Wind: looped filtered noise whose gain follows airspeed.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 500;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
  }

  function blip(freq, dur, type, vol, when = 0) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
      startEngine();
    },
    setEngine(throttle, speed, flying) {
      if (!ctx || !engineOsc) return;
      const target = muted ? 0 : flying ? 0.05 + throttle * 0.05 : 0.02;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      engineOsc.frequency.setTargetAtTime(58 + throttle * 62 + speed * 0.08, ctx.currentTime, 0.1);
      if (windGain) windGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.09, speed * 0.0004), ctx.currentTime, 0.15);
    },
    ring() {
      blip(880, 0.5, 'sine', 0.22);
      blip(1318, 0.6, 'sine', 0.18, 0.07);
    },
    land() {
      blip(140, 0.25, 'triangle', 0.3);
      blip(660, 0.4, 'sine', 0.15, 0.08);
    },
    crash() {
      if (!ensure() || muted) return;
      const t = ctx.currentTime;
      const len = ctx.sampleRate * 0.6;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.value = 0.4;
      src.connect(gain).connect(ctx.destination);
      src.start(t);
      blip(90, 0.5, 'sawtooth', 0.2);
    },
    click() {
      blip(1200, 0.06, 'square', 0.08);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
