// src/components/pages/Docs/sections/LoginSection.jsx
import React from 'react';
import { Step, Callout } from '../DocsComponents';

export function LoginSection({ onNavigate }) {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(255,85,51,0.1),rgba(255,213,0,0.1))'}}>
        <span className="doc-panel-emoji">🔐</span>
        <div><h2 className="doc-panel-title">Login &amp; PRO Benefits</h2><p className="doc-panel-subtitle">Why sign in and what you unlock</p></div>
      </div>
      <div className="doc-panel-body">
        <div className="doc-compare-grid">
          <div className="doc-compare-card guest"><div className="doc-compare-badge">👤 Guest</div><ul className="doc-compare-list"><li>✅ Search the shared demo database</li><li>✅ Upload to the public shared index</li><li>✅ Browse the blog</li><li>❌ No private database</li><li>❌ Uploads visible to everyone</li><li>❌ No file management</li><li>❌ No custom Cloudinary</li></ul></div>
          <div className="doc-compare-card pro"><div className="doc-compare-badge">⭐ PRO (Signed In)</div><ul className="doc-compare-list"><li>✅ Everything in Guest</li><li>✅ <strong>Your own private Pinecone index</strong></li><li>✅ <strong>Your own private Cloudinary storage</strong></li><li>✅ Toggle between guest &amp; personal DB</li><li>✅ Browse &amp; manage your files</li><li>✅ Delete images &amp; vectors</li><li>✅ Reset your entire database</li></ul></div>
        </div>
        <h3 className="doc-section-h3">How to sign in</h3>
        <Step num="1" title="Click Sign in →">Found in the top-right of the navbar. A modal will appear.</Step>
        <Step num="2" title="Continue with Google">Click the Google button. You'll be redirected to Google's OAuth flow — approve access and you'll be returned to Enterprise Lens, now logged in.</Step>
        <Step num="3" title="Add your credentials">Go to <strong>⚙️ Settings → Configuration</strong> and enter your Pinecone API key and Cloudinary URL. Once saved, you'll be in PRO mode with your own private database.</Step>
        <Callout type="tip">You can still use the app without adding credentials — you'll just be searching the shared guest database until you configure your own.</Callout>
      </div>
    </div>
  );
}