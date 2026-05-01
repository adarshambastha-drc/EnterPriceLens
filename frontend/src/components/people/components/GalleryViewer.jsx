import React, { useState, useEffect } from 'react';
import '../styles/GalleryViewer.css';

export default function GalleryViewer({ images, initialIndex, personName, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex || 0);
  const [preloadedImages, setPreloadedImages] = useState({});
  const [imageQuality, setImageQuality] = useState({});

  const currentImage = images[currentIndex];

  const getOptimizedImageUrl = (url, quality = 'high') => {
    if (!url) return url;
    if (url.startsWith('data:')) return url;

    const separator = url.includes('?') ? '&' : '?';
    const qualityParam = quality === 'low' ? 'q=50' : 'q=85';
    return `${url}${separator}${qualityParam}`;
  };

  // Preload adjacent images with quality optimization
  useEffect(() => {
    const indicesToPreload = [
      currentIndex - 1,
      currentIndex,
      currentIndex + 1,
    ].filter(i => i >= 0 && i < images.length);

    indicesToPreload.forEach(i => {
      if (!preloadedImages[i]) {
        const img = new Image();
        img.src = images[i].url;
        setPreloadedImages(prev => ({ ...prev, [i]: true }));

        setImageQuality(prev => ({ ...prev, [i]: 'loaded' }));
      }
    });
  }, [currentIndex, images, preloadedImages]);

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < images.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') handlePrev();
    if (e.key === 'ArrowRight') handleNext();
    if (e.key === 'Escape') onClose();
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, images.length]);

  if (!currentImage) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < images.length - 1;

  return (
    <div className="gallery-viewer-overlay" onClick={onClose}>
      <div className="gallery-viewer-container" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="gallery-viewer-header">
          <h3 className="gallery-viewer-title">{personName}</h3>
          <span className="gallery-viewer-counter">
            {currentIndex + 1} / {images.length}
          </span>
          <button className="gallery-viewer-close" onClick={onClose} title="Close (Esc)">
            ✕
          </button>
        </div>

        {/* Image Container */}
        <div className="gallery-viewer-image-container">
          <img
            key={currentImage.url}
            src={getOptimizedImageUrl(currentImage.url, 'low')}
            alt={`${personName} - ${currentIndex + 1}`}
            className="gallery-viewer-image"
            loading="lazy"
          />
        </div>

        {/* Navigation Footer */}
        <div className="gallery-viewer-footer">
          <button
            className="gallery-nav-btn prev"
            onClick={handlePrev}
            disabled={!hasPrev}
            title="Previous (←)"
          >
            ← Prev
          </button>

          <div className="gallery-progress-bar">
            <div
              className="gallery-progress-fill"
              style={{ width: `${((currentIndex + 1) / images.length) * 100}%` }}
            />
          </div>

          <button
            className="gallery-nav-btn next"
            onClick={handleNext}
            disabled={!hasNext}
            title="Next (→)"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
