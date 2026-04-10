// src/hooks/useSound.js
import { useState, useCallback } from 'react';
import { snd as sndEngine, setMuted, getMuted } from '@/utils/sound';

export function useSound() {
  const [isMuted, setIsMuted] = useState(() => getMuted());

  const toggleMute = useCallback(() => {
    const next = !getMuted();
    setMuted(next);
    setIsMuted(next);
    if (!next) sndEngine.toggle();
  }, []);

  const play = useCallback((soundName, ...args) => {
    if (getMuted()) return;
    const fn = sndEngine[soundName];
    if (fn) fn(...args);
  }, []);

  return { snd: play, isMuted, toggleMute };
}