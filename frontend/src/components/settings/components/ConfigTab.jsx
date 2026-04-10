// src/features/settings/components/ConfigTab.jsx
import React from 'react';
import { useConfig } from '../hooks/useConfig';

export default function ConfigTab({ session, API_BASE_URL, savedPineconeKey, savedCloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, isPersonalMode, onNavigate, logEvent }) {
  const { state, actions } = useConfig({ session, API_BASE_URL, savedPineconeKey, savedCloudinarySecret, setPineconeKey, setCloudinarySecret, refreshPersonalKeys, logEvent });

  return (
    <div className="tab-panel">
      {!isPersonalMode && (
        <div className="config-guest-notice">
          <span className="cgn-icon">🌍</span>
          <div><p className="cgn-title">You are in Guest Mode</p><p className="cgn-sub">Add your API keys below and click Verify & Save.</p></div>
        </div>
      )}
      <div className="config-guide-banner">
        <span className="cgb-icon">📖</span>
        <div><p className="cgb-title">Need help?</p><p className="cgb-sub"><button className="cgb-link" onClick={() => onNavigate?.('docs')}>Open Setup Guide →</button></p></div>
      </div>
      
      <div className="settings-field">
        <div className="field-label-row"><label className="field-label">Pinecone API Key</label><a className="settings-link" href="https://app.pinecone.io/" target="_blank" rel="noreferrer">Get key ↗</a></div>
        <div className="field-password-wrap">
          <input type={state.showPinecone ? 'text' : 'password'} className="field-input" placeholder="pcsk_..." value={state.localPine} onChange={e => actions.setLocalPine(e.target.value)} style={{paddingRight:'44px'}} autoComplete="off" />
          <button type="button" className="field-eye-btn" onClick={() => actions.setShowPinecone(s => !s)}>{state.showPinecone ? '👁️' : '🙈'}</button>
        </div>
        <p className="settings-hint">Two indexes are auto-created: <code className="settings-code">enterprise-faces</code> and <code className="settings-code">enterprise-objects</code>.</p>
      </div>

      <div className="settings-field">
        <div className="field-label-row"><label className="field-label">Cloudinary Environment URL</label><a className="settings-link" href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer">Sign up free ↗</a></div>
        <div className="field-password-wrap">
          <input type={state.showCloudinary ? 'text' : 'password'} className="field-input" placeholder="cloudinary://API_KEY:API_SECRET@CLOUD_NAME" value={state.localCld} onChange={e => actions.setLocalCld(e.target.value)} style={{paddingRight:'44px'}} autoComplete="off" />
          <button type="button" className="field-eye-btn" onClick={() => actions.setShowCloudinary(s => !s)}>{state.showCloudinary ? '👁️' : '🙈'}</button>
        </div>
        <p className="settings-hint">Format: <code className="settings-code">cloudinary://KEY:SECRET@CLOUD</code></p>
      </div>

      {state.msg && <div className={`settings-msg ${state.msg.startsWith('✅') ? 'settings-msg-ok' : 'settings-msg-err'}`}>{state.msg}</div>}
      
      <div className="config-action-row">
        <button className="btn-primary" onClick={actions.handleSave} disabled={state.isSaving || state.isClearing}>{state.isSaving ? '⏳ Verifying & Saving…' : '🔑 Verify & Save Keys'}</button>
        {state.hasExistingKeys && <button className="config-reset-keys-btn" onClick={actions.handleResetKeys} disabled={state.isSaving || state.isClearing}>{state.isClearing ? '⏳ Clearing…' : '🔄 Reset Keys'}</button>}
      </div>
    </div>
  );
}