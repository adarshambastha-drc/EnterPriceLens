// src/components/pages/Docs/sections/SearchSection.jsx
import React from 'react';
import { Step, Callout } from '../DocsComponents';

export function SearchSection({ onNavigate }) {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(42,132,255,0.12),rgba(124,92,255,0.1))'}}>
        <span className="doc-panel-emoji">🔍</span>
        <div><h2 className="doc-panel-title">How to Search</h2><p className="doc-panel-subtitle">Find visually similar images using AI embeddings</p></div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">Enterprise Lens uses a <strong>Two-Lane AI Architecture</strong> — Object Lane (SigLIP + DINOv2 · 1536-D) for all images and a Face Lane (SCRFD-10GF + ArcFace-R100 + AdaFace IR-50 · 1024-D) for people. Every search queries Pinecone's vector index for nearest-neighbour matches.</Callout>
        <h3 className="doc-section-h3">Step-by-step</h3>
        <Step num="1" title="Open the Search page">Click <strong>🔍 Search</strong> in the navbar.</Step>
        <Step num="2" title="Upload a query image">Drag and drop any image onto the drop zone, or click to browse. This is your <em>reference image</em> — the AI will find images similar to this one.</Step>
        <Step num="3" title="Adjust the Similarity Threshold">The slider controls the minimum match score (0–100%). Higher = stricter, fewer results. Lower = more lenient, more results. Default is <strong>70%</strong> — a good starting point. Try <strong>50–60%</strong> if you're getting no results.</Step>
        <Step num="4" title="Enable Facial Recognition (optional)">Only turn this on if your query image contains a face and you want identity-based matches. It's slower but much more accurate for people.</Step>
        <Step num="5" title="Hit Execute Search">Click <strong>🔍 Execute Search</strong>. Results appear as a grid with match scores. Click any result to open the full-size lightbox. Hover a result to reveal the <strong>⬇ Download</strong> button.</Step>
        <Callout type="tip">If you get zero results, first lower the threshold. If still nothing, make sure the query image style/content matches what's in your database.</Callout>
        <div className="doc-cta-row"><button className="doc-cta-btn" onClick={() => onNavigate?.('search')}>Go to Search →</button></div>
      </div>
    </div>
  );
}