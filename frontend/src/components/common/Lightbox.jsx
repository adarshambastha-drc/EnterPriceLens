// src/components/common/Lightbox.jsx
import React, { useState, useEffect } from 'react';

export function Lightbox({ imageUrl, onClose }) {
  const [zoomScale, setZoomScale] = useState(1);

  useEffect(() => {
    const handleWheel = (e) => {
      setZoomScale(p => Math.min(Math.max(p + (e.deltaY < 0 ? 0.15 : -0.15), 0.5), 5));
    };
    const handleKey = (e) => {
      if (e.key === 'Escape' && imageUrl) {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('wheel', handleWheel);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKey);
    };
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <p className="lightbox-hint">Scroll to zoom · Click to close</p>
      <div className="lightbox-content" style={{ transform: `scale(${zoomScale})` }} onClick={e => e.stopPropagation()}>
        <img src={imageUrl} alt="Fullscreen" className="lightbox-image" />
      </div>
    </div>
  );
}