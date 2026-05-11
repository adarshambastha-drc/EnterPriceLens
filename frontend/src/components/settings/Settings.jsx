// src/features/settings/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useGlobalDB } from '../../context/GlobalDBContext';
import { useLogger, logPageVisit } from '../../hooks/useLogger';

import ProfileTab from './components/ProfileTab';
import ConfigTab from './components/ConfigTab';
import DangerTab from './components/DangerTab';

// 👇 Keep your CSS completely untouched, just import it!
import './Settings.css';

export default function Settings({ session, API_BASE_URL, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, onNavigate, onAvatarUpdate, onNameUpdate, onAccountDeleted }) {
  const [activeTab, setActiveTab] = useState('profile');
  const { refreshPersonalKeys, clearPersonalKeys, hasPersonalKeys } = useGlobalDB();
  
  const { logEvent } = useLogger(session, hasPersonalKeys, 'settings');
  useEffect(() => { logPageVisit('settings', session?.user?.id, hasPersonalKeys, {}, session); }, []);

  const tabs = [
    { id: 'profile', icon: '👤', label: 'Profile' },
    { id: 'config',  icon: '⚙️',  label: 'Configuration' },
    { id: 'danger',  icon: '🔥',  label: 'Danger Zone' }
  ];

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
          {tabs.map(t => (
            <button key={t.id}
              className={`settings-tab-btn ${activeTab === t.id ? 'active' : ''} ${t.id === 'danger' ? 'danger' : ''}`}
              onClick={() => { setActiveTab(t.id); logEvent('settings.tab_switched', { tab: t.id }); }}>
              <span className="stab-icon">{t.icon}</span>
              <span className="stab-label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="settings-tab-content">
          {activeTab === 'profile' && <ProfileTab session={session} onAvatarUpdate={onAvatarUpdate} onNameUpdate={onNameUpdate} logEvent={logEvent} />}
          {activeTab === 'config' && (
            <ConfigTab session={session} API_BASE_URL={API_BASE_URL} savedPineconeKey={pineconeKey} savedCloudinarySecret={cloudinarySecret} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret} refreshPersonalKeys={refreshPersonalKeys} isPersonalMode={hasPersonalKeys} onNavigate={onNavigate} logEvent={logEvent} />
          )}
          {activeTab === 'danger' && (
            <DangerTab session={session} API_BASE_URL={API_BASE_URL} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret} clearPersonalKeys={clearPersonalKeys} onNavigate={onNavigate} onAccountDeleted={onAccountDeleted} logEvent={logEvent} />
          )}
        </div>
      </div>
    </div>
  );
}