let _sndMuted = false;

export const setSndMuted = (val) => { _sndMuted = val; };

export const snd = (() => {
  let ctx = null;
  const getCtx = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const tone = (f, type='sine', dur=0.08, vol=0.13) => {
    if (_sndMuted) return;
    try {
      const c=getCtx(), o=c.createOscillator(), g=c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type=type; o.frequency.setValueAtTime(f,c.currentTime);
      o.frequency.exponentialRampToValueAtTime(f*0.82,c.currentTime+dur);
      g.gain.setValueAtTime(0,c.currentTime);
      g.gain.linearRampToValueAtTime(vol,c.currentTime+0.005);
      g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+dur);
      o.start(c.currentTime); o.stop(c.currentTime+dur+0.02);
    } catch {}
  };
  return {
    click:   () => tone(440,'triangle',0.07),
    soft:    () => tone(330,'sine',0.06,0.09),
    hover:   () => tone(600,'sine',0.035,0.04),
    toggle:  () => { tone(880,'sine',0.05,0.08); setTimeout(()=>tone(1100,'sine',0.06,0.06),55); },
    open:    () => { tone(520,'triangle',0.06,0.11); setTimeout(()=>tone(650,'triangle',0.06,0.08),50); },
    modal:   () => { tone(440,'sine',0.08,0.11); setTimeout(()=>tone(550,'sine',0.08,0.09),80); setTimeout(()=>tone(660,'sine',0.1,0.07),160); },
    success: () => { tone(660,'sine',0.08,0.12); setTimeout(()=>tone(880,'sine',0.1,0.1),90); setTimeout(()=>tone(1100,'sine',0.12,0.08),180); },
    error:   () => { tone(220,'sawtooth',0.12,0.14); setTimeout(()=>tone(180,'sawtooth',0.1,0.1),100); },
    upload:  () => { tone(440,'triangle',0.06,0.1); setTimeout(()=>tone(550,'triangle',0.07,0.08),65); setTimeout(()=>tone(660,'triangle',0.09,0.07),130); },
    login:   () => { tone(520,'sine',0.07,0.11); setTimeout(()=>tone(660,'sine',0.08,0.09),75); setTimeout(()=>tone(880,'sine',0.11,0.08),150); },
    bye:     () => { tone(440,'sine',0.07,0.1); setTimeout(()=>tone(330,'sine',0.1,0.07),80); },
  };
})();