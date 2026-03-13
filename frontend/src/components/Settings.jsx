// src/components/Settings.jsx
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useGlobalDB } from '../context/GlobalDBContext';
import './Settings.css';

export default function Settings({
  session, API_BASE_URL,
  pineconeKey,      setPineconeKey,
  cloudinarySecret, setCloudinarySecret,
  onNavigate, onAvatarUpdate, onAccountDeleted,
}) {
  const { isPersonalMode, clearPersonalKeys } = useGlobalDB();

  /* ── Key fields ──────────────────────────────────────────── */
  const [isSaving,       setIsSaving]       = useState(false);
  const [showPinecone,   setShowPinecone]   = useState(false);
  const [showCloudinary, setShowCloudinary] = useState(false);
  const [savedMsg,       setSavedMsg]       = useState('');

  /* ── Avatar ──────────────────────────────────────────────── */
  const [avatarPreview,  setAvatarPreview]  = useState(null);
  const [avatarFile,     setAvatarFile]     = useState(null);
  const [savedAvatarUrl, setSavedAvatarUrl] = useState(null);
  const [avatarMsg,      setAvatarMsg]      = useState('');
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const avatarInputRef = useRef(null);

  /* ── Danger zone ─────────────────────────────────────────── */
  const [resetConfirm,  setResetConfirm]  = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [isResetting,   setIsResetting]   = useState(false);
  const [isDeleting,    setIsDeleting]    = useState(false);
  const [dangerMsg,     setDangerMsg]     = useState('');

  /* ── Load saved avatar on mount ──────────────────────────── */
  useEffect(() => {
    if (!session) return;
    supabase.from('user_settings').select('avatar_url').eq('user_id', session.user.id).single()
      .then(({ data }) => { if (data?.avatar_url) setSavedAvatarUrl(data.avatar_url); });
  }, [session?.user?.id]);

  const currentAvatar = avatarPreview
    || savedAvatarUrl
    || session?.user?.user_metadata?.avatar_url
    || `https://ui-avatars.com/api/?name=${encodeURIComponent(session?.user?.email || 'U')}&background=c9f63c&color=18110a&bold=true&size=128`;

  /* ── Save API keys ───────────────────────────────────────── */
  const handleSave = async () => {
    if (!session) return;
    setIsSaving(true); setSavedMsg('');
    try {
      const fd = new FormData();
      fd.append('pinecone_key',   pineconeKey);
      fd.append('cloudinary_url', cloudinarySecret);
      const verifyRes = await fetch(`${API_BASE_URL}/api/verify-keys`, { method: 'POST', body: fd });
      if (!verifyRes.ok) {
        const e = await verifyRes.json();
        throw new Error(e.detail || 'Keys verification failed. Please check your API keys.');
      }
      const { error } = await supabase.from('user_settings').upsert({
        user_id:          session.user.id,
        pinecone_key:     pineconeKey,
        cloudinary_secret: cloudinarySecret,
        updated_at:       new Date(),
      });
      if (error) throw error;
      setSavedMsg('✅ Keys verified and indexes are ready!');
    } catch (err) {
      setSavedMsg('❌ ' + err.message);
    }
    setIsSaving(false);
  };

  /* ── Avatar: pick file ───────────────────────────────────── */
  const handleAvatarPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  /* ── Avatar: save to Supabase bucket ────────────────────── */
  const handleSaveAvatar = async () => {
    if (!session || !avatarFile) return;
    setIsSavingAvatar(true); setAvatarMsg('');
    try {
      const ext  = avatarFile.name.split('.').pop();
      const path = `${session.user.id}/avatar.${ext}`;

      // Delete old avatar files first
      const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
      if (existing?.length) {
        await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
      }

      // Upload new
      const { error: upErr } = await supabase.storage
        .from('avatars').upload(path, avatarFile, { upsert: true, contentType: avatarFile.type });
      if (upErr) throw new Error('Upload failed: ' + upErr.message);

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      const newUrl = urlData.publicUrl + `?t=${Date.now()}`;

      await supabase.from('user_settings').upsert({ user_id: session.user.id, avatar_url: newUrl, updated_at: new Date() });

      setSavedAvatarUrl(newUrl);
      setAvatarFile(null);
      setAvatarPreview(null);
      onAvatarUpdate?.(newUrl);
      setAvatarMsg('✅ Avatar saved!');
    } catch (err) {
      setAvatarMsg('❌ ' + err.message);
    }
    setIsSavingAvatar(false);
  };

  /* ── Avatar: remove (back to Google default) ─────────────── */
  const handleRemoveAvatar = async () => {
    if (!session) return;
    setIsSavingAvatar(true); setAvatarMsg('');
    try {
      const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
      if (existing?.length) {
        await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
      }
      await supabase.from('user_settings').upsert({ user_id: session.user.id, avatar_url: null, updated_at: new Date() });
      setSavedAvatarUrl(null); setAvatarFile(null); setAvatarPreview(null);
      onAvatarUpdate?.(null);
      setAvatarMsg('✅ Avatar removed. Using Google photo.');
    } catch (err) {
      setAvatarMsg('❌ ' + err.message);
    }
    setIsSavingAvatar(false);
  };

  /* ── Reset database ──────────────────────────────────────── */
  const handleReset = async () => {
    if (resetConfirm !== 'RESET') return;
    setIsResetting(true); setDangerMsg('');
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Reset failed.'); }
      await clearPersonalKeys();
      setResetConfirm('');
      setDangerMsg('✅ Database reset. All data wiped. Please re-configure keys in Settings.');
    } catch (err) {
      setDangerMsg('❌ ' + err.message);
    }
    setIsResetting(false);
  };

  /* ── Delete account ──────────────────────────────────────── */
  const handleDelete = async () => {
    if (deleteConfirm !== 'DELETE') return;
    setIsDeleting(true); setDangerMsg('');
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('user_id',             session.user.id);
      const res = await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Delete failed.'); }

      // Remove avatar from Supabase storage
      const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
      if (existing?.length) {
        await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
      }
      // Wipe user_settings row entirely
      await supabase.from('user_settings').delete().eq('user_id', session.user.id);
      await clearPersonalKeys();
      await supabase.auth.signOut();
      onAccountDeleted?.();
    } catch (err) {
      setDangerMsg('❌ ' + err.message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="center-wrap page-fade">
      <div className="center-card">
        <div className="glass-card">

          {/* ── Header ── */}
          <div style={{marginBottom:'32px'}}>
            <span className="section-eyebrow">// configuration</span>
            <h2 className="section-h2">Developer <span>Settings</span></h2>
            <p className="section-sub">Manage your profile, API keys, and account data.</p>
          </div>

          {/* ── User info row ── */}
          {session && (
            <div className="settings-user-row">
              <img
                className="settings-avatar"
                src={currentAvatar}
                alt="avatar"
              />
              <div>
                <div className="settings-user-name">{session.user.user_metadata?.full_name || session.user.email}</div>
                <div className="settings-user-email">{session.user.email}</div>
              </div>
            </div>
          )}

          {/* ── Avatar section ── */}
          <div className="settings-avatar-section">
            <label className="field-label">Profile Photo</label>
            <div className="settings-avatar-row">
              <img className="settings-avatar-preview" src={currentAvatar} alt="preview" />
              <div className="settings-avatar-btns">
                <button className="settings-avatar-pick-btn" onClick={() => avatarInputRef.current?.click()}>
                  {avatarFile ? '📷 Change Selection' : '📷 Choose Photo'}
                </button>
                {(savedAvatarUrl || avatarPreview) && (
                  <button className="settings-avatar-remove-btn" onClick={handleRemoveAvatar} disabled={isSavingAvatar}>
                    Use Google Default
                  </button>
                )}
                <input ref={avatarInputRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleAvatarPick} />
              </div>
            </div>
            {avatarFile && (
              <button className="btn-primary" style={{marginTop:'12px'}} onClick={handleSaveAvatar} disabled={isSavingAvatar}>
                {isSavingAvatar ? '⏳ Saving…' : '💾 Save Avatar'}
              </button>
            )}
            {avatarMsg && (
              <div className={`settings-msg ${avatarMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'10px'}}>
                {avatarMsg}
              </div>
            )}
          </div>

          <div className="settings-divider" />

          {/* ── Pinecone key ── */}
          <div className="settings-field">
            <div className="field-label-row">
              <label className="field-label">Pinecone API Key</label>
              <a className="settings-link" href="https://app.pinecone.io/" target="_blank" rel="noreferrer">Get API Key ↗</a>
            </div>
            <div className="field-password-wrap">
              <input
                type={showPinecone ? 'text' : 'password'}
                className="field-input"
                placeholder="pcsk_..."
                value={pineconeKey}
                onChange={(e) => setPineconeKey(e.target.value)}
                style={{paddingRight:'44px'}}
              />
              <button type="button" className="field-eye-btn" onClick={() => setShowPinecone(s => !s)}>
                {showPinecone ? '👁️' : '🙈'}
              </button>
            </div>
            <p className="settings-hint">Your Pinecone serverless API key for vector storage and ANN queries.</p>
          </div>

          {/* ── Cloudinary key ── */}
          <div className="settings-field">
            <div className="field-label-row">
              <label className="field-label">Cloudinary Environment URL</label>
              <a className="settings-link" href="https://cloudinary.com/console" target="_blank" rel="noreferrer">Get API URL ↗</a>
            </div>
            <div className="field-password-wrap">
              <input
                type={showCloudinary ? 'text' : 'password'}
                className="field-input"
                placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME"
                value={cloudinarySecret}
                onChange={(e) => setCloudinarySecret(e.target.value)}
                style={{paddingRight:'44px'}}
              />
              <button type="button" className="field-eye-btn" onClick={() => setShowCloudinary(s => !s)}>
                {showCloudinary ? '👁️' : '🙈'}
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

          {/* ── Danger Zone ── */}
          {isPersonalMode && (
            <>
              <div className="settings-divider" style={{marginTop:'32px'}} />
              <div style={{marginTop:'24px'}}>
                <span className="section-eyebrow" style={{color:'var(--coral)'}}>// danger zone</span>

                {/* Reset */}
                <div className="danger-section">
                  <div className="danger-section-head">
                    <span className="danger-icon">🔄</span>
                    <div>
                      <p className="danger-title">Reset Database</p>
                      <p className="danger-desc">Wipes all Cloudinary images, all Pinecone vectors, and clears your saved API keys. Type <strong>RESET</strong> to confirm.</p>
                    </div>
                  </div>
                  <div className="danger-row">
                    <input className="danger-input" placeholder="Type RESET" value={resetConfirm} onChange={e => setResetConfirm(e.target.value)} />
                    <button className="danger-btn reset-btn" disabled={resetConfirm !== 'RESET' || isResetting} onClick={handleReset}>
                      {isResetting ? '⏳ Resetting…' : '🔄 Reset'}
                    </button>
                  </div>
                </div>

                {/* Delete */}
                <div className="danger-section" style={{marginTop:'16px'}}>
                  <div className="danger-section-head">
                    <span className="danger-icon">💀</span>
                    <div>
                      <p className="danger-title">Delete Account Data</p>
                      <p className="danger-desc">Permanently deletes all images, vectors, avatar, and profile data. You will be signed out and start fresh next login. Type <strong>DELETE</strong> to confirm.</p>
                    </div>
                  </div>
                  <div className="danger-row">
                    <input className="danger-input" placeholder="Type DELETE" value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} />
                    <button className="danger-btn delete-btn" disabled={deleteConfirm !== 'DELETE' || isDeleting} onClick={handleDelete}>
                      {isDeleting ? '⏳ Deleting…' : '💀 Delete'}
                    </button>
                  </div>
                </div>

                {dangerMsg && (
                  <div className={`settings-msg ${dangerMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'16px'}}>
                    {dangerMsg}
                  </div>
                )}
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}