import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useFaceDetector } from '../hooks/useFaceDetector';

const PHASES = [
  { label: 'Front Face', hint: '📸 Look straight at the camera. Center your face in the frame. Captures in 2 seconds…', arrow: null },
  { label: 'Left Side', hint: '📸 Turn your head to the LEFT until cheek is visible. Keep eyes open. Captures in 2 seconds…', arrow: 'left' },
  { label: 'Right Side', hint: '📸 Turn your head to the RIGHT until cheek is visible. Keep eyes open. Captures in 2 seconds…', arrow: 'right' },
];

function FaceGridOverlay({ phase }) {
  const arrow = PHASES[phase]?.arrow;
  const maskId = `face-guide-${phase}`;

  return (
    <svg
      className="face-grid-overlay"
      viewBox="0 0 320 240"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <mask id={maskId}>
          <rect width="320" height="240" fill="white" />
          {/* Larger oval mask: rx=100, ry=110 (was 70x90) */}
          <ellipse cx="160" cy="120" rx="100" ry="110" fill="black" />
        </mask>
      </defs>

      {/* Darkened outer area */}
      <rect width="320" height="240" fill="rgba(0,0,0,0.52)" mask={`url(#${maskId})`} />

      {/* Main guide oval (larger, more flexible) */}
      <ellipse cx="160" cy="120" rx="100" ry="110" fill="none" stroke="rgba(255,255,255,0.88)" strokeWidth="3" />

      {/* Center reticle for front face alignment */}
      <line x1="152" y1="118" x2="168" y2="118" stroke="rgba(255,255,255,0.6)" strokeWidth="2" />
      <line x1="160" y1="110" x2="160" y2="126" stroke="rgba(255,255,255,0.6)" strokeWidth="2" />
      <circle cx="160" cy="120" r="3" fill="rgba(255,255,255,0.4)" />

      {/* Corner guides (unchanged) */}
      <path d="M52 12 L12 12 L12 52" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M268 12 L308 12 L308 52" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M52 228 L12 228 L12 188" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M268 228 L308 228 L308 188" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />

      {/* Directional guidance: LEFT SIDE */}
      {arrow === 'left' && (
        <g>
          {/* Large arrow pointing LEFT from right side to left side */}
          <defs>
            <marker id="arrowHeadLeft" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
              <polygon points="0 0, 10 3, 0 6" fill="white" opacity="0.9" />
            </marker>
          </defs>
          <line x1="280" y1="120" x2="80" y2="120" stroke="white" strokeWidth="3" opacity="0.8" markerEnd="url(#arrowHeadLeft)" strokeLinecap="round" />
          <text x="160" y="95" textAnchor="middle" fill="white" fontSize="14" fontWeight="600" opacity="0.9">← Turn Left</text>
        </g>
      )}

      {/* Directional guidance: RIGHT SIDE */}
      {arrow === 'right' && (
        <g>
          {/* Large arrow pointing RIGHT from left side to right side */}
          <defs>
            <marker id="arrowHeadRight" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
              <polygon points="0 0, 10 3, 0 6" fill="white" opacity="0.9" />
            </marker>
          </defs>
          <line x1="40" y1="120" x2="240" y2="120" stroke="white" strokeWidth="3" opacity="0.8" markerEnd="url(#arrowHeadRight)" strokeLinecap="round" />
          <text x="160" y="95" textAnchor="middle" fill="white" fontSize="14" fontWeight="600" opacity="0.9">Turn Right →</text>
        </g>
      )}
    </svg>
  );
}

function CountdownRing({ countdownSecs }) {
  const circumference = 2 * Math.PI * 45;
  const offset = circumference * (1 - countdownSecs / 2);

  return (
    <div className="face-countdown-ring">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="45" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
        <circle
          cx="60"
          cy="60"
          r="45"
          fill="none"
          stroke="rgba(201,246,60,0.9)"
          strokeWidth="3"
          style={{ strokeDasharray: circumference, strokeDashoffset: offset, transition: 'stroke-dashoffset 0.1s linear' }}
        />
      </svg>
      <div className="face-countdown-text">{Math.ceil(countdownSecs)}</div>
    </div>
  );
}

export default function CameraModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const detectRafRef = useRef(null);

  const [facingMode, setFacingMode] = useState('user');
  const [isLoading, setIsLoading] = useState(true);
  const [cameraPhase, setCameraPhase] = useState(0);
  const [capturedPhotos, setCapturedPhotos] = useState([]);
  const [error, setError] = useState(null);
  const [faceStatus, setFaceStatus] = useState(null);
  const [countdownSecs, setCountdownSecs] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const { modelsLoaded, error: modelError, startDetection, stopDetection } = useFaceDetector();

  const startCamera = useCallback(async (mode) => {
    setIsLoading(true);
    setError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    try {
      // Mobile-optimized constraints: request lower resolution on mobile for better performance
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );

      const videoConstraints = {
        facingMode: { ideal: mode },
        // Mobile: lower resolution for performance; desktop: higher for quality
        ...(isMobile ? { width: { ideal: 640 }, height: { ideal: 480 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }),
      };

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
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
    if (modelError) {
      setError(modelError);
    }
  }, [modelError]);

  useEffect(() => {
    startCamera('user');
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      stopDetection();
    };
  }, [startCamera, stopDetection]);

  const checkPhaseConditions = useCallback((status, phase) => {
    if (!status || !status.detected) return false;
    if (phase === 0) {
      return status.centered && status.sizeOk && status.stable && status.yaw === 'front';
    } else if (phase === 1) {
      return status.yaw === 'left' && status.detected;
    } else if (phase === 2) {
      return status.yaw === 'right' && status.detected;
    }
    return false;
  }, []);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.92);
  }, []);

  const handleAutoCapture = useCallback(async () => {
    setIsCapturing(true);
    const dataUrl = captureFrame();
    if (!dataUrl) {
      setIsCapturing(false);
      return;
    }

    const byteStr = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(byteStr.length);
    for (let j = 0; j < byteStr.length; j++) bytes[j] = byteStr.charCodeAt(j);
    const blob = new Blob([bytes], { type: 'image/jpeg' });
    const file = new File([blob], `face-${cameraPhase + 1}-${Date.now()}.jpg`, { type: 'image/jpeg' });

    setCapturedPhotos(prev => {
      const updated = [...prev, { blob, dataUrl, file }];
      const nextPhase = cameraPhase + 1;

      if (nextPhase >= 3) {
        stopDetection();
      } else {
        setCameraPhase(nextPhase);
        setFaceStatus(null);
        setCountdownSecs(null);
      }

      setIsCapturing(false);
      return updated;
    });
  }, [captureFrame, cameraPhase, stopDetection]);

  useEffect(() => {
    if (!modelsLoaded || !videoRef.current) return;

    let countdownInterval = null;
    let countdownStartTime = null;
    let conditionsMetTime = null;

    const handleFrameResult = (status) => {
      if (!status) return;

      setFaceStatus(status);

      const phaseConditionsMet = checkPhaseConditions(status, cameraPhase);

      if (phaseConditionsMet) {
        if (!conditionsMetTime) {
          conditionsMetTime = Date.now();
          countdownStartTime = Date.now();

          countdownInterval = setInterval(() => {
            const elapsedSecs = (Date.now() - countdownStartTime) / 1000;
            const remaining = Math.max(0, 2 - elapsedSecs);

            if (remaining <= 0) {
              clearInterval(countdownInterval);
              handleAutoCapture();
            } else {
              setCountdownSecs(remaining);
            }
          }, 50);
        }
      } else {
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
          conditionsMetTime = null;
          countdownStartTime = null;
          setCountdownSecs(null);
        }
      }
    };

    startDetection(videoRef.current, handleFrameResult, cameraPhase);

    return () => {
      if (countdownInterval) {
        clearInterval(countdownInterval);
      }
      stopDetection();
    };
  }, [modelsLoaded, cameraPhase, checkPhaseConditions, startDetection, stopDetection, handleAutoCapture]);

  const handleCapturePhasePhoto = () => {
    handleAutoCapture();
  };

  const handleManualCapture = () => {
    if (!isCapturing) {
      handleAutoCapture();
    }
  };

  const handleRetakeAll = () => {
    setCapturedPhotos([]);
    setCameraPhase(0);
    setFaceStatus(null);
    setCountdownSecs(null);
    startCamera('user');
  };

  const handleFlip = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    startCamera(next);
  };

  const handleUseAllPhotos = () => {
    if (capturedPhotos.length < 3) return;
    const files = capturedPhotos.map(p => p.file);
    const previews = capturedPhotos.map(p => p.dataUrl);
    onCapture(files, previews);
    onClose();
  };

  const allPhasesCaptured = capturedPhotos.length === 3;
  const statusColor = faceStatus?.detected
    ? countdownSecs !== null
      ? 'ready'
      : 'detected'
    : 'error';

  return (
    <div className="camera-overlay" onClick={onClose}>
      <div className="camera-modal" onClick={e => e.stopPropagation()}>

        <div className="camera-header">
          <span className="camera-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            {allPhasesCaptured ? 'All Photos Captured' : `Phase ${cameraPhase + 1}/3 – ${PHASES[cameraPhase]?.label}`}
          </span>
          <button className="camera-close-btn" onClick={onClose} aria-label="Close camera">✕</button>
        </div>

        {error ? (
          <div className="camera-error">
            <span className="camera-error-icon">⚠️</span>
            <p>{error}</p>
          </div>
        ) : allPhasesCaptured ? (
          <div className="camera-phase-review">
            <p className="camera-review-title">✓ All 3 photos captured</p>
            <div className="camera-thumbnails">
              {capturedPhotos.map((p, i) => (
                <div key={i} className="camera-thumbnail">
                  <img src={p.dataUrl} alt={PHASES[i].label} />
                  <span>{PHASES[i].label}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="camera-phase-stepper">
              {PHASES.map((p, i) => (
                <div key={i} className={`phase-dot ${i < capturedPhotos.length ? 'done' : i === cameraPhase ? 'active' : ''}`}>
                  <div className="phase-dot-circle">{i < capturedPhotos.length ? '✓' : i + 1}</div>
                  <span className="phase-dot-label">{p.label}</span>
                </div>
              ))}
            </div>
            <div className="camera-video-wrap">
              {isLoading && (
                <div className="camera-loading">
                  <span className="search-spinner" />
                  <span>Starting camera…</span>
                </div>
              )}
              <div className="camera-frame">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="camera-video"
                  style={{ opacity: isLoading ? 0 : 1 }}
                  onLoadedMetadata={() => setIsLoading(false)}
                />
                <FaceGridOverlay phase={cameraPhase} />

                {!modelsLoaded && !isLoading && (
                  <div className="camera-loading" style={{ position: 'absolute', inset: 0 }}>
                    <span className="search-spinner" />
                    <span>Loading detection…</span>
                  </div>
                )}

                {countdownSecs !== null && <CountdownRing countdownSecs={countdownSecs} />}

                <div className="face-phase-badge">{PHASES[cameraPhase]?.label}</div>

                {faceStatus && (
                  <div className={`face-status-pill ${statusColor}`}>
                    {faceStatus.feedback}
                  </div>
                )}
              </div>
            </div>
            <p className="camera-phase-hint">{PHASES[cameraPhase]?.hint}</p>
          </>
        )}

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        <div className="camera-actions">
          {allPhasesCaptured ? (
            <>
              <button className="camera-btn secondary" onClick={handleRetakeAll}>
                ↩ Retake All
              </button>
              <button className="camera-btn primary" onClick={handleUseAllPhotos}>
                ✓ Use All Photos
              </button>
            </>
          ) : (
            <>
              <button
                className="camera-btn secondary"
                onClick={handleFlip}
                disabled={isLoading || !!error || !modelsLoaded}
                title="Flip between front and back camera"
              >
                ⟳ Flip
              </button>
              {modelsLoaded ? (
                <>
                  <button
                    className="camera-btn secondary"
                    onClick={handleManualCapture}
                    disabled={isLoading || !!error || isCapturing}
                    title="Manually capture current frame"
                  >
                    📸 Capture
                  </button>
                </>
              ) : (
                <button
                  className="camera-btn capture"
                  onClick={handleCapturePhasePhoto}
                  disabled={isLoading || !!error}
                  aria-label={`Capture ${PHASES[cameraPhase]?.label}`}
                />
              )}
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
