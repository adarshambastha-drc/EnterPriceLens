// src/components/pages/Settings/ProfileTab.jsx
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '@/supabaseClient';

export function ProfileTab({ session, onAvatarUpdate, logEvent, showToast }) {
  const [displayName, setDisplayName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [savedAvatarUrl, setSavedAvatarUrl] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!session) return;
    supabase.from('user_settings').select('display_name, avatar_url').eq('user_id', session.user.id).single()
      .then(({ data }) => {
        setDisplayName(data?.display_name || session.user.user_metadata?.full_name || '');
        if (data?.avatar_url) setSavedAvatarUrl(data.avatar_url);
      });
  }, [session]);

  const currentAvatar = avatarPreview || savedAvatarUrl || session?.user?.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(session?.user?.email || 'U')}&background=c9f63c&color=18110a&bold=true&size=128`;

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setMsg('');
    try {
      let newAvatarUrl = savedAvatarUrl;
      if (pendingFile) {
        const ext = pendingFile.name.split('.').pop();
        const path = `${session.user.id}/avatar.${ext}`;
        const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
        if (existing?.length) await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
        const { error: upErr } = await supabase.storage.from('avatars').upload(path, pendingFile, { upsert: true, contentType: pendingFile.type });
        if (upErr) throw new Error('Avatar upload failed: ' + upErr.message);
        const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
        newAvatarUrl = urlData.publicUrl + '?t=' + Date.now();
      }
      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id, display_name: displayName,
        avatar_url: newAvatarUrl, updated_at: new Date(),
      });
      if (error) throw error;
      setSavedAvatarUrl(newAvatarUrl);
      setPendingFile(null);
      setAvatarPreview(null);
      onAvatarUpdate?.(newAvatarUrl);
      logEvent('settings.profile_saved', { had_custom_avatar: !!pendingFile });
      showToast('✅ Profile updated successfully!', 'success');
    } catch (err) {
      setMsg('❌ ' + err.message);
      showToast(err.message, 'error');
    }
    setIsSaving(false);
  };

  const handleRemoveAvatar = async () => {
    try {
      const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
      if (existing?.length) await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
      await supabase.from('user_settings').upsert({ user_id: session.user.id, avatar_url: null, updated_at: new Date() });
      setSavedAvatarUrl(null);
      setPendingFile(null);
      setAvatarPreview(null);
      onAvatarUpdate?.(null);
      logEvent('settings.avatar_removed');
      showToast('✅ Avatar removed. Using Google photo.', 'success');
    } catch (err) {
      setMsg('❌ ' + err.message);
      showToast(err.message, 'error');
    }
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
          <p className="profile-avatar-hint">{pendingFile ? `Selected: ${pendingFile.name} — click Save Profile to upload.` : 'Click the camera icon to upload a new photo.'}</p>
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