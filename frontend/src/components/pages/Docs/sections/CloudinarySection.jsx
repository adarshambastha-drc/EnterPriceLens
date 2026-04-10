// src/components/pages/Docs/sections/CloudinarySection.jsx
import React from 'react';
import { Step, Callout, Code } from '../DocsComponents';

export function CloudinarySection() {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(42,132,255,0.1),rgba(40,232,158,0.08))'}}>
        <span className="doc-panel-emoji">🌩️</span>
        <div><h2 className="doc-panel-title">Set Up Cloudinary</h2><p className="doc-panel-subtitle">Your private image storage &amp; CDN</p></div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">Cloudinary stores and serves your images. Enterprise Lens uses it as the CDN for all uploaded images. Each PRO user has their own Cloudinary account so images are completely private.</Callout>
        <h3 className="doc-section-h3">Create a free account</h3>
        <Step num="1" title="Sign up for Cloudinary">Go to <a className="doc-link" href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer">cloudinary.com/users/register_free</a> and create a free account. The free tier gives you <strong>25 GB storage + 25 GB bandwidth/month</strong> — plenty to start.</Step>
        <Step num="2" title="Find your Cloud Name, API Key and API Secret">After signing in, go to your <strong>Cloudinary Dashboard</strong>. At the top you'll see three values: <strong>Cloud Name</strong> — e.g. <em>dxyz1234</em>, <strong>API Key</strong> — a long number, <strong>API Secret</strong> — click the eye icon to reveal it.</Step>
        <Step num="3" title="Build your Cloudinary Environment URL">Combine them into this format: <Code>cloudinary://API_KEY:API_SECRET@CLOUD_NAME</Code><br />Example: <Code>cloudinary://123456789012345:abcDEFghiJKLmno@dxyz1234</Code><Callout type="warning"><strong>Keep this URL private.</strong> It contains your API Secret. Never share it publicly or commit it to Git.</Callout></Step>
        <Step num="4" title="Paste it into Enterprise Lens Settings">Go to <strong>⚙️ Settings → Configuration → Cloudinary Environment URL</strong> and paste the full URL. Hit Save.</Step>
        <Callout type="success">Once saved, all your uploads go to your private Cloudinary account and only you can see them.</Callout>
      </div>
    </div>
  );
}