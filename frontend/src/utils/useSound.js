// src/hooks/useSound.js
import { useState, useEffect, useCallback } from 'react';
import { snd, setMuted, getMuted } from '@/utils/sound';

export function useSound() {
  const [isMuted, setIsMuted] = useState(() => getMuted());

  const toggleMute = useCallback(() => {
    const next = !getMuted();
    setMuted(next);
    setIsMuted(next);
    if (!next) snd.toggle(); // confirm sound on unmute
  }, []);

  // Expose snd methods with automatic mute check
  const play = useCallback((soundName, ...args) => {
    if (getMuted()) return;
    const fn = snd[soundName];
    if (fn) fn(...args);
  }, []);

  return { snd: play, isMuted, toggleMute };
}