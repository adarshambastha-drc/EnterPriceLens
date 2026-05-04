import { useEffect, useRef, useState, useCallback } from 'react';

const FACE_API_SCRIPT = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
const MODELS_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights/';

export function useFaceDetector() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [error, setError] = useState(null);
  const rafRef = useRef(null);
  const positionsRef = useRef([]);
  // Identity token for the current detection loop. Stale loops (e.g. one
  // mid-await when stopDetection is called) compare against this token and
  // bail out instead of scheduling another rAF — fixes the bug where the
  // previous phase's feedback ("Turn your face LEFT") kept appearing after
  // advancing to the next phase.
  const loopTokenRef = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        // Load face-api.js script from CDN if not already loaded
        if (!window.faceapi) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = FACE_API_SCRIPT;
            script.async = true;
            script.onload = resolve;
            script.onerror = () => reject(new Error('Failed to load face-api.js script'));
            document.head.appendChild(script);
          });
        }

        const faceapi = window.faceapi;
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODELS_URL),
        ]);
        setModelsLoaded(true);
        setError(null);
      } catch (err) {
        console.error('Failed to load face-api models:', err);
        setError('Failed to load face detection models');
      }
    };

    loadModels();
  }, []);

  const computeYaw = useCallback((landmarks) => {
    if (!landmarks || landmarks.length < 48) return null;

    const leftEyeOuter = landmarks[36];   // left outer corner (image-space)
    const leftEyeInner = landmarks[39];   // left inner corner
    const rightEyeInner = landmarks[42];  // right inner corner
    const rightEyeOuter = landmarks[45];  // right outer corner
    const noseTip = landmarks[30];        // tip of nose

    const leftWidth = Math.hypot(
      leftEyeInner.x - leftEyeOuter.x,
      leftEyeInner.y - leftEyeOuter.y
    );
    const rightWidth = Math.hypot(
      rightEyeOuter.x - rightEyeInner.x,
      rightEyeOuter.y - rightEyeInner.y
    );

    const ratio = leftWidth / rightWidth;

    // Secondary signal: nose offset from the eye-pair midpoint, normalised
    // by the eye span. When the head turns, the nose tip shifts off-center
    // toward the side the face is turned away from. This catches moderate
    // turns earlier than eye-width ratio alone, before the detector loses
    // the profile-angled face.
    const eyeMidX = (leftEyeOuter.x + rightEyeOuter.x) / 2;
    const eyeSpan = Math.max(1, rightEyeOuter.x - leftEyeOuter.x);
    const noseOffset = (noseTip.x - eyeMidX) / eyeSpan;

    // Thresholds relaxed from 1.38/0.72 → 1.15/0.87 so a comfortable
    // head turn (~15-20°) triggers capture before the face becomes too
    // profile for the tiny detector to track.
    const turnedLeft  = ratio > 1.15 || noseOffset < -0.08;
    const turnedRight = ratio < 0.87 || noseOffset > 0.08;

    if (turnedLeft && !turnedRight) return 'left';
    if (turnedRight && !turnedLeft) return 'right';
    return 'front';
  }, []);

  const computeStability = useCallback((cx, cy) => {
    positionsRef.current.push([cx, cy]);
    if (positionsRef.current.length > 8) {
      positionsRef.current.shift();
    }

    if (positionsRef.current.length < 3) return false;

    const xs = positionsRef.current.map(p => p[0]);
    const ys = positionsRef.current.map(p => p[1]);

    const meanX = xs.reduce((a, b) => a + b) / xs.length;
    const meanY = ys.reduce((a, b) => a + b) / ys.length;

    const stdX = Math.sqrt(xs.reduce((a, x) => a + (x - meanX) ** 2) / xs.length);
    const stdY = Math.sqrt(ys.reduce((a, y) => a + (y - meanY) ** 2) / ys.length);

    return Math.sqrt(stdX ** 2 + stdY ** 2) < 6;
  }, []);

  const detectFace = useCallback(async (videoEl, currentPhase = 0) => {
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0 || !window.faceapi) {
      return null;
    }

    try {
      const faceapi = window.faceapi;
      const detections = await faceapi
        .detectAllFaces(videoEl, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks(true);

      if (detections.length === 0) {
        return {
          detected: false,
          centered: false,
          sizeOk: false,
          stable: false,
          yaw: null,
          feedback: '📍 Position your face in the oval',
        };
      }

      const det = detections[0];
      const box = det.detection.box;
      const landmarks = det.landmarks.positions;

      const frameWidth = videoEl.videoWidth;
      const frameHeight = videoEl.videoHeight;

      const cx = (box.x + box.width / 2) / frameWidth;
      const cy = (box.y + box.height / 2) / frameHeight;

      const sizeRatio = box.height / frameHeight;
      const sizeOk = sizeRatio > 0.22;
      // Replaced strict point-centering with oval containment. The SVG guide
      // oval is at (160,120) with rx=100, ry=110 in a 320x240 viewBox, i.e.
      // rx≈0.3125, ry≈0.4583 in normalised coords. A face is "in oval" when
      // its center sits inside that ellipse. Slack of 1.0 keeps the boundary
      // forgiving — anywhere visibly inside the oval counts as good.
      const ovalDx = (cx - 0.5) / 0.3125;
      const ovalDy = (cy - 0.5) / 0.4583;
      const inOval = (ovalDx * ovalDx + ovalDy * ovalDy) <= 1.0;
      // Kept as `centered` for downstream compatibility, but it now means
      // "face is inside the guide oval" — not "nose at the center reticle".
      const centered = inOval;
      const yaw = computeYaw(landmarks);
      const stable = computeStability(cx, cy);

      let feedback = '';

      // Phase-specific instructions
      if (currentPhase === 0) {
        // Front face phase
        if (!sizeOk) {
          feedback = '📏 Move closer to the camera';
        } else if (!centered) {
          feedback = '🎯 Move your face inside the oval';
        } else if (!stable) {
          feedback = '✋ Hold still — capturing in 2s...';
        } else {
          feedback = '✅ Perfect! Capturing...';
        }
      } else if (currentPhase === 1) {
        // Left turn phase
        if (!sizeOk) {
          feedback = '📏 Move closer to the camera';
        } else if (yaw !== 'left') {
          feedback = '⬅️ Turn your face to the LEFT';
        } else if (!stable) {
          feedback = '✋ Hold still — capturing...';
        } else {
          feedback = '✅ Perfect! Capturing...';
        }
      } else if (currentPhase === 2) {
        // Right turn phase
        if (!sizeOk) {
          feedback = '📏 Move closer to the camera';
        } else if (yaw !== 'right') {
          feedback = '➡️ Turn your face to the RIGHT';
        } else if (!stable) {
          feedback = '✋ Hold still — capturing...';
        } else {
          feedback = '✅ Perfect! Capturing...';
        }
      }

      return {
        detected: true,
        centered,
        sizeOk,
        stable,
        yaw,
        feedback,
        detection: det,
        box,
      };
    } catch (err) {
      console.error('Face detection error:', err);
      return null;
    }
  }, [computeYaw, computeStability]);

  const startDetection = useCallback((videoEl, onFrame, currentPhase = 0) => {
    if (!modelsLoaded) return;

    // Cancel any pending frame from a previous startDetection call.
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    // Issue a fresh token. Older loops still mid-await will compare against
    // this and exit instead of pushing stale feedback.
    const myToken = Symbol('detect-loop');
    loopTokenRef.current = myToken;

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

    // Mobile: detect every other frame for better performance
    // Desktop: detect every frame for smooth feedback
    let frameCount = 0;
    const detectionInterval = isMobile ? 2 : 1;

    const loop = async () => {
      if (loopTokenRef.current !== myToken) return;
      if (frameCount % detectionInterval === 0) {
        const result = await detectFace(videoEl, currentPhase);
        // Phase may have advanced while detectFace was awaiting.
        if (loopTokenRef.current !== myToken) return;
        if (onFrame) {
          onFrame(result);
        }
      }
      frameCount++;
      if (loopTokenRef.current !== myToken) return;
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [modelsLoaded, detectFace]);

  const stopDetection = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    loopTokenRef.current = null;
    positionsRef.current = [];
  }, []);

  return {
    modelsLoaded,
    error,
    detectFace,
    startDetection,
    stopDetection,
  };
}
