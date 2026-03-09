import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret }) {
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [showPinecone, setShowPinecone] = useState(false);
  const [showCloudinary, setShowCloudinary] = useState(false);

  const handleSaveConfig = async () => {
    if (!session) return;
    setIsSavingConfig(true);

    try {
      const formData = new FormData();
      formData.append("pinecone_key", pineconeKey);
      formData.append("cloudinary_url", cloudinarySecret);

      const verifyRes = await fetch(`${API_BASE_URL}/api/verify-keys`, { method: "POST", body: formData });
      if (!verifyRes.ok) {
        const errData = await verifyRes.json();
        throw new Error(errData.detail || "Wrong keys! Please check the APIs.");
      }

      const { error } = await supabase.from('user_settings').upsert({ 
        user_id: session.user.id, 
        pinecone_key: pineconeKey, 
        cloudinary_secret: cloudinarySecret,
        updated_at: new Date()
      });

      if (error) throw error;
      alert("✅ Welcome to your private space! Your keys are verified and your vector indexes are ready.");
    } catch (err) {
      alert("❌ " + err.message);
    }
    setIsSavingConfig(false);
  };

  return (
    <div className="upload-view-center animate-fade-in">
      <div className="glass-panel upload-card" style={{textAlign:'left'}}>
        <h2 className="section-title">Developer Settings</h2>
        <p className="section-desc">Override system defaults with your own cloud credentials.</p>
        
        <div className="settings-grid mt-4">
          <div style={{ marginBottom: '20px' }}>
            <label className="input-label" style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
              <span>Pinecone API Key</span>
              <a href="https://app.pinecone.io/" target="_blank" rel="noreferrer" style={{color: 'var(--primary)', fontSize: '0.85rem', textDecoration: 'none'}}>Get API Key ↗</a>
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPinecone ? "text" : "password"} className="text-input" 
                placeholder="pc_sk_..." value={pineconeKey} onChange={(e) => setPineconeKey(e.target.value)}
                style={{ width: '100%', paddingRight: '45px' }} 
              />
              <button type="button" onClick={() => setShowPinecone(!showPinecone)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                {showPinecone ? "👁️" : "🙈"}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label className="input-label" style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
              <span>Cloudinary Environment URL</span>
              <a href="https://cloudinary.com/console" target="_blank" rel="noreferrer" style={{color: 'var(--primary)', fontSize: '0.85rem', textDecoration: 'none'}}>Get API URL ↗</a>
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showCloudinary ? "text" : "password"} className="text-input" 
                placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME" value={cloudinarySecret} onChange={(e) => setCloudinarySecret(e.target.value)}
                style={{ width: '100%', paddingRight: '45px' }} 
              />
              <button type="button" onClick={() => setShowCloudinary(!showCloudinary)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                {showCloudinary ? "👁️" : "🙈"}
              </button>
            </div>
          </div>
        </div>
        
        <button className="btn btn-primary btn-large w-full mt-2" onClick={handleSaveConfig} disabled={isSavingConfig}>
          {isSavingConfig ? "Verifying Keys & Building Indexes..." : "Verify & Save Configuration"}
        </button>
      </div>
    </div>
  );
}