// src/components/Settings.jsx
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useGlobalDB } from '../context/GlobalDBContext';
import './Settings.css';
import { useLogger, logPageVisit } from '../hooks/useLogger';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, onNavigate, onAvatarUpdate, onAccountDeleted }) {
  const [activeTab, setActiveTab] = useState('profile');
  const { isPersonalMode, refreshPersonalKeys, clearPersonalKeys } = useGlobalDB();
  const { logEvent } = useLogger(session, isPersonalMode, 'settings');
  React.useEffect(() => { logPageVisit('settings', session?.user?.id, isPersonalMode, {}, session); }, []);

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
              onClick={() => { setActiveTab(t.id); logEvent('settings.tab_switched', { tab: t.id }); }}>
              <span className="stab-icon">{t.icon}</span>
              <span className="stab-label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="settings-tab-content">
          {activeTab === 'profile' && <ProfileTab session={session} onAvatarUpdate={onAvatarUpdate} />}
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
              refreshPersonalKeys={refreshPersonalKeys}
              clearPersonalKeys={clearPersonalKeys}
              onNavigate={onNavigate}
              onAccountDeleted={onAccountDeleted}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ TAB 1 — PROFILE ═══════════════
   FIXES:
   - Avatar uploads to Supabase 'avatars' bucket on Save (not on file pick)
   - Old avatar files deleted before new upload
   - onAvatarUpdate() syncs the navbar avatar in App.jsx instantly
   - display_name + avatar_url loaded from user_settings on mount
*/
function ProfileTab({ session, onAvatarUpdate }) {
  const [displayName,    setDisplayName]    = useState('');
  const [isSaving,       setIsSaving]       = useState(false);
  const [msg,            setMsg]            = useState('');
  const [avatarPreview,  setAvatarPreview]  = useState(null);
  const [savedAvatarUrl, setSavedAvatarUrl] = useState(null);
  const [pendingFile,    setPendingFile]    = useState(null);
  const fileRef = useRef(null);

  // Load saved display name + avatar from user_settings on mount
  useEffect(() => {
    if (!session) return;
    supabase.from('user_settings').select('display_name, avatar_url').eq('user_id', session.user.id).single()
      .then(({ data }) => {
        setDisplayName(data?.display_name || session.user.user_metadata?.full_name || '');
        if (data?.avatar_url) setSavedAvatarUrl(data.avatar_url);
      });
  }, [session?.user?.id]);

  const currentAvatar = avatarPreview
    || savedAvatarUrl
    || session?.user?.user_metadata?.avatar_url
    || `https://ui-avatars.com/api/?name=${encodeURIComponent(session?.user?.email || 'U')}&background=c9f63c&color=18110a&bold=true&size=128`;

  // Pick file — show preview immediately, upload only when Save is clicked
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setPendingFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setIsSaving(true); setMsg('');
    try {
      let newAvatarUrl = savedAvatarUrl;

      if (pendingFile) {
        const ext  = pendingFile.name.split('.').pop();
        const path = `${session.user.id}/avatar.${ext}`;
        // Delete all existing avatar files before uploading (handles extension changes)
        const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
        if (existing?.length) {
          await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
        }
        const { error: upErr } = await supabase.storage
          .from('avatars').upload(path, pendingFile, { upsert: true, contentType: pendingFile.type });
        if (upErr) throw new Error('Avatar upload failed: ' + upErr.message);
        const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
        newAvatarUrl = urlData.publicUrl + '?t=' + Date.now(); // cache-bust
      }

      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id, display_name: displayName,
        avatar_url: newAvatarUrl, updated_at: new Date(),
      });
      if (error) throw error;

      setSavedAvatarUrl(newAvatarUrl);
      setPendingFile(null); setAvatarPreview(null);
      onAvatarUpdate?.(newAvatarUrl); // sync navbar instantly
      logEvent('settings.profile_saved', { had_custom_avatar: !!pendingFile, display_name_length: displayName.length });
      setMsg('✅ Profile updated successfully!');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsSaving(false);
  };

  const handleRemoveAvatar = async () => {
    try {
      const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
      if (existing?.length) {
        await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
      }
      await supabase.from('user_settings').upsert({ user_id: session.user.id, avatar_url: null, updated_at: new Date() });
      setSavedAvatarUrl(null); setPendingFile(null); setAvatarPreview(null);
      onAvatarUpdate?.(null);
      logEvent('settings.avatar_removed');
      setMsg('✅ Avatar removed. Using Google photo.');
    } catch (err) { setMsg('❌ ' + err.message); }
  };

  return (
    <div className="tab-panel">
      <div className="profile-avatar-section">
        <div className="profile-avatar-wrap">
          <img src={currentAvatar} alt="Avatar" className="profile-avatar-img" />
          <button className="profile-avatar-edit" onClick={() => fileRef.current?.click()} title="Change photo">📷</button>
          <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleAvatarChange} />
        </div>
        <div className="profile-avatar-info">
          <p className="profile-avatar-hint">
            {pendingFile ? `Selected: ${pendingFile.name} — click Save Profile to upload.` : 'Click the camera icon to upload a new photo.'}
          </p>
          <p className="profile-avatar-email">{session?.user?.email}</p>
          {savedAvatarUrl && !pendingFile && (
            <button className="profile-avatar-remove-btn" onClick={handleRemoveAvatar}>Use Google Default</button>
          )}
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

/* ═══════════════ TAB 2 — CONFIGURATION ═══════════════ */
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
    if (!pine) { setMsg('❌ Pinecone API Key cannot be empty.'); return; }
    if (!cld)  { setMsg('❌ Cloudinary Environment URL cannot be empty.'); return; }
    if (!cld.startsWith('cloudinary://')) {
      setMsg('❌ Cloudinary URL must start with  cloudinary://KEY:SECRET@CLOUD_NAME'); return;
    }
    setIsSaving(true);
    try {
      const fd = new FormData();
      fd.append('pinecone_key',   pine);
      fd.append('cloudinary_url', cld);
      const res = await fetch(`${API_BASE_URL}/api/verify-keys`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Verification failed — check both keys.'); }
      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id, pinecone_key: pine, cloudinary_secret: cld, updated_at: new Date(),
      });
      if (error) throw error;
      setPineconeKey(pine); setCloudinarySecret(cld);
      await refreshPersonalKeys();
      logEvent('settings.keys_saved', { indexes_mode: 'personal' });
      setMsg('✅ Keys verified and saved! Your indexes are ready. Switch to Personal mode via the navbar toggle.');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsSaving(false);
  };

  const handleResetKeys = async () => {
    if (!session) return;
    if (!window.confirm('Clear your saved API keys and return to Guest mode?')) return;
    setIsClearing(true); setMsg('');
    try {
      await supabase.from('user_settings').upsert({ user_id: session.user.id, pinecone_key: '', cloudinary_secret: '', updated_at: new Date() });
      setPineconeKey(''); setCloudinarySecret('');
      setLocalPine(''); setLocalCld('');
      await refreshPersonalKeys();
      logEvent('settings.keys_reset');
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
      <div className="settings-field">
        <div className="field-label-row">
          <label className="field-label">Pinecone API Key</label>
          <a className="settings-link" href="https://app.pinecone.io/" target="_blank" rel="noreferrer">Get key ↗</a>
        </div>
        <div className="field-password-wrap">
          <input type={showPinecone ? 'text' : 'password'} className="field-input" placeholder="pcsk_..."
            value={localPine} onChange={e => { setLocalPine(e.target.value); setMsg(''); }}
            style={{paddingRight:'44px'}} autoComplete="off" />
          <button type="button" className="field-eye-btn" onClick={() => setShowPinecone(s => !s)}>
            {showPinecone ? '👁️' : '🙈'}
          </button>
        </div>
        <p className="settings-hint">Two indexes are auto-created: <code className="settings-code">enterprise-faces</code> (512-D) and <code className="settings-code">enterprise-objects</code> (1536-D).</p>
      </div>
      <div className="settings-field">
        <div className="field-label-row">
          <label className="field-label">Cloudinary Environment URL</label>
          <a className="settings-link" href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer">Sign up free ↗</a>
        </div>
        <div className="field-password-wrap">
          <input type={showCloudinary ? 'text' : 'password'} className="field-input" placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME"
            value={localCld} onChange={e => { setLocalCld(e.target.value); setMsg(''); }}
            style={{paddingRight:'44px'}} autoComplete="off" />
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

/* ═══════════════ TAB 3 — DANGER ZONE ═══════════════ */
function DangerTab({ session, API_BASE_URL, pineconeKey, cloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, clearPersonalKeys, onNavigate, onAccountDeleted }) {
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
    logEvent('settings.reset_database_attempt');
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Reset failed.'); }
      logEvent('settings.reset_database_complete');
      await clearPersonalKeys(); // clears Supabase keys + switches to Guest mode
      setConfirmReset('');
      setResetMsg('✅ Database wiped and empty indexes recreated. Keys cleared — re-configure in Configuration tab.');
    } catch (err) { setResetMsg('❌ ' + err.message); }
    setIsResetting(false);
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') return;
    setIsDeleting(true); setDeleteMsg('');
    logEvent('settings.delete_account_attempt');
    try {
      if (hasOwnKeys) {
        const fd = new FormData();
        fd.append('user_pinecone_key',   pineconeKey);
        fd.append('user_cloudinary_url', cloudinarySecret);
        fd.append('user_id', session.user.id);
        const res = await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd });
        if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Data deletion failed.'); }
      }
      // Remove avatar from Supabase storage
      const { data: avatarFiles } = await supabase.storage.from('avatars').list(session.user.id);
      if (avatarFiles?.length) {
        await supabase.storage.from('avatars').remove(avatarFiles.map(f => `${session.user.id}/${f.name}`));
      }
      // Wipe user_settings row entirely — next login shows fresh welcome toast
      await supabase.from('user_settings').delete().eq('user_id', session.user.id);
      setPineconeKey(''); setCloudinarySecret('');
      await refreshPersonalKeys();
      await supabase.auth.signOut();
      onAccountDeleted?.();
    } catch (err) {
      setDeleteMsg('⚠️ ' + err.message + ' — signing you out anyway…');
      setTimeout(async () => {
        setPineconeKey(''); setCloudinarySecret('');
        await supabase.auth.signOut(); onAccountDeleted?.();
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