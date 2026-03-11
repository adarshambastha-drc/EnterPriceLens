// src/components/Settings.jsx
import React, { useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useGlobalDB } from '../context/GlobalDBContext';
import './Settings.css';


export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, onNavigate }) {
  const [activeTab, setActiveTab] = useState('profile');
  const { refreshPersonalKeys } = useGlobalDB();

  return (
    <div className="settings-page page-fade">
      <div className="settings-header">
        <div className="settings-header-inner">
          <span className="section-eyebrow">// account</span>
          <h2 className="section-h2">Settings <span>&amp; Config</span></h2>
          <p className="section-sub">Manage your profile, API credentials, and database operations.</p>
        </div>
      </div>

      <div className="settings-body">
        {/* ── Tab bar ──────────────────────────────────────── */}
        <div className="settings-tab-bar">
          {[
            { id: 'profile',   icon: '👤', label: 'Profile'       },
            { id: 'config',    icon: '⚙️',  label: 'Configuration' },
            { id: 'danger',    icon: '🔥', label: 'Danger Zone'   },
          ].map(t => (
            <button
              key={t.id}
              className={`settings-tab-btn${activeTab === t.id ? ' active' : ''}${t.id === 'danger' ? ' danger' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <span className="stab-icon">{t.icon}</span>
              <span className="stab-label">{t.label}</span>
            </button>
          ))}
        </div>

        {/* ── Tab content ──────────────────────────────────── */}
        <div className="settings-tab-content">
          {activeTab === 'profile'  && <ProfileTab   session={session} />}
          {activeTab === 'config'   && <ConfigTab    session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} refreshPersonalKeys={refreshPersonalKeys} onNavigate={onNavigate} />}
          {activeTab === 'danger'   && <DangerTab    session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} onNavigate={onNavigate} />}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB 1 — PROFILE
═══════════════════════════════════════════════════════════════ */
function ProfileTab({ session }) {
  const [displayName, setDisplayName] = useState(session?.user?.user_metadata?.full_name || '');
  const [avatarUrl,   setAvatarUrl]   = useState(session?.user?.user_metadata?.avatar_url || '');
  const [isSaving,    setIsSaving]    = useState(false);
  const [msg,         setMsg]         = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileRef = useRef(null);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));

    // Upload to Supabase Storage
    const ext  = file.name.split('.').pop();
    const path = `${session.user.id}/avatar.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true });
    if (upErr) { setMsg('❌ Avatar upload failed: ' + upErr.message); return; }

    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    setAvatarUrl(publicUrl);
  };

  const handleSave = async () => {
    setIsSaving(true); setMsg('');
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name:  displayName,
          avatar_url: avatarUrl,
        }
      });
      if (error) throw error;

      // Also save to user_settings for easy access
      await supabase.from('user_settings').upsert({
        user_id:      session.user.id,
        display_name: displayName,
        avatar_url:   avatarUrl,
        updated_at:   new Date(),
      });

      setMsg('✅ Profile updated successfully!');
    } catch (err) {
      setMsg('❌ ' + err.message);
    }
    setIsSaving(false);
  };

  const currentAvatar = avatarPreview || avatarUrl
    || `https://ui-avatars.com/api/?name=${encodeURIComponent(session?.user?.email || 'U')}&background=c9f63c&color=18110a&bold=true&size=128`;

  return (
    <div className="tab-panel">
      <div className="profile-avatar-section">
        <div className="profile-avatar-wrap">
          <img src={currentAvatar} alt="Avatar" className="profile-avatar-img" />
          <button className="profile-avatar-edit" onClick={() => fileRef.current?.click()} title="Change photo">
            📷
          </button>
          <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleAvatarChange} />
        </div>
        <div className="profile-avatar-info">
          <p className="profile-avatar-hint">Click the camera icon to upload a new photo.</p>
          <p className="profile-avatar-email">{session?.user?.email}</p>
        </div>
      </div>

      <div className="settings-field">
        <label className="field-label">Display Name</label>
        <input
          type="text"
          className="field-input"
          placeholder="Your name"
          value={displayName}
          onChange={e => setDisplayName(e.target.value)}
        />
      </div>

      <div className="settings-field">
        <label className="field-label">Email</label>
        <input
          type="text"
          className="field-input"
          value={session?.user?.email || ''}
          disabled
          style={{opacity:0.6, cursor:'not-allowed'}}
        />
        <p className="settings-hint">Email is managed via your Google account and cannot be changed here.</p>
      </div>

      {msg && (
        <div className={`settings-msg ${msg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>
          {msg}
        </div>
      )}

      <button className="btn-primary" onClick={handleSave} disabled={isSaving}>
        {isSaving ? '⏳ Saving…' : '💾 Save Profile'}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB 2 — CONFIGURATION
═══════════════════════════════════════════════════════════════ */
function ConfigTab({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, refreshPersonalKeys, onNavigate }) {
  const [isSaving,       setIsSaving]       = useState(false);
  const [showPinecone,   setShowPinecone]   = useState(false);
  const [showCloudinary, setShowCloudinary] = useState(false);
  const [savedMsg,       setSavedMsg]       = useState('');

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
      await refreshPersonalKeys();
      setSavedMsg('✅ Keys verified and indexes are ready!');
    } catch (err) {
      setSavedMsg('❌ ' + err.message);
    }
    setIsSaving(false);
  };

  return (
    <div className="tab-panel">

      {/* Guide callout */}
      <div className="config-guide-banner">
        <span className="cgb-icon">📖</span>
        <div>
          <p className="cgb-title">Need help setting up?</p>
          <p className="cgb-sub">Check out the <button className="cgb-link" onClick={() => onNavigate?.('docs')}>Setup Guide →</button></p>
        </div>
      </div>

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

      {/* Cloudinary signup hint */}
      <div className="config-signup-row">
        <span>Don't have a Cloudinary account?</span>
        <a href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer" className="settings-link">
          Sign up free ↗
        </a>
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
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB 3 — DANGER ZONE
═══════════════════════════════════════════════════════════════ */
function DangerTab({ session, API_BASE_URL, pineconeKey, cloudinarySecret, onNavigate }) {
  const [confirmReset,  setConfirmReset]  = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [isResetting,   setIsResetting]   = useState(false);
  const [isDeleting,    setIsDeleting]    = useState(false);
  const [resetMsg,      setResetMsg]      = useState('');
  const [deleteMsg,     setDeleteMsg]     = useState('');

  // Check if user is in personal mode (has own keys)
  const hasOwnKeys = !!(pineconeKey && cloudinarySecret);

  const handleReset = async () => {
    if (confirmReset !== 'RESET') return;
    if (!hasOwnKeys) {
      setResetMsg('❌ You can only reset your own database. Switch to Personal DB mode in Settings → Configuration first.');
      return;
    }
    setIsResetting(true); setResetMsg('');
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Reset failed.'); }
      // Clear Supabase folder ownership records too
      await supabase.from('user_folders').delete().eq('user_id', session.user.id);
      setResetMsg('✅ Database wiped and recreated as empty. All vectors and images deleted.');
      setConfirmReset('');
    } catch (err) {
      setResetMsg('❌ ' + err.message);
    }
    setIsResetting(false);
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') return;
    if (!hasOwnKeys) {
      setDeleteMsg('❌ Please add your API keys in Configuration tab first so we can wipe your data before deleting.');
      return;
    }
    setIsDeleting(true); setDeleteMsg('');
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('user_id', session.user.id);
      const res = await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Deletion failed.'); }
      // Sign out after deletion
      await supabase.auth.signOut();
      onNavigate?.('home');
    } catch (err) {
      setDeleteMsg('❌ ' + err.message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="tab-panel">

      {/* Warning banner */}
      <div className="danger-banner">
        <span className="danger-banner-icon">⚠️</span>
        <div>
          <p className="danger-banner-title">Irreversible Actions Ahead</p>
          <p className="danger-banner-sub">These operations permanently delete data. There is no undo. Proceed with full awareness, Prabhu.</p>
        </div>
      </div>

      {/* Personal DB only notice */}
      {!hasOwnKeys && (
        <div className="danger-nokeys-notice">
          <p>🔒 Danger Zone operations only work on <strong>your personal database</strong>.</p>
          <p>Add your Pinecone and Cloudinary keys in the <button className="cgb-link" onClick={() => {}}>Configuration tab</button> first.</p>
        </div>
      )}

      {/* ── Reset Database ──────────────────────────────────── */}
      <div className={`danger-card${!hasOwnKeys ? ' disabled-card' : ''}`}>
        <div className="danger-card-header">
          <span className="danger-card-icon">🗑️</span>
          <div>
            <h3 className="danger-card-title">Reset Database</h3>
            <p className="danger-card-sub">Deletes ALL vectors from Pinecone and ALL images from Cloudinary, then recreates empty indexes. Your account remains active.</p>
          </div>
        </div>
        <div className="danger-confirm-row">
          <input
            type="text"
            className="field-input danger-input"
            placeholder='Type "RESET" to confirm'
            value={confirmReset}
            onChange={e => setConfirmReset(e.target.value)}
            disabled={!hasOwnKeys || isResetting}
          />
          <button
            className="danger-btn reset-btn"
            onClick={handleReset}
            disabled={confirmReset !== 'RESET' || !hasOwnKeys || isResetting}
          >
            {isResetting ? '⏳ Wiping…' : '🗑️ Reset Database'}
          </button>
        </div>
        {resetMsg && (
          <div className={`settings-msg ${resetMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'12px'}}>
            {resetMsg}
          </div>
        )}
      </div>

      {/* ── Delete Account ──────────────────────────────────── */}
      <div className={`danger-card delete-card${!hasOwnKeys ? ' disabled-card' : ''}`}>
        <div className="danger-card-header">
          <span className="danger-card-icon">💀</span>
          <div>
            <h3 className="danger-card-title">Delete Account</h3>
            <p className="danger-card-sub">Wipes your Pinecone vectors, Cloudinary images, Supabase settings, and deletes your account permanently. This cannot be undone.</p>
          </div>
        </div>
        <div className="danger-confirm-row">
          <input
            type="text"
            className="field-input danger-input"
            placeholder='Type "DELETE" to confirm'
            value={confirmDelete}
            onChange={e => setConfirmDelete(e.target.value)}
            disabled={!hasOwnKeys || isDeleting}
          />
          <button
            className="danger-btn delete-btn"
            onClick={handleDeleteAccount}
            disabled={confirmDelete !== 'DELETE' || !hasOwnKeys || isDeleting}
          >
            {isDeleting ? '⏳ Deleting everything…' : '💀 Delete My Account'}
          </button>
        </div>
        {deleteMsg && (
          <div className={`settings-msg ${deleteMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'12px'}}>
            {deleteMsg}
          </div>
        )}
      </div>
    </div>
  );
}