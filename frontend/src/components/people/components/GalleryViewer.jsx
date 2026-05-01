import React, { useState, useEffect } from 'react';
import '../styles/GalleryViewer.css';

export default function GalleryViewer({ images, initialIndex, personName, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex || 0);

  const currentImage = images[currentIndex];

  const stripCloudinaryParams = (url) => {
    if (!url) return url;
    return url.split('?')[0].split('/c_')[0];
  };

  const getOptimizedImageUrl = (url) => {
    if (!url || url.startsWith('data:')) return url;

    const baseUrl = stripCloudinaryParams(url);
    const isCloudinary = baseUrl.includes('cloudinary');

    if (isCloudinary) {
      return `${baseUrl}?w=700&q=35&f=auto`;
    }
    return url;
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setImageLoaded(false);
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < images.length - 1) {
      setImageLoaded(false);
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
            src={getOptimizedImageUrl(currentImage.url)}
            alt={`${personName} - ${currentIndex + 1}`}
            className="gallery-viewer-image"
            loading="eager"
            decoding="async"
            style={{ maxWidth: '90vw', maxHeight: '85vh' }}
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
