import React, { useRef, useState, useEffect, useCallback } from 'react';

export default function CameraModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [isLoading, setIsLoading] = useState(true);
  const [hasCapture, setHasCapture] = useState(false);
  const [captureDataUrl, setCaptureDataUrl] = useState(null);
  const [error, setError] = useState(null);

  const startCamera = useCallback(async (mode) => {
    setIsLoading(true);
    setError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setIsLoading(false);
      if (err.name === 'NotAllowedError') {
        setError('Camera access denied. Please allow camera access in your browser settings.');
      } else if (err.name === 'NotFoundError') {
        setError('No camera found on this device.');
      } else if (err.name === 'NotSupportedError' || !navigator.mediaDevices?.getUserMedia) {
        setError('Camera is not supported in this browser. Please use a modern browser over HTTPS.');
      } else {
        setError(`Camera error: ${err.message}`);
      }
    }
  }, []);

  useEffect(() => {
    startCamera('environment');
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    setCaptureDataUrl(canvas.toDataURL('image/jpeg', 0.92));
    setHasCapture(true);
    streamRef.current?.getTracks().forEach(t => t.stop());
  };

  const handleRetake = () => {
    setHasCapture(false);
    setCaptureDataUrl(null);
    startCamera(facingMode);
  };

  const handleFlip = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    startCamera(next);
  };

  const handleUse = () => {
    if (!captureDataUrl) return;
    const byteStr = atob(captureDataUrl.split(',')[1]);
    const bytes = new Uint8Array(byteStr.length);
    for (let i = 0; i < byteStr.length; i++) bytes[i] = byteStr.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'image/jpeg' });
    const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
    onCapture(file, captureDataUrl);
    onClose();
  };

  return (
    <div className="camera-overlay" onClick={onClose}>
      <div className="camera-modal" onClick={e => e.stopPropagation()}>

        <div className="camera-header">
          <span className="camera-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            Capture Photo
          </span>
          <button className="camera-close-btn" onClick={onClose} aria-label="Close camera">✕</button>
        </div>

        {error ? (
          <div className="camera-error">
            <span className="camera-error-icon">⚠️</span>
            <p>{error}</p>
          </div>
        ) : hasCapture ? (
          <div className="camera-preview-wrap">
            <img src={captureDataUrl} alt="Captured photo" className="camera-preview-img" />
          </div>
        ) : (
          <div className="camera-video-wrap">
            {isLoading && (
              <div className="camera-loading">
                <span className="search-spinner" />
                <span>Starting camera…</span>
              </div>
            )}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="camera-video"
              style={{ opacity: isLoading ? 0 : 1 }}
              onLoadedMetadata={() => setIsLoading(false)}
            />
          </div>
        )}

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <div className="camera-actions">
          {hasCapture ? (
            <>
              <button className="camera-btn secondary" onClick={handleRetake}>
                ↩ Retake
              </button>
              <button className="camera-btn primary" onClick={handleUse}>
                ✓ Use This Photo
              </button>
            </>
          ) : (
            <>
              <button
                className="camera-btn secondary"
                onClick={handleFlip}
                disabled={isLoading || !!error}
                title="Flip between front and back camera"
              >
                ⟳ Flip
              </button>
              <button
                className="camera-btn capture"
                onClick={handleCapture}
                disabled={isLoading || !!error}
                aria-label="Capture photo"
              />
              <button className="camera-btn secondary" onClick={onClose}>
                Cancel
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
