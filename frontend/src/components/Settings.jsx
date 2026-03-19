// src/components/Settings.jsx
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useGlobalDB } from '../context/GlobalDBContext';
import './Settings.css';
import { useLogger, logPageVisit } from '../hooks/useLogger';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, onNavigate, onAvatarUpdate, onAccountDeleted }) {
  const [activeTab, setActiveTab] = useState('profile');
  const { refreshPersonalKeys, clearPersonalKeys, hasPersonalKeys } = useGlobalDB();
  const isPersonalMode = hasPersonalKeys; // alias — isPersonalMode removed, use hasPersonalKeys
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
          {activeTab === 'profile' && <ProfileTab session={session} onAvatarUpdate={onAvatarUpdate} logEvent={logEvent} />}
          {activeTab === 'config'  && (
            <ConfigTab
              session={session} API_BASE_URL={API_BASE_URL}
              savedPineconeKey={pineconeKey} savedCloudinarySecret={cloudinarySecret}
              setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret}
              refreshPersonalKeys={refreshPersonalKeys} isPersonalMode={isPersonalMode}
              onNavigate={onNavigate}
              logEvent={logEvent}
            />
          )}
          {activeTab === 'danger' && (
            <DangerTab
              session={session}
              API_BASE_URL={API_BASE_URL}
              setPineconeKey={setPineconeKey}
              setCloudinarySecret={setCloudinarySecret}
              clearPersonalKeys={clearPersonalKeys}
              onNavigate={onNavigate}
              onAccountDeleted={onAccountDeleted}
              logEvent={logEvent}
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
function ProfileTab({ session, onAvatarUpdate, logEvent }) {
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
function ConfigTab({ session, API_BASE_URL, savedPineconeKey, savedCloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, isPersonalMode, onNavigate, logEvent }) {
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
        <p className="settings-hint">Two indexes are auto-created: <code className="settings-code">enterprise-faces</code> (1024-D · ArcFace+AdaFace) and <code className="settings-code">enterprise-objects</code> (1536-D · SigLIP+DINOv2).</p>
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
function DangerTab({ session, API_BASE_URL, setPineconeKey, setCloudinarySecret, clearPersonalKeys, onNavigate, onAccountDeleted, logEvent }) {
  // Always use personal keys directly from context — not from App state props
  // App state props can be empty if mode was switched; context always has the real keys
  const { personalPinecone, personalCloudinary } = useGlobalDB();
  const pineconeKey      = personalPinecone;
  const cloudinarySecret = personalCloudinary;
  const [confirmReset,  setConfirmReset]  = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [isResetting,   setIsResetting]   = useState(false);
  const [isDeleting,    setIsDeleting]    = useState(false);
  const [resetMsg,      setResetMsg]      = useState('');
  const [deleteMsg,     setDeleteMsg]     = useState('');
  const [resetStep,     setResetStep]     = useState(''); // progress feedback
  const [deleteStep,    setDeleteStep]    = useState(''); // progress feedback

  const hasOwnKeys = !!(pineconeKey && pineconeKey.trim() && cloudinarySecret && cloudinarySecret.trim());

  // Debug log — remove after confirming fix
  React.useEffect(() => {
    console.log('[DangerTab] keys:', {
      hasPinecone: !!pineconeKey,
      hasCloudinary: !!cloudinarySecret,
      hasOwnKeys,
    });
  }, [pineconeKey, cloudinarySecret]);

  // ── RESET DATABASE ─────────────────────────────────────────────
  // Purpose: wipe ALL Pinecone vectors + ALL Cloudinary images
  //          Clear API credentials from Supabase → user goes Guest mode
  //          Account (email/profile/avatar) stays intact
  const handleReset = async () => {
    if (confirmReset !== 'RESET' || !hasOwnKeys) return;
    setIsResetting(true); setResetMsg(''); setResetStep('Contacting backend…');
    logEvent('settings.reset_database_attempt');
    try {
      // Step 1 — wipe Pinecone + Cloudinary via backend
      setResetStep('Wiping Cloudinary images and Pinecone vectors…');
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('user_id',             session?.user?.id || '');
      const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
      if (!res.ok) {
        let msg = 'Reset failed.';
        try { const e = await res.json(); msg = e.detail || msg; } catch {}
        throw new Error(msg);
      }

      // Step 2 — credentials stay intact (user keeps Pinecone + Cloudinary keys)
      // Only the DATA is wiped — indexes recreated empty — account unchanged
      setResetStep('Finalising…');
      setConfirmReset(''); setResetStep('');
      logEvent('settings.reset_database_complete');
      setResetMsg('✅ All images and vectors wiped. Empty indexes recreated. Your API credentials and account are unchanged — you can start uploading fresh images immediately.');
    } catch (err) {
      setResetStep('');
      setResetMsg('❌ ' + err.message);
    }
    setIsResetting(false);
  };

  // ── DELETE ACCOUNT ─────────────────────────────────────────────
  // Purpose: FULL wipe — everything gone:
  //   1. Pinecone vectors (both indexes)
  //   2. Cloudinary images + folders
  //   3. Supabase avatars bucket files
  //   4. Supabase user_settings row (credentials, display name, avatar_url, is_admin)
  //   5. Supabase app_logs for this user (optional privacy)
  //   6. Sign out → next login = fresh welcome, Google Drive re-permission needed
  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') return;
    setIsDeleting(true); setDeleteMsg(''); setDeleteStep('Starting deletion…');
    logEvent('settings.delete_account_attempt');
    const userId = session?.user?.id;

    try {
      // Step 1 — wipe Pinecone + Cloudinary
      // If user has own keys → wipe their data
      // If no keys → skip backend (nothing to wipe), go straight to Supabase cleanup
      if (hasOwnKeys) {
        setDeleteStep('Wiping Cloudinary images and Pinecone vectors…');
        const fd = new FormData();
        fd.append('user_pinecone_key',   pineconeKey);
        fd.append('user_cloudinary_url', cloudinarySecret);
        fd.append('user_id',             userId || '');
        try {
          const res = await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd });
          if (!res.ok) {
            const e = await res.json().catch(() => ({}));
            console.warn('Backend delete warning:', e.detail || res.status);
            // Non-fatal — continue with Supabase cleanup regardless
          }
        } catch (fetchErr) {
          console.warn('Backend delete failed (non-fatal):', fetchErr.message);
          // Continue — we must still clean Supabase even if backend unreachable
        }
      } else {
        setDeleteStep('No vector data to wipe — proceeding to account cleanup…');
      }

      // Step 2 — remove avatar from Supabase Storage avatars bucket
      setDeleteStep('Removing profile photo…');
      try {
        const { data: avatarFiles } = await supabase.storage
          .from('avatars')
          .list(userId);
        if (avatarFiles?.length) {
          await supabase.storage
            .from('avatars')
            .remove(avatarFiles.map(f => `${userId}/${f.name}`));
        }
      } catch (avatarErr) {
        console.warn('Avatar cleanup failed (non-critical):', avatarErr.message);
      }

      // Step 3 — delete app_logs for this user (privacy wipe)
      setDeleteStep('Clearing activity logs…');
      try {
        await supabase.from('app_logs').delete().eq('user_id', userId);
      } catch (logErr) {
        console.warn('Log cleanup failed (non-critical):', logErr.message);
      }

      // Step 4 — DELETE entire user_settings row
      // This removes: pinecone_key, cloudinary_secret, display_name,
      // avatar_url, is_admin — everything tied to this user
      setDeleteStep('Removing account data from database…');
      const { error: delErr } = await supabase
        .from('user_settings')
        .delete()
        .eq('user_id', userId);
      if (delErr) throw new Error('Failed to delete account data: ' + delErr.message);

      // Step 5 — clear frontend state
      setPineconeKey(''); setCloudinarySecret('');

      // Step 6 — sign out globally + clear all local session data
      // scope:'global' revokes all sessions across devices
      // provider_token (Google OAuth) is cleared so Drive needs re-permission
      setDeleteStep('Signing out…');

      // Clear any locally cached provider tokens
      try {
        localStorage.removeItem('supabase.auth.token');
        // Clear all supabase keys from localStorage
        Object.keys(localStorage)
          .filter(k => k.startsWith('sb-') || k.includes('supabase'))
          .forEach(k => localStorage.removeItem(k));
      } catch (e) { console.warn('localStorage clear failed:', e); }

      await supabase.auth.signOut({ scope: 'global' });

      // Notify parent to clear saved avatar + navigate home
      onAccountDeleted?.();

    } catch (err) {
      setDeleteStep('');
      setDeleteMsg('⚠️ ' + err.message + ' — signing out anyway…');
      // Always sign out even on partial failure
      setTimeout(async () => {
        setPineconeKey(''); setCloudinarySecret('');
        try { Object.keys(localStorage).filter(k=>k.startsWith('sb-')||k.includes('supabase')).forEach(k=>localStorage.removeItem(k)); } catch(e){}
        await supabase.auth.signOut({ scope: 'global' });
        onAccountDeleted?.();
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
              Deletes ALL vectors from Pinecone and ALL images from Cloudinary, then recreates empty indexes. Clears your saved API keys — you move to Guest mode until you re-add credentials. Account and profile stay intact.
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
            {isResetting && resetStep && (
              <div className="danger-progress">
                <span className="danger-spinner" /> {resetStep}
              </div>
            )}
            {resetMsg && (
              <div className={`settings-msg ${resetMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'12px'}}>
                {resetMsg}
                {resetMsg.includes('shared demo') && (
                  <span style={{display:'block',marginTop:'6px',fontSize:'12px',opacity:0.8}}>
                    Keys loaded — Pinecone: {pineconeKey ? '✅' : '❌ missing'} | Cloudinary: {cloudinarySecret ? '✅' : '❌ missing'}
                  </span>
                )}
              </div>
            )}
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
              Permanently wipes everything: Pinecone vectors, Cloudinary images, profile photo, display name, API credentials, and activity logs. Signs you out — next login requires Google re-authorisation. Cannot be undone.
            </p>
          </div>
        </div>
        <div className="danger-confirm-row">
          <input type="text" className="field-input danger-input" placeholder='Type "DELETE" to confirm'
            value={confirmDelete} onChange={e => setConfirmDelete(e.target.value)} disabled={isDeleting} />
          <button className="danger-btn delete-btn" onClick={handleDeleteAccount} disabled={confirmDelete !== 'DELETE' || isDeleting}>
            {isDeleting ? '⏳ Deleting…' : '💀 Delete Everything'}
          </button>
        </div>
        {isDeleting && deleteStep && (
          <div className="danger-progress">
            <span className="danger-spinner" /> {deleteStep}
          </div>
        )}
        {deleteMsg && <div className="settings-msg settings-msg-err" style={{marginTop:'12px'}}>{deleteMsg}</div>}
      </div>
    </div>
  );
}