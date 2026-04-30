import { useEffect, useRef, useState, useCallback } from 'react';
import * as faceapi from 'face-api.js';

const MODELS_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights/';

export function useFaceDetector() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [error, setError] = useState(null);
  const rafRef = useRef(null);
  const positionsRef = useRef([]);

  useEffect(() => {
    const loadModels = async () => {
      try {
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

    const leftEyeOuter = landmarks[36];   // left outer corner
    const leftEyeInner = landmarks[39];   // left inner corner
    const rightEyeInner = landmarks[42];  // right inner corner
    const rightEyeOuter = landmarks[45];  // right outer corner

    const leftWidth = Math.hypot(
      leftEyeInner.x - leftEyeOuter.x,
      leftEyeInner.y - leftEyeOuter.y
    );
    const rightWidth = Math.hypot(
      rightEyeOuter.x - rightEyeInner.x,
      rightEyeOuter.y - rightEyeInner.y
    );

    const ratio = leftWidth / rightWidth;

    if (ratio > 1.38) return 'left';
    if (ratio < 0.72) return 'right';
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

  const detectFace = useCallback(async (videoEl) => {
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      return null;
    }

    try {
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
          feedback: 'Face not detected — position yourself in the oval',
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
      const centered = Math.abs(cx - 0.5) < 0.15 && Math.abs(cy - 0.5) < 0.15;
      const yaw = computeYaw(landmarks);
      const stable = computeStability(cx, cy);

      let feedback = '';
      if (!sizeOk) {
        feedback = 'Move closer to the camera';
      } else if (!centered) {
        feedback = 'Move your face to the center';
      } else if (!stable) {
        feedback = 'Hold still...';
      } else if (yaw === 'left') {
        feedback = 'Continue turning left';
      } else if (yaw === 'right') {
        feedback = 'Continue turning right';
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

  const startDetection = useCallback((videoEl, onFrame) => {
    if (!modelsLoaded) return;

    const loop = async () => {
      const result = await detectFace(videoEl);
      if (onFrame) {
        onFrame(result);
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [modelsLoaded, detectFace]);

  const stopDetection = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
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
