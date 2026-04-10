// src/features/docs/components/PineconeSection.jsx
import React from 'react';
import { Step, Callout } from './SharedUI';

export default function PineconeSection() {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(40,232,158,0.12),rgba(201,246,60,0.08))'}}>
        <span className="doc-panel-emoji">🌲</span>
        <div><h2 className="doc-panel-title">Set Up Pinecone</h2><p className="doc-panel-subtitle">Your private vector database for AI search</p></div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">Pinecone stores the AI embeddings (vectors) of your images. When you search, Pinecone finds the nearest vectors.</Callout>
        <h3 className="doc-section-h3">Create a free account</h3>
        
        <Step num="1" title="Sign up for Pinecone">Go to <a className="doc-link" href="https://www.pinecone.io/" target="_blank" rel="noreferrer">pinecone.io</a> and create a free account.</Step>
        <Step num="2" title="Create two indexes">
          <p>Enterprise Lens needs <strong>two separate indexes</strong> — one for face embeddings, one for object embeddings:</p>
          <div className="doc-index-table">
            <div className="doc-index-row header"><span>Index Name</span><span>Dimensions</span><span>Metric</span></div>
            <div className="doc-index-row"><span><code>enterprise-faces</code></span><span>1024</span><span>cosine</span></div>
            <div className="doc-index-row"><span><code>enterprise-objects</code></span><span>1536</span><span>cosine</span></div>
          </div>
          <p style={{marginTop:10}}>In your dashboard click <strong>Create Index</strong>, set the name, dimensions, and metric exactly as above.</p>
        </Step>
        <Step num="3" title="Get your API Key">In the dashboard go to <strong>API Keys</strong> (left sidebar). Copy your default API key — it starts with <code>pcsk_</code>.</Step>
        <Step num="4" title="Paste it into Enterprise Lens Settings">Go to <strong>⚙️ Settings → Configuration → Pinecone API Key</strong> and paste the key.</Step>

        <Callout type="warning">Make sure both index names are <strong>exactly</strong> <code>enterprise-faces</code> and <code>enterprise-objects</code>.</Callout>
      </div>
    </div>
  );
}