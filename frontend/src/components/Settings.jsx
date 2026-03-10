import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret }) {
  const [isSaving,        setIsSaving]       = useState(false);
  const [showPinecone,    setShowPinecone]    = useState(false);
  const [showCloudinary,  setShowCloudinary]  = useState(false);
  const [savedMsg,        setSavedMsg]        = useState('');

  const handleSave = async () => {
    if (!session) return;
    setIsSaving(true); setSavedMsg('');
    try {
      const fd = new FormData();
      fd.append("pinecone_key", pineconeKey);
      fd.append("cloudinary_url", cloudinarySecret);
      const verifyRes = await fetch(`${API_BASE_URL}/api/verify-keys`, { method:"POST", body:fd });
      if (!verifyRes.ok) {
        const e = await verifyRes.json();
        throw new Error(e.detail || "Keys verification failed. Please check your API keys.");
      }
      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id,
        pinecone_key: pineconeKey,
        cloudinary_secret: cloudinarySecret,
        updated_at: new Date()
      });
      if (error) throw error;
      setSavedMsg('✅ Keys verified and indexes are ready!');
    } catch (err) {
      setSavedMsg('❌ ' + err.message);
    }
    setIsSaving(false);
  };

  return (
    <div className="center-wrap page-fade">
      <div className="center-card">
        <div className="glass-card">
          {/* Header */}
          <div style={{marginBottom:'32px'}}>
            <span className="section-eyebrow">// configuration</span>
            <h2 className="section-h2">Developer <span>Settings</span></h2>
            <p className="section-sub">Override system defaults with your own cloud credentials. Your keys are stored securely and never shared.</p>
          </div>

          {/* User info */}
          {session && (
            <div className="settings-user-row">
              <img
                className="settings-avatar"
                src={session.user.user_metadata?.avatar_url
                  || `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64`}
                alt="avatar"
              />
              <div>
                <div className="settings-user-name">{session.user.user_metadata?.full_name || session.user.email}</div>
                <div className="settings-user-email">{session.user.email}</div>
              </div>
            </div>
          )}

          <div className="settings-divider" />

          {/* Pinecone */}
          <div className="settings-field">
            <div className="field-label-row">
              <label className="field-label">Pinecone API Key</label>
              <a className="settings-link" href="https://app.pinecone.io/" target="_blank" rel="noreferrer">Get API Key ↗</a>
            </div>
            <div className="field-password-wrap">
              <input
                type={showPinecone ? "text" : "password"}
                className="field-input"
                placeholder="pc_sk_..."
                value={pineconeKey}
                onChange={(e) => setPineconeKey(e.target.value)}
                style={{paddingRight:'44px'}}
              />
              <button type="button" className="field-eye-btn" onClick={() => setShowPinecone(s=>!s)}>
                {showPinecone ? "👁️" : "🙈"}
              </button>
            </div>
            <p className="settings-hint">Your Pinecone serverless API key for vector storage and ANN queries.</p>
          </div>

          {/* Cloudinary */}
          <div className="settings-field">
            <div className="field-label-row">
              <label className="field-label">Cloudinary Environment URL</label>
              <a className="settings-link" href="https://cloudinary.com/console" target="_blank" rel="noreferrer">Get API URL ↗</a>
            </div>
            <div className="field-password-wrap">
              <input
                type={showCloudinary ? "text" : "password"}
                className="field-input"
                placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME"
                value={cloudinarySecret}
                onChange={(e) => setCloudinarySecret(e.target.value)}
                style={{paddingRight:'44px'}}
              />
              <button type="button" className="field-eye-btn" onClick={() => setShowCloudinary(s=>!s)}>
                {showCloudinary ? "👁️" : "🙈"}
              </button>
            </div>
            <p className="settings-hint">Your Cloudinary environment URL for CDN image storage and delivery.</p>
          </div>

          {savedMsg && (
            <div className={`settings-msg ${savedMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>
              {savedMsg}
            </div>
          )}

          <button className="btn-primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? '⏳ Verifying Keys & Building Indexes…' : '🔑 Verify & Save Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}