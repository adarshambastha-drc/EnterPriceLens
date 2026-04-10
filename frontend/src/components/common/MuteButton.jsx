// src/components/common/MuteButton.jsx
import React from 'react';

export function MuteButton({ isMuted, onToggle }) {
  return (
    <button
      className={`mute-fab${isMuted ? ' muted' : ''}`}
      onClick={onToggle}
      title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
      aria-label={isMuted ? 'Unmute' : 'Mute'}
    >
      {isMuted ? '🔇' : '🔊'}
    </button>
  );
}