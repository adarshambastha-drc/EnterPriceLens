// src/assets/components/blog/utils/sound.js
const snd = (() => {
  let ctx = null;
  const getCtx = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const play = (f, type='sine', dur=0.08, vol=0.13) => {
    try {
      const c = getCtx(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.type = type;
      o.frequency.setValueAtTime(f, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(f * 0.83, c.currentTime + dur);
      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(vol, c.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.start(c.currentTime); o.stop(c.currentTime + dur + 0.02);
    } catch {}
  };
  return {
    hover:      () => play(660, 'sine', 0.04, 0.05),
    click:      () => play(440, 'triangle', 0.07, 0.14),
    modalOpen:  () => { play(440, 'sine', 0.08, 0.11); setTimeout(() => play(550, 'sine', 0.08, 0.09), 80); setTimeout(() => play(660, 'sine', 0.1, 0.07), 160); },
    modalClose: () => { play(660, 'sine', 0.06, 0.1); setTimeout(() => play(440, 'sine', 0.08, 0.07), 60); },
  };
})();

export default snd;