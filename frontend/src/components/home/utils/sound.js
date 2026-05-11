// src/assets/components/home/utils/sound.js
const snd = (() => {
  let ctx = null;
  const getCtx = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const play = (f, type = 'sine', dur = 0.08, vol = 0.15) => {
    try {
      const c = getCtx(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.type = type;
      o.frequency.setValueAtTime(f, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(f * 0.84, c.currentTime + dur);
      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(vol, c.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.start(c.currentTime); o.stop(c.currentTime + dur + 0.02);
    } catch {}
  };
  return {
    hover: () => play(660, 'sine', 0.04, 0.055),
    click: () => play(440, 'triangle', 0.07, 0.14),
    blogHov: () => play(780, 'sine', 0.035, 0.048),
  };
})();

export default snd;