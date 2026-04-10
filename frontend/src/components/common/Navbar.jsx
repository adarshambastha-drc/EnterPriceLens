// src/components/common/Navbar.jsx
import React, { useRef, useState, useEffect } from 'react';
import { BLOG_PREVIEW } from '@/utils/constants';
import { useSound } from '@/hooks/useSound';

export function Navbar({ session, savedAvatarUrl, activeTab, onNavigate, onToggleTheme, isDark, onSignOut, onShowLogin, hasPersonalKeys, isAdmin }) {
  const { snd } = useSound();
  const [blogDdOpen, setBlogDdOpen] = useState(false);
  const blogRef = useRef(null);
  const blogCloseRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (blogRef.current && !blogRef.current.contains(e.target)) setBlogDdOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showFiles = !!(session && hasPersonalKeys);

  const nav = (tab, blogId) => {
    snd('click');
    onNavigate(tab, blogId);
    setBlogDdOpen(false);
  };

  return (
    <header className="app-navbar">
      <button className="nav-logo-btn" onClick={() => nav('home')}>
        <span className="nav-logo-mark">🔍</span>
        <span className="nav-logo-word">Enterprise<em>Lens</em></span>
        {session && <span className="nav-pro-badge">PRO</span>}
      </button>

      <nav className="nav-centre">
        {[
          {tab:'home', label:'🏠 Home'},
          {tab:'search', label:'🔍 Search'},
          {tab:'upload', label:'☁️ Upload'},
        ].map(({tab,label}) => (
          <button key={tab} className={`nav-link${activeTab===tab?' active':''}`} onClick={() => nav(tab)}>{label}</button>
        ))}
        <div className={`nav-dd-wrap${blogDdOpen?' open':''}`} ref={blogRef}
          onMouseEnter={() => { clearTimeout(blogCloseRef.current); setBlogDdOpen(true); }}
          onMouseLeave={() => { blogCloseRef.current = setTimeout(() => setBlogDdOpen(false), 220); }}>
          <button className={`nav-link${activeTab==='blog'?' active':''}`} onClick={() => nav('blog')}>📝 Blog <span className="nav-chevron">▾</span></button>
          <div className="nav-dropdown"
            onMouseEnter={() => { clearTimeout(blogCloseRef.current); setBlogDdOpen(true); }}
            onMouseLeave={() => { blogCloseRef.current = setTimeout(() => setBlogDdOpen(false), 220); }}>
            <div className="nav-dd-head"><span className="nav-dd-label">// recent posts</span><button className="nav-dd-see-all" onClick={() => nav('blog')}>All posts →</button></div>
            <div className="nav-dd-list">
              {BLOG_PREVIEW.map((p,i) => (
                <button key={i} className="nav-dd-item" onClick={() => { nav('blog', p.id); }}>
                  <span className="nav-dd-emoji">{p.emoji}</span>
                  <div className="nav-dd-body">
                    <span className="nav-dd-tag">{p.tag}</span>
                    <span className="nav-dd-title">{p.title}</span>
                    <span className="nav-dd-date">{p.date}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
        {session && (
          <>
            {showFiles && <button className={`nav-link${activeTab==='explorer'?' active':''}`} onClick={() => nav('explorer')}>📂 Files</button>}
            <button className={`nav-link${activeTab==='settings'?' active':''}`} onClick={() => nav('settings')}>⚙️ Settings</button>
            {isAdmin && <button className={`nav-link${activeTab==='admin'?' active':''}`} onClick={() => nav('admin')}>🛡️ Admin</button>}
          </>
        )}
        <button className={`nav-link${activeTab==='docs'?' active':''}`} onClick={() => nav('docs')}>📖 Docs</button>
      </nav>

      <div className="nav-right">
        <button className="nav-theme-btn" onClick={onToggleTheme} title={isDark?'Light mode':'Dark mode'}>{isDark ? '☀️' : '🌙'}</button>
        {session ? (
          <div className="nav-user-group">
            <img className="nav-avatar" src={savedAvatarUrl || session.user.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64`} alt="avatar" onClick={() => nav('settings')} title="Go to Settings" style={{cursor:'pointer'}} onMouseEnter={() => snd('hover')} />
            <button className="nav-signout-btn" onClick={() => { snd('bye'); onSignOut(); }}>Sign out</button>
          </div>
        ) : (
          <button className="nav-signin-btn" onClick={() => { snd('open'); onShowLogin(); }}>Sign in →</button>
        )}
      </div>
    </header>
  );
}