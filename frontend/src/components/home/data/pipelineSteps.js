// src/assets/components/home/data/pipelineSteps.js
export const STEPS_LEFT = [
  { color: 'color-lime', icon: '🖼️', name: 'Input Image', sub: 'JPG · PNG · WebP' },
  { color: 'color-sky', icon: '☁️', name: 'Cloudinary', sub: 'CDN · Auto-format' },
  { color: 'color-coral', icon: '🔍', name: 'SCRFD-10GF', sub: 'Face detection · 1280px' },
];

export const STEPS_BRANCH = [
  { color: 'color-pink', icon: '👤', name: 'Face Lane', sub: 'ArcFace-R100 + AdaFace · 1024-D' },
  { color: 'color-sky', icon: '🎯', name: 'Object Lane', sub: 'SigLIP + DINOv2 · 1536-D' },
];

export const STEPS_RIGHT = [
  { color: 'color-mint', icon: '🌲', name: 'Pinecone', sub: 'Vector DB · ANN · cosine' },
  { color: 'color-yellow', icon: '✨', name: 'Top-K', sub: 'Ranked matches · ms latency' },
];