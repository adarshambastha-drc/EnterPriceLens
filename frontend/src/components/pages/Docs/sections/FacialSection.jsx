// src/components/pages/Docs/sections/FacialSection.jsx
import React from 'react';
import { Callout } from '../DocsComponents';

export function FacialSection() {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(255,106,176,0.12),rgba(124,92,255,0.1))'}}>
        <span className="doc-panel-emoji">👤</span>
        <div><h2 className="doc-panel-title">Facial Recognition</h2><p className="doc-panel-subtitle">What it is, when to use it, and why it's slow</p></div>
      </div>
      <div className="doc-panel-body">
        <h3 className="doc-section-h3">What is the Facial Recognition checkbox?</h3>
        <p className="doc-body-text">Enterprise Lens has a <strong>Two-Lane AI Architecture</strong>. The checkbox activates the <strong>Face Lane</strong> which runs in addition to the standard Object Lane:</p>
        <div className="doc-lane-grid">
          <div className="doc-lane-card object-lane"><div className="doc-lane-icon">🎯</div><div className="doc-lane-label">Object Lane</div><div className="doc-lane-desc">Always runs. Uses <strong>SigLIP + DINOv2</strong> to understand visual content, style, colour, and composition. Good for all images.</div><div className="doc-lane-badge always">Always ON</div></div>
          <div className="doc-lane-card face-lane"><div className="doc-lane-icon">👤</div><div className="doc-lane-label">Face Lane</div><div className="doc-lane-desc">Optional. Uses <strong>SCRFD-10GF + ArcFace-R100 + AdaFace IR-50</strong> — detects faces at 1280px, fuses two 512-D embeddings into a 1024-D identity vector.</div><div className="doc-lane-badge optional">Optional (slow)</div></div>
        </div>
        <h3 className="doc-section-h3">When should I enable it?</h3>
        <div className="doc-when-grid">
          <div className="doc-when-card yes"><div className="doc-when-head">✅ Enable it when…</div><ul className="doc-compare-list"><li>Your database contains <strong>photos of people</strong></li><li>You want to search by <strong>face identity</strong></li><li>You're building an <strong>employee directory</strong> or portrait database</li><li>You're searching for a <strong>specific person</strong> across many photos</li></ul></div>
          <div className="doc-when-card no"><div className="doc-when-head">❌ Keep it OFF when…</div><ul className="doc-compare-list"><li>Your database has <strong>no people</strong> (wildlife, objects, landscapes)</li><li>You want <strong>faster search</strong></li><li>You're doing <strong>style or object</strong> similarity search</li><li>Speed matters more than face-level accuracy</li></ul></div>
        </div>
        <h3 className="doc-section-h3">Why is it slow?</h3>
        <p className="doc-body-text">The backend is hosted on a <strong>Hugging Face Space (free tier)</strong> — a CPU-only machine. Running SCRFD-10GF detection + ArcFace-R100 + AdaFace IR-50 fusion on top of the standard SigLIP + DINOv2 pipeline roughly <strong>triples to quintuples</strong> inference time per image on CPU.</p>
        <Callout type="tip">Build separate databases — one with face recognition enabled for people photos, one without for everything else. Then use the DB toggle to switch between them during search.</Callout>
      </div>
    </div>
  );
}