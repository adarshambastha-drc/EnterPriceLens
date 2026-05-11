// src/assets/components/home/data/pipelineSteps.js
export const STEPS_LEFT = [
  { color: 'color-lime', icon: '🖼️', name: 'Input Image', sub: 'JPG · PNG · WebP' },
  { color: 'color-sky', icon: '☁️', name: 'Cloudinary', sub: 'CDN · Auto-format' },
  { color: 'color-coral', icon: '🔍', name: 'Detection', sub: 'SCRFD-10GF · YOLO11n-seg' },
];

export const STEPS_BRANCH = [
  { color: 'color-pink', icon: '👤', name: 'Face Lane', sub: 'ArcFace-R100 + AdaFace IR-50 · 512-D each' },
  { color: 'color-sky', icon: '🎯', name: 'Object Lane', sub: 'SigLIP + DINOv2 ONNX INT8 · 1536-D' },
];

export const STEPS_RIGHT = [
  { color: 'color-mint', icon: '🌲', name: 'Pinecone', sub: 'Split Indexes · ANN · cosine' },
  { color: 'color-yellow', icon: '✨', name: 'Score Fusion', sub: '0.6× ArcFace + 0.4× AdaFace · Top-K' },
];