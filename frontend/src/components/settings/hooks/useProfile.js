// src/features/settings/hooks/useProfile.js
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../../supabaseClient';

export function useProfile({ session, onAvatarUpdate, onNameUpdate, logEvent }) {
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
  }, [session?.user?.id]);

  const currentAvatar = avatarPreview || savedAvatarUrl || session?.user?.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(session?.user?.email || 'U')}&background=c9f63c&color=18110a&bold=true&size=128`;

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setPendingFile(file); setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setIsSaving(true); setMsg('');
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
      const { error } = await supabase.from('user_settings').upsert({ user_id: session.user.id, display_name: displayName, avatar_url: newAvatarUrl, updated_at: new Date() });
      if (error) throw error;
      setSavedAvatarUrl(newAvatarUrl); setPendingFile(null); setAvatarPreview(null);
      onAvatarUpdate?.(newAvatarUrl);
      onNameUpdate?.(displayName);
      logEvent('settings.profile_saved', { had_custom_avatar: !!pendingFile, display_name_length: displayName.length });
      setMsg('✅ Profile updated successfully!');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsSaving(false);
  };

  const handleRemoveAvatar = async () => {
    try {
      const { data: existing } = await supabase.storage.from('avatars').list(session.user.id);
      if (existing?.length) await supabase.storage.from('avatars').remove(existing.map(f => `${session.user.id}/${f.name}`));
      await supabase.from('user_settings').upsert({ user_id: session.user.id, avatar_url: null, updated_at: new Date() });
      setSavedAvatarUrl(null); setPendingFile(null); setAvatarPreview(null); onAvatarUpdate?.(null);
      logEvent('settings.avatar_removed');
      setMsg('✅ Avatar removed. Using Google photo.');
    } catch (err) { setMsg('❌ ' + err.message); }
  };

  return { state: { displayName, isSaving, msg, pendingFile, currentAvatar, savedAvatarUrl, fileRef }, actions: { setDisplayName, handleAvatarChange, handleSave, handleRemoveAvatar } };
}