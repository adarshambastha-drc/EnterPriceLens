// src/components/pages/Docs/sections/UploadSection.jsx
import React from 'react';
import { Step, Callout, Code } from '../DocsComponents';

export function UploadSection({ onNavigate }) {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(201,246,60,0.15),rgba(40,232,158,0.1))'}}>
        <span className="doc-panel-emoji">☁️</span>
        <div><h2 className="doc-panel-title">How to Upload Images</h2><p className="doc-panel-subtitle">Vectorize your image collection into the database</p></div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info"><strong>Guest users</strong> upload into the shared public database. <strong>PRO users</strong> (signed in with their own credentials) upload into their private Pinecone + Cloudinary space.</Callout>
        <h3 className="doc-section-h3">Step-by-step</h3>
        <Step num="1" title="Open the Upload page">Click <strong>☁️ Upload</strong> in the navbar. You'll see a two-column layout — folder settings on the left, the drop zone on the right.</Step>
        <Step num="2" title="Name or pick your folder">Type a new folder name (e.g. <em>wildlife-2025</em> or <em>team-photos</em>) in the text field. If you've uploaded before, your existing Cloudinary folders appear in the dropdown — just pick one to add more images to it.</Step>
        <Step num="3" title="Add your images">Drag and drop image files or entire folders directly onto the drop zone, or click it to browse your device. Supported formats: <strong>jpg · png · webp</strong>. You'll see a preview stack and a count of staged images appear.</Step>
        <Step num="4" title="Decide on Facial Recognition">The <strong>Enable Facial Recognition</strong> toggle is <strong>OFF by default</strong> — keep it that way unless your images contain people you want to search by face. Enabling it runs the Face Recognition Lane (SCRFD-10GF + ArcFace-R100 + AdaFace IR-50) per image and can slow uploads by 3–5× on CPU.</Step>
        <Step num="5" title="Hit Upload">Click <strong>☁️ Process &amp; Upload</strong>. A progress bar shows each image being vectorized. When done you'll get a success notification and your folders list refreshes.</Step>
        <Callout type="tip">Batch large uploads folder by folder — the backend processes one image at a time so smaller batches give you faster feedback.</Callout>
        <div className="doc-cta-row"><button className="doc-cta-btn" onClick={() => onNavigate?.('upload')}>Go to Upload →</button></div>
      </div>
    </div>
  );
}