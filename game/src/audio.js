// ORBIT BREAKER — tiny WebAudio bleeps, generated in code, no sound files.
// The context is created on the first user gesture; silent until then.
let ctx = null;

function audio() {
  if (ctx === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function beep(freq, dur, type, gain, slideTo) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function sfxFire() {
  beep(880, 0.07, 'square', 0.05, 440);
}

export function sfxBreak(multiplier) {
  beep(multiplier >= 3 ? 660 : 520, 0.12, 'triangle', 0.09, 180);
}

export function sfxImpact() {
  beep(160, 0.3, 'sawtooth', 0.12, 55);
}

export function sfxWave() {
  beep(523, 0.1, 'sine', 0.07);
  setTimeout(() => beep(784, 0.14, 'sine', 0.07), 110);
}
