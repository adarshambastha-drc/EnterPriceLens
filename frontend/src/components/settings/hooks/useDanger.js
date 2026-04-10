// src/features/settings/hooks/useDanger.js
import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';
import { useGlobalDB } from '../../../context/GlobalDBContext';

export function useDanger({ session, API_BASE_URL, setPineconeKey, setCloudinarySecret, onAccountDeleted, logEvent }) {
  const { personalPinecone, personalCloudinary } = useGlobalDB();
  const pineconeKey = personalPinecone; const cloudinarySecret = personalCloudinary;
  
  const [confirmReset, setConfirmReset] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [deleteMsg, setDeleteMsg] = useState('');
  const [resetStep, setResetStep] = useState('');
  const [deleteStep, setDeleteStep] = useState('');

  const hasOwnKeys = !!(pineconeKey?.trim() && cloudinarySecret?.trim());

  useEffect(() => { console.log('[DangerTab] keys:', { hasPinecone: !!pineconeKey, hasCloudinary: !!cloudinarySecret, hasOwnKeys }); }, [pineconeKey, cloudinarySecret]);

  const handleReset = async () => {
    if (confirmReset !== 'RESET' || !hasOwnKeys) return;
    setIsResetting(true); setResetMsg(''); setResetStep('Contacting backend…');
    logEvent('settings.reset_database_attempt');
    try {
      setResetStep('Wiping Cloudinary images and Pinecone vectors…');
      const fd = new FormData(); fd.append('user_pinecone_key', pineconeKey); fd.append('user_cloudinary_url', cloudinarySecret); fd.append('user_id', session?.user?.id || '');
      const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
      if (!res.ok) { let msg = 'Reset failed.'; try { const e = await res.json(); msg = e.detail || msg; } catch {} throw new Error(msg); }
      
      setConfirmReset(''); setResetStep(''); logEvent('settings.reset_database_complete');
      setResetMsg('✅ All images and vectors wiped. Empty indexes recreated. Your API credentials and account are unchanged — you can start uploading fresh images immediately.');
    } catch (err) { setResetStep(''); setResetMsg('❌ ' + err.message); }
    setIsResetting(false);
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') return;
    setIsDeleting(true); setDeleteMsg(''); setDeleteStep('Starting deletion…');
    logEvent('settings.delete_account_attempt'); const userId = session?.user?.id;
    try {
      if (hasOwnKeys) {
        setDeleteStep('Wiping Cloudinary images and Pinecone vectors…');
        const fd = new FormData(); fd.append('user_pinecone_key', pineconeKey); fd.append('user_cloudinary_url', cloudinarySecret); fd.append('user_id', userId || '');
        try { await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd }); } catch (fetchErr) { console.warn('Backend delete failed:', fetchErr.message); }
      } else { setDeleteStep('No vector data to wipe — proceeding to account cleanup…'); }

      setDeleteStep('Removing profile photo…');
      try { const { data: avatarFiles } = await supabase.storage.from('avatars').list(userId); if (avatarFiles?.length) await supabase.storage.from('avatars').remove(avatarFiles.map(f => `${userId}/${f.name}`)); } catch (avatarErr) {}

      setDeleteStep('Clearing activity logs…');
      try { await supabase.from('app_logs').delete().eq('user_id', userId); } catch (logErr) {}

      setDeleteStep('Removing account data from database…');
      const { error: delErr } = await supabase.from('user_settings').delete().eq('user_id', userId);
      if (delErr) throw new Error('Failed to delete account data: ' + delErr.message);

      setPineconeKey(''); setCloudinarySecret(''); setDeleteStep('Signing out…');
      try { localStorage.removeItem('supabase.auth.token'); Object.keys(localStorage).filter(k => k.startsWith('sb-') || k.includes('supabase')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
      await supabase.auth.signOut({ scope: 'global' }); onAccountDeleted?.();
    } catch (err) {
      setDeleteStep(''); setDeleteMsg('⚠️ ' + err.message + ' — signing out anyway…');
      setTimeout(async () => {
        setPineconeKey(''); setCloudinarySecret('');
        try { Object.keys(localStorage).filter(k=>k.startsWith('sb-')||k.includes('supabase')).forEach(k=>localStorage.removeItem(k)); } catch(e){}
        await supabase.auth.signOut({ scope: 'global' }); onAccountDeleted?.();
      }, 2500);
      setIsDeleting(false);
    }
  };

  return { state: { confirmReset, confirmDelete, isResetting, isDeleting, resetMsg, deleteMsg, resetStep, deleteStep, hasOwnKeys, pineconeKey, cloudinarySecret }, actions: { setConfirmReset, setConfirmDelete, handleReset, handleDeleteAccount } };
}