// src/components/common/MobileDrawer.jsx
import React from 'react';
import { useSound } from '@/hooks/useSound';

export function MobileDrawer({ isOpen, onClose, session, savedAvatarUrl, activeTab, onNavigate, onSignOut, onShowLogin, hasPersonalKeys, isAdmin }) {
  const { snd } = useSound();
  if (!isOpen) return null;
  const showFiles = !!(session && hasPersonalKeys);

  const nav = (tab) => {
    snd('click');
    onNavigate(tab);
    onClose();
  };

  const signOut = () => {
    snd('bye');
    onSignOut();
    onClose();
  };

  return (
    <div className="mobile-overlay" onClick={onClose}>
      <nav className="mobile-drawer" onClick={e => e.stopPropagation()}>
        <div className="mobile-drawer-top">
          <span className="mobile-drawer-logo">Enterprise<em>Lens</em></span>
          <button className="mobile-drawer-close" onClick={onClose}>✕</button>
        </div>
        {[
          {tab:'home', label:'🏠 Home'},
          {tab:'search', label:'🔍 Search'},
          {tab:'upload', label:'☁️ Upload'},
          {tab:'blog', label:'📝 Blog'},
          {tab:'docs', label:'📖 Docs'},
        ].map(({tab,label}) => (
          <button key={tab} className={`mobile-nav-link${activeTab===tab?' active':''}`} onClick={() => nav(tab)}>{label}</button>
        ))}
        {session && (
          <>
            {showFiles && <button className={`mobile-nav-link${activeTab==='explorer'?' active':''}`} onClick={() => nav('explorer')}>📂 My Files</button>}
            <button className={`mobile-nav-link${activeTab==='settings'?' active':''}`} onClick={() => nav('settings')}>⚙️ Settings</button>
            {isAdmin && <button className={`mobile-nav-link${activeTab==='admin'?' active':''}`} onClick={() => nav('admin')}>🛡️ Admin</button>}
          </>
        )}
        <div className="mobile-drawer-divider"/>
        <div className="mobile-drawer-foot">
          {session ? (
            <button className="mobile-signout-btn" onClick={signOut}>Sign out</button>
          ) : (
            <button className="mobile-signin-btn" onClick={() => { snd('open'); onShowLogin(); onClose(); }}>Sign in →</button>
          )}
        </div>
      </nav>
    </div>
  );
}