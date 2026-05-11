// src/features/settings/components/ProfileTab.jsx
import React from 'react';
import { useProfile } from '../hooks/useProfile';

export default function ProfileTab({ session, onAvatarUpdate, onNameUpdate, logEvent }) {
  const { state, actions } = useProfile({ session, onAvatarUpdate, onNameUpdate, logEvent });

  return (
    <div className="tab-panel">
      <div className="profile-avatar-section">
        <div className="profile-avatar-wrap">
          <img src={state.currentAvatar} alt="Avatar" className="profile-avatar-img" />
          <button className="profile-avatar-edit" onClick={() => state.fileRef.current?.click()} title="Change photo">📷</button>
          <input ref={state.fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={actions.handleAvatarChange} />
        </div>
        <div className="profile-avatar-info">
          <p className="profile-avatar-hint">{state.pendingFile ? `Selected: ${state.pendingFile.name} — click Save Profile to upload.` : 'Click the camera icon to upload a new photo.'}</p>
          <p className="profile-avatar-email">{session?.user?.email}</p>
          {state.savedAvatarUrl && !state.pendingFile && <button className="profile-avatar-remove-btn" onClick={actions.handleRemoveAvatar}>Use Google Default</button>}
        </div>
      </div>
      <div className="settings-field">
        <label className="field-label">Display Name</label>
        <input type="text" className="field-input" placeholder="Your name" value={state.displayName} onChange={e => actions.setDisplayName(e.target.value)} />
      </div>
      <div className="settings-field">
        <label className="field-label">Email</label>
        <input type="text" className="field-input" value={session?.user?.email || ''} disabled style={{opacity:0.6,cursor:'not-allowed'}} />
        <p className="settings-hint">Managed via your Google account.</p>
      </div>
      {state.msg && <div className={`settings-msg ${state.msg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>{state.msg}</div>}
      <button className="btn-primary" onClick={actions.handleSave} disabled={state.isSaving}>{state.isSaving ? '⏳ Saving…' : '💾 Save Profile'}</button>
    </div>
  );
}