// src/components/pages/Settings/Settings.jsx
import React, { useState, useEffect } from 'react';
import { ProfileTab } from './ProfileTab';
import { ConfigTab } from './ConfigTab';
import { DangerTab } from './DangerTab';
import { useLogger, logPageVisit } from '@/hooks/useLogger';
import './Settings.css';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, onNavigate, onAvatarUpdate, onAccountDeleted, showToast, snd }) {
  const [activeTab, setActiveTab] = useState('profile');
  const { logEvent } = useLogger(session, false, 'settings');
  useEffect(() => { logPageVisit('settings', session?.user?.id, false, {}, session); }, []);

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
            { id: 'profile', icon: '👤', label: 'Profile' },
            { id: 'config', icon: '⚙️', label: 'Configuration' },
            { id: 'danger', icon: '🔥', label: 'Danger Zone' },
          ].map(t => (
            <button key={t.id} className={`settings-tab-btn${activeTab === t.id ? ' active' : ''}${t.id === 'danger' ? ' danger' : ''}`} onClick={() => { setActiveTab(t.id); logEvent('settings.tab_switched', { tab: t.id }); }}>
              <span className="stab-icon">{t.icon}</span>
              <span className="stab-label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="settings-tab-content">
          {activeTab === 'profile' && <ProfileTab session={session} onAvatarUpdate={onAvatarUpdate} logEvent={logEvent} showToast={showToast} />}
          {activeTab === 'config' && <ConfigTab session={session} API_BASE_URL={API_BASE_URL} savedPineconeKey={pineconeKey} savedCloudinarySecret={cloudinarySecret} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret} onNavigate={onNavigate} logEvent={logEvent} showToast={showToast} />}
          {activeTab === 'danger' && <DangerTab session={session} API_BASE_URL={API_BASE_URL} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret} onNavigate={onNavigate} onAccountDeleted={onAccountDeleted} logEvent={logEvent} showToast={showToast} />}
        </div>
      </div>
    </div>
  );
}