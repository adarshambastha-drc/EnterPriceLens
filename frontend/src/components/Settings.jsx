// src/components/Settings.jsx
import React, { useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useGlobalDB } from '../context/GlobalDBContext';
import './Settings.css';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, onNavigate }) {
  const [activeTab, setActiveTab] = useState('profile');
  const { isPersonalMode, refreshPersonalKeys } = useGlobalDB();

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
        <div className="settings-tab-bar">
          {[
            { id: 'profile', icon: '👤', label: 'Profile'       },
            { id: 'config',  icon: '⚙️',  label: 'Configuration' },
            { id: 'danger',  icon: '🔥', label: 'Danger Zone'   },
          ].map(t => (
            <button key={t.id}
              className={`settings-tab-btn${activeTab === t.id ? ' active' : ''}${t.id === 'danger' ? ' danger' : ''}`}
              onClick={() => setActiveTab(t.id)}>
              <span className="stab-icon">{t.icon}</span>
              <span className="stab-label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="settings-tab-content">
          {activeTab === 'profile' && <ProfileTab session={session} />}
          {activeTab === 'config'  && (
            <ConfigTab
              session={session} API_BASE_URL={API_BASE_URL}
              savedPineconeKey={pineconeKey} savedCloudinarySecret={cloudinarySecret}
              setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret}
              refreshPersonalKeys={refreshPersonalKeys} isPersonalMode={isPersonalMode}
              onNavigate={onNavigate}
            />
          )}
          {activeTab === 'danger' && (
            <DangerTab
              session={session} API_BASE_URL={API_BASE_URL}
              pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret}
              setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret}
              refreshPersonalKeys={refreshPersonalKeys} onNavigate={onNavigate}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ TAB 1 — PROFILE ═══════════════ */
function ProfileTab({ session }) {
  const [displayName,   setDisplayName]   = useState(session?.user?.user_metadata?.full_name || '');
  const [avatarUrl,     setAvatarUrl]     = useState(session?.user?.user_metadata?.avatar_url || '');
  const [isSaving,      setIsSaving]      = useState(false);
  const [msg,           setMsg]           = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const fileRef = useRef(null);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    const path = `${session.user.id}/avatar.${file.name.split('.').pop()}`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (upErr) { setMsg('❌ Avatar upload failed: ' + upErr.message); return; }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    setAvatarUrl(publicUrl);
  };

  const handleSave = async () => {
    setIsSaving(true); setMsg('');
    try {
      const { error } = await supabase.auth.updateUser({ data: { full_name: displayName, avatar_url: avatarUrl } });
      if (error) throw error;
      await supabase.from('user_settings').upsert({ user_id: session.user.id, display_name: displayName, avatar_url: avatarUrl, updated_at: new Date() });
      setMsg('✅ Profile updated successfully!');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsSaving(false);
  };

  const currentAvatar = avatarPreview || avatarUrl
    || `https://ui-avatars.com/api/?name=${encodeURIComponent(session?.user?.email || 'U')}&background=c9f63c&color=18110a&bold=true&size=128`;

  return (
    <div className="tab-panel">
      <div className="profile-avatar-section">
        <div className="profile-avatar-wrap">
          <img src={currentAvatar} alt="Avatar" className="profile-avatar-img" />
          <button className="profile-avatar-edit" onClick={() => fileRef.current?.click()} title="Change photo">📷</button>
          <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleAvatarChange} />
        </div>
        <div className="profile-avatar-info">
          <p className="profile-avatar-hint">Click the camera icon to upload a new photo.</p>
          <p className="profile-avatar-email">{session?.user?.email}</p>
        </div>
      </div>
      <div className="settings-field">
        <label className="field-label">Display Name</label>
        <input type="text" className="field-input" placeholder="Your name" value={displayName} onChange={e => setDisplayName(e.target.value)} />
      </div>
      <div className="settings-field">
        <label className="field-label">Email</label>
        <input type="text" className="field-input" value={session?.user?.email || ''} disabled style={{opacity:0.6,cursor:'not-allowed'}} />
        <p className="settings-hint">Managed via your Google account.</p>
      </div>
      {msg && <div className={`settings-msg ${msg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>{msg}</div>}
      <button className="btn-primary" onClick={handleSave} disabled={isSaving}>{isSaving ? '⏳ Saving…' : '💾 Save Profile'}</button>
    </div>
  );
}

/* ═══════════════ TAB 2 — CONFIGURATION ═══════════════
   FIXES applied:
   1. LOCAL input state — eye button works for brand-new users regardless of mode
   2. Client-side empty-check + cloudinary:// prefix check before any API call
   3. Supabase upsert ONLY runs after verify-keys returns 200
   4. "Reset Keys" button clears saved credentials back to Guest mode
*/
function ConfigTab({ session, API_BASE_URL, savedPineconeKey, savedCloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, isPersonalMode, onNavigate }) {
  const [localPine,      setLocalPine]      = useState(savedPineconeKey      || '');
  const [localCld,       setLocalCld]       = useState(savedCloudinarySecret || '');
  const [showPinecone,   setShowPinecone]   = useState(false);
  const [showCloudinary, setShowCloudinary] = useState(false);
  const [isSaving,       setIsSaving]       = useState(false);
  const [isClearing,     setIsClearing]     = useState(false);
  const [msg,            setMsg]            = useState('');

  const hasExistingKeys = !!(savedPineconeKey && savedCloudinarySecret);

  const handleSave = async () => {
    if (!session) return;
    setMsg('');
    const pine = localPine.trim();
    const cld  = localCld.trim();

    // Client-side guards — no API round-trip for obvious mistakes
    if (!pine) { setMsg('❌ Pinecone API Key cannot be empty.'); return; }
    if (!cld)  { setMsg('❌ Cloudinary Environment URL cannot be empty.'); return; }
    if (!cld.startsWith('cloudinary://')) {
      setMsg('❌ Cloudinary URL must start with  cloudinary://KEY:SECRET@CLOUD_NAME'); return;
    }

    setIsSaving(true);
    try {
      // Step 1 — hit backend to verify both keys independently
      const fd = new FormData();
      fd.append('pinecone_key',   pine);
      fd.append('cloudinary_url', cld);
      const res = await fetch(`${API_BASE_URL}/api/verify-keys`, { method: 'POST', body: fd });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.detail || 'Verification failed — check both keys.');
      }

      // Step 2 — only save to Supabase after a confirmed 200
      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id, pinecone_key: pine, cloudinary_secret: cld, updated_at: new Date(),
      });
      if (error) throw error;

      // Step 3 — push into global state so navbar toggle activates
      setPineconeKey(pine);
      setCloudinarySecret(cld);
      await refreshPersonalKeys();
      setMsg('✅ Keys verified and saved! Your indexes are ready. Switch to Personal mode via the navbar toggle.');
    } catch (err) {
      setMsg('❌ ' + err.message);
    }
    setIsSaving(false);
  };

  const handleResetKeys = async () => {
    if (!session) return;
    if (!window.confirm('Clear your saved API keys and return to Guest mode?')) return;
    setIsClearing(true); setMsg('');
    try {
      await supabase.from('user_settings').upsert({
        user_id: session.user.id, pinecone_key: '', cloudinary_secret: '', updated_at: new Date(),
      });
      setPineconeKey(''); setCloudinarySecret('');
      setLocalPine(''); setLocalCld('');
      await refreshPersonalKeys();
      setMsg('✅ Keys cleared. You are now in Guest mode.');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsClearing(false);
  };

  return (
    <div className="tab-panel">
      {!isPersonalMode && (
        <div className="config-guest-notice">
          <span className="cgn-icon">🌍</span>
          <div>
            <p className="cgn-title">You are in Guest Mode</p>
            <p className="cgn-sub">Add your API keys below and click Verify &amp; Save. The navbar toggle unlocks once keys are confirmed.</p>
          </div>
        </div>
      )}
      <div className="config-guide-banner">
        <span className="cgb-icon">📖</span>
        <div>
          <p className="cgb-title">Need help?</p>
          <p className="cgb-sub"><button className="cgb-link" onClick={() => onNavigate?.('docs')}>Open Setup Guide →</button></p>
        </div>
      </div>

      {/* Pinecone */}
      <div className="settings-field">
        <div className="field-label-row">
          <label className="field-label">Pinecone API Key</label>
          <a className="settings-link" href="https://app.pinecone.io/" target="_blank" rel="noreferrer">Get key ↗</a>
        </div>
        <div className="field-password-wrap">
          <input
            type={showPinecone ? 'text' : 'password'}
            className="field-input" placeholder="pcsk_..."
            value={localPine}
            onChange={e => { setLocalPine(e.target.value); setMsg(''); }}
            style={{paddingRight:'44px'}} autoComplete="off"
          />
          <button type="button" className="field-eye-btn" onClick={() => setShowPinecone(s => !s)}>
            {showPinecone ? '👁️' : '🙈'}
          </button>
        </div>
        <p className="settings-hint">Two indexes are auto-created: <code className="settings-code">enterprise-faces</code> (512-D) and <code className="settings-code">enterprise-objects</code> (1536-D).</p>
      </div>

      {/* Cloudinary */}
      <div className="settings-field">
        <div className="field-label-row">
          <label className="field-label">Cloudinary Environment URL</label>
          <a className="settings-link" href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer">Sign up free ↗</a>
        </div>
        <div className="field-password-wrap">
          <input
            type={showCloudinary ? 'text' : 'password'}
            className="field-input" placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME"
            value={localCld}
            onChange={e => { setLocalCld(e.target.value); setMsg(''); }}
            style={{paddingRight:'44px'}} autoComplete="off"
          />
          <button type="button" className="field-eye-btn" onClick={() => setShowCloudinary(s => !s)}>
            {showCloudinary ? '👁️' : '🙈'}
          </button>
        </div>
        <p className="settings-hint">
          Format: <code className="settings-code">cloudinary://KEY:SECRET@CLOUD</code> — find in your{' '}
          <a href="https://cloudinary.com/console" target="_blank" rel="noreferrer" className="settings-link">Dashboard ↗</a>
        </p>
      </div>

      {msg && <div className={`settings-msg ${msg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>{msg}</div>}

      <div className="config-action-row">
        <button className="btn-primary" onClick={handleSave} disabled={isSaving || isClearing}>
          {isSaving ? '⏳ Verifying & Saving…' : '🔑 Verify & Save Keys'}
        </button>
        {hasExistingKeys && (
          <button className="config-reset-keys-btn" onClick={handleResetKeys} disabled={isSaving || isClearing}>
            {isClearing ? '⏳ Clearing…' : '🔄 Reset Keys'}
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══════════════ TAB 3 — DANGER ZONE ═══════════════
   FIXES applied:
   1. NO full-page isPersonalMode lock — both cards always visible
   2. Delete Account works without API keys (just cleans Supabase row)
   3. Reset Database locked only when no keys exist (sensible: nothing to wipe)
*/
function DangerTab({ session, API_BASE_URL, pineconeKey, cloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, onNavigate }) {
  const [confirmReset,  setConfirmReset]  = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [isResetting,   setIsResetting]   = useState(false);
  const [isDeleting,    setIsDeleting]    = useState(false);
  const [resetMsg,      setResetMsg]      = useState('');
  const [deleteMsg,     setDeleteMsg]     = useState('');

  const hasOwnKeys = !!(pineconeKey && cloudinarySecret);

  const handleReset = async () => {
    if (confirmReset !== 'RESET' || !hasOwnKeys) return;
    setIsResetting(true); setResetMsg('');
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Reset failed.'); }
      setResetMsg('✅ Database wiped and empty indexes recreated.');
      setConfirmReset('');
    } catch (err) { setResetMsg('❌ ' + err.message); }
    setIsResetting(false);
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') return;
    setIsDeleting(true); setDeleteMsg('');
    try {
      if (hasOwnKeys) {
        const fd = new FormData();
        fd.append('user_pinecone_key',   pineconeKey);
        fd.append('user_cloudinary_url', cloudinarySecret);
        fd.append('user_id',             session.user.id);
        const res = await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd });
        if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Data deletion failed.'); }
      }
      // Always wipe Supabase row regardless of whether keys were set
      await supabase.from('user_settings').delete().eq('user_id', session.user.id);
      setPineconeKey(''); setCloudinarySecret('');
      await refreshPersonalKeys();
      await supabase.auth.signOut();
      onNavigate?.('home');
    } catch (err) {
      setDeleteMsg('⚠️ ' + err.message + ' — signing you out anyway…');
      setTimeout(async () => {
        setPineconeKey(''); setCloudinarySecret('');
        await supabase.auth.signOut(); onNavigate?.('home');
      }, 2500);
      setIsDeleting(false);
    }
  };

  return (
    <div className="tab-panel">
      <div className="danger-banner">
        <span className="danger-banner-icon">⚠️</span>
        <div>
          <p className="danger-banner-title">Danger Zone — Handle with care</p>
          <p className="danger-banner-sub">All actions below are permanent and cannot be undone.</p>
        </div>
      </div>

      {/* Reset Database */}
      <div className={`danger-card${!hasOwnKeys ? ' danger-card-locked' : ''}`}>
        <div className="danger-card-header">
          <span className="danger-card-icon">🗑️</span>
          <div>
            <h3 className="danger-card-title">Reset Database</h3>
            <p className="danger-card-sub">
              Deletes ALL vectors from Pinecone and ALL images from Cloudinary, then recreates empty indexes. Your account and credentials stay intact.
            </p>
          </div>
        </div>
        {hasOwnKeys ? (
          <>
            <div className="danger-confirm-row">
              <input type="text" className="field-input danger-input" placeholder='Type "RESET" to confirm'
                value={confirmReset} onChange={e => setConfirmReset(e.target.value)} disabled={isResetting} />
              <button className="danger-btn reset-btn" onClick={handleReset} disabled={confirmReset !== 'RESET' || isResetting}>
                {isResetting ? '⏳ Wiping…' : '🗑️ Reset'}
              </button>
            </div>
            {resetMsg && <div className={`settings-msg ${resetMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'12px'}}>{resetMsg}</div>}
          </>
        ) : (
          <div className="danger-no-keys-note">
            ⚠️ Save your own API keys in{' '}
            <button className="cgb-link" onClick={() => onNavigate?.('settings')}>Configuration →</button>
            {' '}first.
          </div>
        )}
      </div>

      {/* Delete Account — always available */}
      <div className="danger-card delete-card">
        <div className="danger-card-header">
          <span className="danger-card-icon">💀</span>
          <div>
            <h3 className="danger-card-title">Delete Account</h3>
            <p className="danger-card-sub">
              Permanently removes your Enterprise Lens account and all saved credentials.
              {hasOwnKeys && ' Also wipes all Pinecone vectors and Cloudinary images.'}
              {' '}Cannot be undone.
            </p>
          </div>
        </div>
        <div className="danger-confirm-row">
          <input type="text" className="field-input danger-input" placeholder='Type "DELETE" to confirm'
            value={confirmDelete} onChange={e => setConfirmDelete(e.target.value)} disabled={isDeleting} />
          <button className="danger-btn delete-btn" onClick={handleDeleteAccount} disabled={confirmDelete !== 'DELETE' || isDeleting}>
            {isDeleting ? '⏳ Deleting…' : '💀 Delete'}
          </button>
        </div>
        {deleteMsg && <div className="settings-msg settings-msg-err" style={{marginTop:'12px'}}>{deleteMsg}</div>}
      </div>
    </div>
  );
}