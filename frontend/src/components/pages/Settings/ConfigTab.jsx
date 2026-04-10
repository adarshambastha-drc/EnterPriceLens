// src/components/pages/Settings/ConfigTab.jsx
import React, { useState } from 'react';
import { supabase } from '@/supabaseClient';
import { useGlobalDB } from '@/context/GlobalDBContext';
import { apiVerifyKeys } from '@/utils/api';

export function ConfigTab({ session, API_BASE_URL, savedPineconeKey, savedCloudinarySecret, setPineconeKey, setCloudinarySecret, onNavigate, logEvent, showToast }) {
  const { refreshPersonalKeys } = useGlobalDB();
  const [localPine, setLocalPine] = useState(savedPineconeKey || '');
  const [localCld, setLocalCld] = useState(savedCloudinarySecret || '');
  const [showPinecone, setShowPinecone] = useState(false);
  const [showCloudinary, setShowCloudinary] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [msg, setMsg] = useState('');

  const hasExistingKeys = !!(savedPineconeKey && savedCloudinarySecret);

  const handleSave = async () => {
    const pine = localPine.trim();
    const cld = localCld.trim();
    if (!pine) { showToast('Pinecone API Key cannot be empty.', 'error'); return; }
    if (!cld) { showToast('Cloudinary Environment URL cannot be empty.', 'error'); return; }
    if (!cld.startsWith('cloudinary://')) { showToast('Cloudinary URL must start with cloudinary://KEY:SECRET@CLOUD_NAME', 'error'); return; }
    setIsSaving(true);
    setMsg('');
    try {
      await apiVerifyKeys(pine, cld);
      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id, pinecone_key: pine, cloudinary_secret: cld, updated_at: new Date(),
      });
      if (error) throw error;
      setPineconeKey(pine);
      setCloudinarySecret(cld);
      await refreshPersonalKeys();
      logEvent('settings.keys_saved', { indexes_mode: 'personal' });
      showToast('✅ Keys verified and saved! Your indexes are ready.', 'success');
    } catch (err) {
      setMsg('❌ ' + err.message);
      showToast(err.message, 'error');
    }
    setIsSaving(false);
  };

  const handleResetKeys = async () => {
    if (!window.confirm('Clear your saved API keys and return to Guest mode?')) return;
    setIsClearing(true);
    try {
      await supabase.from('user_settings').upsert({ user_id: session.user.id, pinecone_key: '', cloudinary_secret: '', updated_at: new Date() });
      setPineconeKey('');
      setCloudinarySecret('');
      setLocalPine('');
      setLocalCld('');
      await refreshPersonalKeys();
      logEvent('settings.keys_reset');
      showToast('✅ Keys cleared. You are now in Guest mode.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
    setIsClearing(false);
  };

  return (
    <div className="tab-panel">
      <div className="config-guide-banner">
        <span className="cgb-icon">📖</span>
        <div>
          <p className="cgb-title">Need help?</p>
          <p className="cgb-sub"><button className="cgb-link" onClick={() => onNavigate?.('docs')}>Open Setup Guide →</button></p>
        </div>
      </div>
      <div className="settings-field">
        <div className="field-label-row"><label className="field-label">Pinecone API Key</label><a className="settings-link" href="https://app.pinecone.io/" target="_blank" rel="noreferrer">Get key ↗</a></div>
        <div className="field-password-wrap">
          <input type={showPinecone ? 'text' : 'password'} className="field-input" placeholder="pcsk_..." value={localPine} onChange={e => { setLocalPine(e.target.value); setMsg(''); }} style={{paddingRight:'44px'}} autoComplete="off" />
          <button type="button" className="field-eye-btn" onClick={() => setShowPinecone(s => !s)}>{showPinecone ? '👁️' : '🙈'}</button>
        </div>
        <p className="settings-hint">Two indexes are auto-created: <code className="settings-code">enterprise-faces</code> (1024-D) and <code className="settings-code">enterprise-objects</code> (1536-D).</p>
      </div>
      <div className="settings-field">
        <div className="field-label-row"><label className="field-label">Cloudinary Environment URL</label><a className="settings-link" href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer">Sign up free ↗</a></div>
        <div className="field-password-wrap">
          <input type={showCloudinary ? 'text' : 'password'} className="field-input" placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME" value={localCld} onChange={e => { setLocalCld(e.target.value); setMsg(''); }} style={{paddingRight:'44px'}} autoComplete="off" />
          <button type="button" className="field-eye-btn" onClick={() => setShowCloudinary(s => !s)}>{showCloudinary ? '👁️' : '🙈'}</button>
        </div>
        <p className="settings-hint">Format: <code className="settings-code">cloudinary://KEY:SECRET@CLOUD</code> — find in your <a href="https://cloudinary.com/console" target="_blank" rel="noreferrer" className="settings-link">Dashboard ↗</a></p>
      </div>
      {msg && <div className={`settings-msg ${msg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>{msg}</div>}
      <div className="config-action-row">
        <button className="btn-primary" onClick={handleSave} disabled={isSaving || isClearing}>{isSaving ? '⏳ Verifying & Saving…' : '🔑 Verify & Save Keys'}</button>
        {hasExistingKeys && (
          <button className="config-reset-keys-btn" onClick={handleResetKeys} disabled={isSaving || isClearing}>{isClearing ? '⏳ Clearing…' : '🔄 Reset Keys'}</button>
        )}
      </div>
    </div>
  );
}