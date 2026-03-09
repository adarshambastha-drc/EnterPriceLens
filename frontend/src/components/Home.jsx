import React from 'react';
import './Home.css';
export default function Home() {
  return (
    <div className="home-view animate-fade-in">
      <div className="home-hero glass-panel">
        <div className="hero-badge">System Overview</div>
        <h1 className="hero-title">Next-Gen Visual Search Engine</h1>
        <p className="hero-desc">
          Enterprise Lens utilizes a state-of-the-art <strong>Two-Lane AI Architecture</strong> to process massive image datasets. 
          By separating human biometrics from object semantics, it achieves unparalleled precision in reverse image search.
        </p>

        <div className="arch-diagram-container">
          <div className="arch-node node-input"><div className="node-icon">🖼️</div><span>Input Image</span></div>
          <div className="flow-line flow-1"><div className="data-packet"></div></div>
          <div className="arch-node node-router"><div className="node-icon">🧠</div><span>Smart Router</span><div className="router-pulse"></div></div>
          <div className="flow-line flow-top"><div className="data-packet packet-pink"></div></div>
          <div className="flow-line flow-bottom"><div className="data-packet packet-blue"></div></div>
          <div className="arch-node node-face"><div className="node-icon">👤</div><span>Face Lane</span><small>GhostFaceNet (512-D)</small></div>
          <div className="arch-node node-object"><div className="node-icon">🎯</div><span>Object Lane</span><small>SigLIP + DINOv2</small></div>
          <div className="flow-line flow-top-out"><div className="data-packet packet-pink"></div></div>
          <div className="flow-line flow-bottom-out"><div className="data-packet packet-blue"></div></div>
          <div className="arch-node node-db"><div className="node-icon">🗄️</div><span>FAISS Vector DB</span><small>Instant Retrieval</small></div>
        </div>
      </div>

      <div className="capabilities-section">
        <h2 className="tech-title">System Capabilities</h2>
        <div className="capabilities-grid">
          <div className="cap-card current-cap glass-panel">
            <div className="cap-icon">✅</div>
            <h3>Currently Excels At</h3>
            <p>Highly accurate semantic retrieval for <strong>Animals, Scenery, Furniture, and general Objects</strong>.</p>
          </div>
          <div className="cap-card future-cap glass-panel">
            <div className="cap-icon">🚀</div>
            <h3>Next Generation (Coming Soon)</h3>
            <p>We are actively developing improvements to <strong>Human Facial Recognition</strong> and integrating Llama 3.2 Vision.</p>
          </div>
        </div>
      </div>

      <div className="tech-stack-section">
        <h2 className="tech-title">Powered By</h2>
        <div className="tech-grid">
          <div className="tech-card glass-panel">
            <div className="tech-logos">
              <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" />
              <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" alt="FastAPI" />
            </div>
            <h3>FastAPI & React</h3>
            <p>Lightning-fast async Python backend paired with a modern React SPA frontend.</p>
          </div>
          <div className="tech-card glass-panel">
            <div className="tech-logos">
              <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg" alt="PyTorch" />
            </div>
            <h3>PyTorch (CUDA)</h3>
            <p>Hardware-accelerated deep learning tensors dynamically batched on GPU.</p>
          </div>
          <div className="tech-card glass-panel">
            <div className="tech-logos">
              <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg" alt="Python" />
            </div>
            <h3>GhostFaceNet</h3>
            <p>State-of-the-art biometric facial extraction with RetinaFace alignment.</p>
          </div>
          <div className="tech-card glass-panel">
            <div className="tech-logos">
                <span className="text-logo">FAISS</span>
            </div>
            <h3>SigLIP & FAISS</h3>
            <p>Google's visual models merged with Meta's billion-scale similarity search.</p>
          </div>
        </div>
      </div>

      <footer className="app-footer">
        <p>Designed & Engineered by <span className="author-name">Adarsh</span></p>
      </footer>
    </div>
  );
}