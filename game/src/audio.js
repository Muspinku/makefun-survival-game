// Embervale — every sound, synthesised live with WebAudio: no audio files,
// no network, nothing to download. Chop thunks, pickup plips, wolf howls,
// the campfire's crackle and a soft night drone.
// One clear job: make a sound from a name, and stay silent until the player
// has interacted (browsers block audio before that).

let ctx = null;
let muted = false;
let drone = null;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (drone) drone.gain.value = muted ? 0 : 0.05;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export function playSound(name) {
  if (!ctx || muted) return;
  if (name === 'chop') { noiseBurst(0.09, 0.35, 900); tone(140, 0.08, 'triangle', 0.25, 70); }
  else if (name === 'pickup') { tone(660, 0.09, 'sine', 0.22, 990); }
  else if (name === 'craft') { tone(523, 0.1, 'sine', 0.2); setTimeout(() => tone(784, 0.14, 'sine', 0.2), 90); }
  else if (name === 'error') { tone(160, 0.16, 'square', 0.12, 110); }
  else if (name === 'eat') { tone(440, 0.07, 'sine', 0.18, 620); setTimeout(() => tone(520, 0.08, 'sine', 0.16, 700), 80); }
  else if (name === 'hurt') { tone(220, 0.22, 'sawtooth', 0.2, 90); noiseBurst(0.15, 0.2, 500); }
  else if (name === 'howl') { tone(392, 1.1, 'sine', 0.1, 523); setTimeout(() => tone(523, 0.9, 'sine', 0.07, 392), 500); }
  else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.2), i * 130)); }
  else if (name === 'fire') { noiseBurst(0.25, 0.08, 2400); }
}

/** A low night drone that fades in after dark and out at dawn. */
export function setNightDrone(on) {
  if (!ctx) return;
  if (on && !drone) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 55;
    g.gain.value = muted ? 0 : 0.05;
    osc.connect(g).connect(ctx.destination);
    osc.start();
    drone = { osc, gain: g };
  } else if (!on && drone) {
    drone.osc.stop();
    drone = null;
  }
}
