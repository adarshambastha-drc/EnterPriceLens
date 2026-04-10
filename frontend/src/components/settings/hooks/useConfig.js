// src/features/settings/hooks/useConfig.js
import { useState } from 'react';
import { supabase } from '../../../supabaseClient';

export function useConfig({ session, API_BASE_URL, savedPineconeKey, savedCloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, logEvent }) {
  const [localPine, setLocalPine] = useState(savedPineconeKey || '');
  const [localCld, setLocalCld] = useState(savedCloudinarySecret || '');
  const [showPinecone, setShowPinecone] = useState(false);
  const [showCloudinary, setShowCloudinary] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [msg, setMsg] = useState('');

  const hasExistingKeys = !!(savedPineconeKey && savedCloudinarySecret);

  const handleSave = async () => {
    if (!session) return;
    setMsg(''); const pine = localPine.trim(); const cld = localCld.trim();
    if (!pine) return setMsg('❌ Pinecone API Key cannot be empty.');
    if (!cld) return setMsg('❌ Cloudinary Environment URL cannot be empty.');
    if (!cld.startsWith('cloudinary://')) return setMsg('❌ Cloudinary URL must start with cloudinary://KEY:SECRET@CLOUD_NAME');
    
    setIsSaving(true);
    try {
      const fd = new FormData(); fd.append('pinecone_key', pine); fd.append('cloudinary_url', cld);
      const res = await fetch(`${API_BASE_URL}/api/verify-keys`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Verification failed — check both keys.'); }
      
      const { error } = await supabase.from('user_settings').upsert({ user_id: session.user.id, pinecone_key: pine, cloudinary_secret: cld, updated_at: new Date() });
      if (error) throw error;
      
      setPineconeKey(pine); setCloudinarySecret(cld); await refreshPersonalKeys();
      logEvent('settings.keys_saved', { indexes_mode: 'personal' });
      setMsg('✅ Keys verified and saved! Your indexes are ready. Switch to Personal mode via the navbar toggle.');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsSaving(false);
  };

  const handleResetKeys = async () => {
    if (!session || !window.confirm('Clear your saved API keys and return to Guest mode?')) return;
    setIsClearing(true); setMsg('');
    try {
      await supabase.from('user_settings').upsert({ user_id: session.user.id, pinecone_key: '', cloudinary_secret: '', updated_at: new Date() });
      setPineconeKey(''); setCloudinarySecret(''); setLocalPine(''); setLocalCld(''); await refreshPersonalKeys();
      logEvent('settings.keys_reset'); setMsg('✅ Keys cleared. You are now in Guest mode.');
    } catch (err) { setMsg('❌ ' + err.message); }
    setIsClearing(false);
  };

  return { state: { localPine, localCld, showPinecone, showCloudinary, isSaving, isClearing, msg, hasExistingKeys }, actions: { setLocalPine, setLocalCld, setShowPinecone, setShowCloudinary, handleSave, handleResetKeys } };
}