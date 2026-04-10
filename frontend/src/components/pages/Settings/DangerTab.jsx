// src/components/pages/Settings/DangerTab.jsx
import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { useGlobalDB } from '@/context/GlobalDBContext';
import { apiResetDatabase, apiDeleteAccount } from '@/utils/api';

export function DangerTab({ session, API_BASE_URL, setPineconeKey, setCloudinarySecret, onNavigate, onAccountDeleted, logEvent, showToast }) {
  const { personalPinecone, personalCloudinary, clearPersonalKeys } = useGlobalDB();
  const pineconeKey = personalPinecone;
  const cloudinarySecret = personalCloudinary;
  const hasOwnKeys = !!(pineconeKey && pineconeKey.trim() && cloudinarySecret && cloudinarySecret.trim());
  const [confirmReset, setConfirmReset] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [deleteMsg, setDeleteMsg] = useState('');

  const handleReset = async () => {
    if (confirmReset !== 'RESET' || !hasOwnKeys) return;
    setIsResetting(true);
    setResetMsg('');
    logEvent('settings.reset_database_attempt');
    try {
      await apiResetDatabase(pineconeKey, cloudinarySecret, session?.user?.id || '');
      setConfirmReset('');
      logEvent('settings.reset_database_complete');
      showToast('✅ All images and vectors wiped. Empty indexes recreated.', 'success');
    } catch (err) {
      setResetMsg('❌ ' + err.message);
      showToast(err.message, 'error');
    }
    setIsResetting(false);
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') return;
    setIsDeleting(true);
    setDeleteMsg('');
    logEvent('settings.delete_account_attempt');
    const userId = session?.user?.id;
    try {
      if (hasOwnKeys) {
        await apiDeleteAccount(pineconeKey, cloudinarySecret, userId || '');
      }
      // Remove avatar from storage
      const { data: avatarFiles } = await supabase.storage.from('avatars').list(userId);
      if (avatarFiles?.length) await supabase.storage.from('avatars').remove(avatarFiles.map(f => `${userId}/${f.name}`));
      // Delete logs
      await supabase.from('app_logs').delete().eq('user_id', userId);
      // Delete user_settings
      const { error: delErr } = await supabase.from('user_settings').delete().eq('user_id', userId);
      if (delErr) throw new Error('Failed to delete account data: ' + delErr.message);
      setPineconeKey('');
      setCloudinarySecret('');
      await clearPersonalKeys();
      await supabase.auth.signOut({ scope: 'global' });
      onAccountDeleted?.();
    } catch (err) {
      setDeleteMsg('⚠️ ' + err.message + ' — signing out anyway…');
      setTimeout(async () => {
        setPineconeKey('');
        setCloudinarySecret('');
        await supabase.auth.signOut({ scope: 'global' });
        onAccountDeleted?.();
      }, 2500);
    }
    setIsDeleting(false);
  };

  return (
    <div className="tab-panel">
      <div className="danger-banner">
        <span className="danger-banner-icon">⚠️</span>
        <div><p className="danger-banner-title">Danger Zone — Handle with care</p><p className="danger-banner-sub">All actions below are permanent and cannot be undone.</p></div>
      </div>
      <div className={`danger-card${!hasOwnKeys ? ' danger-card-locked' : ''}`}>
        <div className="danger-card-header"><span className="danger-card-icon">🗑️</span><div><h3 className="danger-card-title">Reset Database</h3><p className="danger-card-sub">Deletes ALL vectors from Pinecone and ALL images from Cloudinary, then recreates empty indexes. Clears your saved API keys — you move to Guest mode until you re-add credentials. Account and profile stay intact.</p></div></div>
        {hasOwnKeys ? (
          <>
            <div className="danger-confirm-row">
              <input type="text" className="field-input danger-input" placeholder='Type "RESET" to confirm' value={confirmReset} onChange={e => setConfirmReset(e.target.value)} disabled={isResetting} />
              <button className="danger-btn reset-btn" onClick={handleReset} disabled={confirmReset !== 'RESET' || isResetting}>{isResetting ? '⏳ Wiping…' : '🗑️ Reset'}</button>
            </div>
            {resetMsg && <div className={`settings-msg ${resetMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'12px'}}>{resetMsg}</div>}
          </>
        ) : (
          <div className="danger-no-keys-note">⚠️ Save your own API keys in <button className="cgb-link" onClick={() => onNavigate?.('settings')}>Configuration →</button> first.</div>
        )}
      </div>
      <div className="danger-card delete-card">
        <div className="danger-card-header"><span className="danger-card-icon">💀</span><div><h3 className="danger-card-title">Delete Account</h3><p className="danger-card-sub">Permanently wipes everything: Pinecone vectors, Cloudinary images, profile photo, display name, API credentials, and activity logs. Signs you out — next login requires Google re-authorisation. Cannot be undone.</p></div></div>
        <div className="danger-confirm-row">
          <input type="text" className="field-input danger-input" placeholder='Type "DELETE" to confirm' value={confirmDelete} onChange={e => setConfirmDelete(e.target.value)} disabled={isDeleting} />
          <button className="danger-btn delete-btn" onClick={handleDeleteAccount} disabled={confirmDelete !== 'DELETE' || isDeleting}>{isDeleting ? '⏳ Deleting…' : '💀 Delete Everything'}</button>
        </div>
        {deleteMsg && <div className="settings-msg settings-msg-err" style={{marginTop:'12px'}}>{deleteMsg}</div>}
      </div>
    </div>
  );
}