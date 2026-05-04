// src/utils/sound.js
let _ctx = null;

function getCtx() {
  if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (_ctx.state === 'suspended') _ctx.resume();
  return _ctx;
}

let _muted = false;
export const setMuted = (muted) => { _muted = muted; };
export const getMuted = () => _muted;

function tone(freq, type = 'sine', dur = 0.08, vol = 0.13) {
  if (_muted) return;
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.82, ctx.currentTime + dur);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch {}
}

export const snd = {
  click:   () => tone(440, 'triangle', 0.07),
  soft:    () => tone(330, 'sine', 0.06, 0.09),
  hover:   () => tone(600, 'sine', 0.035, 0.04),
  blogHov: () => tone(780, 'sine', 0.035, 0.048),
  toggle:  () => { tone(880, 'sine', 0.05, 0.08); setTimeout(() => tone(1100, 'sine', 0.06, 0.06), 55); },
  open:    () => { tone(520, 'triangle', 0.06, 0.11); setTimeout(() => tone(650, 'triangle', 0.06, 0.08), 50); },
  modal:   () => { tone(440, 'sine', 0.08, 0.11); setTimeout(() => tone(550, 'sine', 0.08, 0.09), 80); setTimeout(() => tone(660, 'sine', 0.1, 0.07), 160); },
  success: () => { tone(660, 'sine', 0.08, 0.12); setTimeout(() => tone(880, 'sine', 0.1, 0.1), 90); setTimeout(() => tone(1100, 'sine', 0.12, 0.08), 180); },
  error:   () => { tone(220, 'sawtooth', 0.12, 0.14); setTimeout(() => tone(180, 'sawtooth', 0.1, 0.1), 100); },
  upload:  () => { tone(440, 'triangle', 0.06, 0.1); setTimeout(() => tone(550, 'triangle', 0.07, 0.08), 65); setTimeout(() => tone(660, 'triangle', 0.09, 0.07), 130); },
  login:   () => { tone(520, 'sine', 0.07, 0.11); setTimeout(() => tone(660, 'sine', 0.08, 0.09), 75); setTimeout(() => tone(880, 'sine', 0.11, 0.08), 150); },
  bye:     () => { tone(440, 'sine', 0.07, 0.1); setTimeout(() => tone(330, 'sine', 0.1, 0.07), 80); },
};