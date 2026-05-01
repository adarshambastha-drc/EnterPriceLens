import React from 'react';
import { supabase } from '../../supabaseClient';
import { snd } from '../../utils/soundEngine';

export default function Navbar({
  session, nav, activeTab, toggleTheme, isDark, savedAvatarUrl, setShowLogin, 
  showFiles, isAdmin, showToast, setPineconeKey, setCloudinarySecret,
  mobileMenuOpen, setMobileMenuOpen, blogDdOpen, setBlogDdOpen, 
  BLOG_PREVIEW, blogRef, blogCloseRef
}) {
  const handleSignOut = () => {
    snd.bye(); setPineconeKey(''); setCloudinarySecret('');
    supabase.auth.signOut(); nav('home'); setMobileMenuOpen(false);
    showToast('👋 See you soon!', 'bye');
  };

  return (
    <>
      <header className="app-navbar">
        <button className="nav-logo-btn" onClick={() => nav('home')}>
          <span className="nav-logo-mark">🔍</span>
          <span className="nav-logo-word">Enterprise<em>Lens</em></span>
          {session && <span className="nav-pro-badge">PRO</span>}
        </button>

        <nav className="nav-centre">
          {[{tab:'home', label:'🏠 Home'}, {tab:'search', label:'🔍 Search'}, {tab:'upload', label:'☁️ Upload'}].map(({tab,label}) => (
            <button key={tab} className={`nav-link${activeTab===tab?' active':''}`} onClick={() => nav(tab)}>{label}</button>
          ))}
          <div className={`nav-dd-wrap${blogDdOpen?' open':''}`} ref={blogRef} onMouseEnter={() => { clearTimeout(blogCloseRef.current); setBlogDdOpen(true); }} onMouseLeave={() => { blogCloseRef.current = setTimeout(() => setBlogDdOpen(false), 220); }}>
            <button className={`nav-link${activeTab==='blog'?' active':''}`} onClick={() => nav('blog')}>📝 Blog <span className="nav-chevron">▾</span></button>
            <div className="nav-dropdown" onMouseEnter={() => { clearTimeout(blogCloseRef.current); setBlogDdOpen(true); }} onMouseLeave={() => { blogCloseRef.current = setTimeout(() => setBlogDdOpen(false), 220); }}>
              <div className="nav-dd-head"><span className="nav-dd-label">// recent posts</span><button className="nav-dd-see-all" onClick={() => nav('blog')}>All posts →</button></div>
              <div className="nav-dd-list">
                {BLOG_PREVIEW.map((p,i) => (
                  <button key={i} className="nav-dd-item" onClick={() => nav('blog', p.id)}>
                    <span className="nav-dd-emoji">{p.emoji}</span>
                    <div className="nav-dd-body"><span className="nav-dd-tag">{p.tag}</span><span className="nav-dd-title">{p.title}</span><span className="nav-dd-date">{p.date}</span></div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          {session && (
            <>
              {showFiles && <button className={`nav-link${activeTab==='explorer'?' active':''}`} onClick={() => nav('explorer')}>📂 Files</button>}
              {showFiles && <button className={`nav-link${activeTab==='people'?' active':''}`} onClick={() => nav('people')}>👥 People</button>}
              <button className={`nav-link${activeTab==='settings'?' active':''}`} onClick={() => nav('settings')}>⚙️ Settings</button>
              {isAdmin && <button className={`nav-link${activeTab==='admin'?' active':''}`} onClick={() => nav('admin')}>🛡️ Admin</button>}
            </>
          )}
          <button className={`nav-link${activeTab==='docs'?' active':''}`} onClick={() => nav('docs')}>📖 Docs</button>
        </nav>

        <button className={`nav-hamburger${mobileMenuOpen ? ' open' : ''}`} onClick={() => { setMobileMenuOpen(o => !o); snd.soft(); }} aria-label="Toggle menu"><span/><span/><span/></button>

        <div className="nav-right">
          <button className="nav-theme-btn" onClick={toggleTheme} title={isDark?'Light mode':'Dark mode'}>{isDark ? '☀️' : '🌙'}</button>
          {session ? (
            <div className="nav-user-group">
              <img className="nav-avatar" src={savedAvatarUrl || session.user.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64`} alt="avatar" onClick={() => nav('settings')} title="Go to Settings" style={{cursor:'pointer'}} onMouseEnter={() => snd.hover()} />
              <button className="nav-signout-btn" onClick={handleSignOut}>Sign out</button>
            </div>
          ) : (
            <button className="nav-signin-btn" onClick={() => { snd.open(); setShowLogin(true); }}>Sign in →</button>
          )}
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-overlay" onClick={() => setMobileMenuOpen(false)}>
          <nav className="mobile-drawer" onClick={e => e.stopPropagation()}>
            <div className="mobile-drawer-top"><span className="mobile-drawer-logo">Enterprise<em>Lens</em></span><button className="mobile-drawer-close" onClick={() => setMobileMenuOpen(false)}>✕</button></div>
            {[{tab:'home',label:'🏠 Home'},{tab:'search',label:'🔍 Search'},{tab:'upload',label:'☁️ Upload'},{tab:'blog',label:'📝 Blog'},{tab:'docs',label:'📖 Docs'}].map(({tab,label}) => (
              <button key={tab} className={`mobile-nav-link${activeTab===tab?' active':''}`} onClick={() => nav(tab)}>{label}</button>
            ))}
            {session && (
              <>
                {showFiles && <button className={`mobile-nav-link${activeTab==='explorer'?' active':''}`} onClick={() => nav('explorer')}>📂 My Files</button>}
                {showFiles && <button className={`mobile-nav-link${activeTab==='people'?' active':''}`} onClick={() => nav('people')}>👥 People</button>}
                <button className={`mobile-nav-link${activeTab==='settings'?' active':''}`} onClick={() => nav('settings')}>⚙️ Settings</button>
                {isAdmin && <button className={`mobile-nav-link${activeTab==='admin'?' active':''}`} onClick={() => nav('admin')}>🛡️ Admin</button>}
              </>
            )}
            <div className="mobile-drawer-divider"/>
            <div className="mobile-drawer-foot">
              {session ? <button className="mobile-signout-btn" onClick={handleSignOut}>Sign out</button> : <button className="mobile-signin-btn" onClick={() => { snd.open(); setShowLogin(true); setMobileMenuOpen(false); }}>Sign in →</button>}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}