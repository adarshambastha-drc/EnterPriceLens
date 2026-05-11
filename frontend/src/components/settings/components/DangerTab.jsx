// src/features/settings/components/DangerTab.jsx
import React from 'react';
import { useDanger } from '../hooks/useDanger';

export default function DangerTab({ session, API_BASE_URL, setPineconeKey, setCloudinarySecret, clearPersonalKeys, onNavigate, onAccountDeleted, logEvent }) {
  const { state, actions } = useDanger({ session, API_BASE_URL, setPineconeKey, setCloudinarySecret, onAccountDeleted, logEvent });

  return (
    <div className="tab-panel">
      <div className="danger-banner">
        <span className="danger-banner-icon">⚠️</span>
        <div><p className="danger-banner-title">Danger Zone — Handle with care</p><p className="danger-banner-sub">All actions below are permanent and cannot be undone.</p></div>
      </div>

      <div className={`danger-card${!state.hasOwnKeys ? ' danger-card-locked' : ''}`}>
        <div className="danger-card-header">
          <span className="danger-card-icon">🗑️</span>
          <div><h3 className="danger-card-title">Reset Database</h3><p className="danger-card-sub">Deletes ALL vectors and ALL images. Clears saved API keys. Account stays intact.</p></div>
        </div>
        {state.hasOwnKeys ? (
          <>
            <div className="danger-confirm-row">
              <input type="text" className="field-input danger-input" placeholder='Type "RESET" to confirm' value={state.confirmReset} onChange={e => actions.setConfirmReset(e.target.value)} disabled={state.isResetting} />
              <button className="danger-btn reset-btn" onClick={actions.handleReset} disabled={state.confirmReset !== 'RESET' || state.isResetting}>{state.isResetting ? '⏳ Wiping…' : '🗑️ Reset'}</button>
            </div>
            {state.isResetting && state.resetStep && <div className="danger-progress"><span className="danger-spinner" /> {state.resetStep}</div>}
            {state.resetMsg && <div className={`settings-msg ${state.resetMsg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`} style={{marginTop:'12px'}}>{state.resetMsg}</div>}
          </>
        ) : (
          <div className="danger-no-keys-note">⚠️ Save your own API keys in <button className="cgb-link" onClick={() => onNavigate?.('settings')}>Configuration →</button> first.</div>
        )}
      </div>

      <div className="danger-card delete-card">
        <div className="danger-card-header">
          <span className="danger-card-icon">💀</span>
          <div><h3 className="danger-card-title">Delete Account</h3><p className="danger-card-sub">Permanently wipes everything: vectors, images, profile photo, and activity logs. Signs you out.</p></div>
        </div>
        <div className="danger-confirm-row">
          <input type="text" className="field-input danger-input" placeholder='Type "DELETE" to confirm' value={state.confirmDelete} onChange={e => actions.setConfirmDelete(e.target.value)} disabled={state.isDeleting} />
          <button className="danger-btn delete-btn" onClick={actions.handleDeleteAccount} disabled={state.confirmDelete !== 'DELETE' || state.isDeleting}>{state.isDeleting ? '⏳ Deleting…' : '💀 Delete Everything'}</button>
        </div>
        {state.isDeleting && state.deleteStep && <div className="danger-progress"><span className="danger-spinner" /> {state.deleteStep}</div>}
        {state.deleteMsg && <div className="settings-msg settings-msg-err" style={{marginTop:'12px'}}>{state.deleteMsg}</div>}
      </div>
    </div>
  );
}