// src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { supabase } from './supabaseClient';
import AdminPage from './components/AdminPage';
import { logPageVisit } from './hooks/useLogger';
import { GlobalDBProvider, useGlobalDB } from './context/GlobalDBContext';

import Home         from './components/Home';
import Search       from './components/Search';
import Upload       from './components/Upload';
import Settings     from './components/Settings';
import Blog         from './components/Blog';
import Docs         from './components/Docs';
import FileExplorer from './components/FileExplorer';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://adarshdrc-visual-search-api.hf.space";

/* ── Sound engine ────────────────────────────────────────────── */
let _sndMuted = false;
const snd = (() => {
  let ctx = null;
  const getCtx = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; };
  const tone = (f, type='sine', dur=0.08, vol=0.13) => {
    if (_sndMuted) return;
    try {
      const c=getCtx(), o=c.createOscillator(), g=c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type=type; o.frequency.setValueAtTime(f,c.currentTime);
      o.frequency.exponentialRampToValueAtTime(f*0.82,c.currentTime+dur);
      g.gain.setValueAtTime(0,c.currentTime);
      g.gain.linearRampToValueAtTime(vol,c.currentTime+0.005);
      g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+dur);
      o.start(c.currentTime); o.stop(c.currentTime+dur+0.02);
    } catch {}
  };
  return {
    click:   () => tone(440,'triangle',0.07),
    soft:    () => tone(330,'sine',0.06,0.09),
    hover:   () => tone(600,'sine',0.035,0.04),
    toggle:  () => { tone(880,'sine',0.05,0.08); setTimeout(()=>tone(1100,'sine',0.06,0.06),55); },
    open:    () => { tone(520,'triangle',0.06,0.11); setTimeout(()=>tone(650,'triangle',0.06,0.08),50); },
    modal:   () => { tone(440,'sine',0.08,0.11); setTimeout(()=>tone(550,'sine',0.08,0.09),80); setTimeout(()=>tone(660,'sine',0.1,0.07),160); },
    success: () => { tone(660,'sine',0.08,0.12); setTimeout(()=>tone(880,'sine',0.1,0.1),90); setTimeout(()=>tone(1100,'sine',0.12,0.08),180); },
    error:   () => { tone(220,'sawtooth',0.12,0.14); setTimeout(()=>tone(180,'sawtooth',0.1,0.1),100); },
    upload:  () => { tone(440,'triangle',0.06,0.1); setTimeout(()=>tone(550,'triangle',0.07,0.08),65); setTimeout(()=>tone(660,'triangle',0.09,0.07),130); },
    login:   () => { tone(520,'sine',0.07,0.11); setTimeout(()=>tone(660,'sine',0.08,0.09),75); setTimeout(()=>tone(880,'sine',0.11,0.08),150); },
    bye:     () => { tone(440,'sine',0.07,0.1); setTimeout(()=>tone(330,'sine',0.1,0.07),80); },
  };
})();

/* ── Navbar DB Toggle ────────────────────────────────────────── */
function NavDBToggle({ onNavigateSettings }) {
  const { isPersonalMode, hasPersonalKeys, toggleMode } = useGlobalDB();
  const [showTip, setShowTip] = useState(false);

  const handleClick = () => {
    if (!hasPersonalKeys) {
      setShowTip(true);
      setTimeout(() => setShowTip(false), 3500);
      return;
    }
    snd.toggle();
    const next = !isPersonalMode;
    toggleMode(next);
    logPageVisit('mode_toggle', undefined, next, { from: isPersonalMode ? 'personal' : 'guest', to: next ? 'personal' : 'guest' });
  };

  return (
    <div className="nav-db-wrap">
      <button
        className={`nav-db-toggle${isPersonalMode ? ' personal' : ' guest'}${!hasPersonalKeys ? ' locked' : ''}`}
        onClick={handleClick}
        title={!hasPersonalKeys ? 'Save API keys in Settings first' : isPersonalMode ? 'Switch to Guest DB' : 'Switch to Personal DB'}
      >
        <span className="nav-db-icon">🗄️</span>
        <span className="nav-db-track">
          <span className="nav-db-thumb" />
        </span>
        <span className="nav-db-label">{isPersonalMode ? 'Personal' : 'Guest'}</span>
        {!hasPersonalKeys && <span className="nav-db-lock">🔒</span>}
      </button>
      {showTip && (
        <div className="nav-db-tooltip">
          Save your API keys in{' '}
          <button className="nav-db-tip-link" onClick={() => { setShowTip(false); onNavigateSettings(); }}>
            Settings →
          </button>
          {' '}first!
        </div>
      )}
    </div>
  );
}

/* ── Login Modal ─────────────────────────────────────────────── */
function LoginModal({ onClose }) {
  const [loading, setLoading] = useState(false);
  const handleGoogle = async () => {
    snd.click(); setLoading(true);
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { scopes: 'https://www.googleapis.com/auth/drive.readonly', redirectTo: window.location.origin }
    });
    setLoading(false);
  };
  useEffect(() => {
    snd.modal();
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target===e.currentTarget) { snd.soft(); onClose(); } }}>
      <div className="login-modal">
        <button className="modal-close-btn" onClick={() => { snd.soft(); onClose(); }}>✕</button>
        <div className="login-modal-logo-wrap"><span className="login-modal-logo-icon">🔍</span></div>
        <h2 className="login-modal-title">Sign in to Enterprise Lens</h2>
        <p className="login-modal-desc">Access your private vector indexes, manage API keys, and upload image collections.</p>
        <button className="login-google-btn" onClick={handleGoogle} disabled={loading}>
          {loading ? <span className="login-spinner"/> : (
            <svg width="18" height="18" viewBox="0 0 24 24" style={{flexShrink:0}}>
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
          )}
          <span>{loading ? 'Connecting…' : 'Continue with Google'}</span>
        </button>
        <p className="login-modal-fine">By signing in you agree to our <a href="#">Terms</a> and <a href="#">Privacy Policy</a>.</p>
      </div>
    </div>
  );
}

/* ── Main App Inner (needs GlobalDBProvider above) ───────────── */
function AppInner() {
  const [session,          setSession]          = useState(null);
  const [theme,            setTheme]            = useState(() => { try { return localStorage.getItem('el-theme')||'dark'; } catch { return 'dark'; } });
  const [activeTab,        setActiveTab]        = useState('home');
  const [categories,       setCategories]       = useState([]);
  const [pineconeKey,      setPineconeKey]      = useState('');
  const [cloudinarySecret, setCloudinarySecret] = useState('');
  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [zoomScale,        setZoomScale]        = useState(1);
  const [showLogin,        setShowLogin]        = useState(false);
  const [blogDdOpen,       setBlogDdOpen]       = useState(false);
  const [blogHighlightId,  setBlogHighlightId]  = useState(null);
  const [mobileMenuOpen,   setMobileMenuOpen]   = useState(false);
  const [toast,            setToast]            = useState(null);
  const [isMuted,          setIsMuted]          = useState(false);
  const [savedAvatarUrl,   setSavedAvatarUrl]   = useState(null);
  const blogRef      = useRef(null);
  const blogCloseRef = useRef(null);
  const toastTimer   = useRef(null);
  const hasWelcomed  = useRef(false);

  const toggleMute = () => {
    const next = !isMuted;
    _sndMuted = next;
    setIsMuted(next);
    if (!next) snd.toggle(); // confirm sound on unmute
  };

  const showToast = (msg, type='success') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' && s) {
        if (window.location.hash.includes('access_token')) {
          window.history.replaceState(null, '', window.location.pathname);
        }
        if (hasWelcomed.current) return;
        hasWelcomed.current = true;
        const name = s.user.user_metadata?.full_name?.split(' ')[0] || s.user.email?.split('@')[0] || 'there';
        snd.login();
        supabase.from('user_settings').select('pinecone_key').eq('user_id', s.user.id).single()
          .then(({ data }) => {
            const isReturning = !!(data?.pinecone_key);
            showToast(
              isReturning ? `👋 Welcome back, ${name}!` : `🎉 Welcome to Enterprise Lens, ${name}!`,
              isReturning ? 'welcome' : 'fresh'
            );
          });
      }
      if (event === 'SIGNED_OUT') {
        setPineconeKey(''); setCloudinarySecret(''); setSavedAvatarUrl(null);
        hasWelcomed.current = false;
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id) { setSavedAvatarUrl(null); return; }
    supabase.from('user_settings').select('avatar_url').eq('user_id', session.user.id).single()
      .then(({ data }) => { if (data?.avatar_url) setSavedAvatarUrl(data.avatar_url); });
  }, [session?.user?.id]);

  const fetchCategories = async (cldUrl) => {
    const url = (cldUrl !== undefined ? cldUrl : cloudinarySecret) || '';
    try {
      const fd = new FormData();
      fd.append("user_cloudinary_url", url);
      const res = await fetch(`${API_BASE_URL}/api/categories`, { method: 'POST', body: fd });
      if (res.ok) { const d = await res.json(); setCategories(d.categories || []); }
    } catch {}
  };

  useEffect(() => { fetchCategories(cloudinarySecret); }, [cloudinarySecret]);
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); try { localStorage.setItem('el-theme', theme); } catch {} }, [theme]);
  useEffect(() => { if (selectedImageUrl) setZoomScale(1); }, [selectedImageUrl]);
  useEffect(() => {
    const h = (e) => { if (blogRef.current && !blogRef.current.contains(e.target)) setBlogDdOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const nav = (tab, blogId) => {
    snd.click(); setActiveTab(tab); setBlogDdOpen(false); setMobileMenuOpen(false);
    if (blogId !== undefined) setBlogHighlightId(blogId);
  };
  const toggleTheme = () => { snd.toggle(); setTheme(t => t==='dark'?'light':'dark'); };
  const isDark = theme === 'dark';

  const BLOG_PREVIEW = [
    {id:1, emoji:'🦊', tag:'Architecture', title:'Why We Split Face & Object Detection Into Two Lanes', date:'Mar 4'},
    {id:2, emoji:'🐙', tag:'Deep Dive',    title:'GhostFaceNet vs ArcFace: The 512-D Showdown', date:'Feb 18'},
    {id:3, emoji:'🦜', tag:'Infra',        title:'Migrating from FAISS to Pinecone in Production', date:'Jan 30'},
    {id:4, emoji:'🌿', tag:'Performance',  title:'How We Got Sub-10ms Query Latency at 50M Vectors', date:'Jan 12'},
  ];

  return (
    <GlobalDBProvider
      session={session}
      pineconeKey={pineconeKey}
      cloudinarySecret={cloudinarySecret}
      setPineconeKey={setPineconeKey}
      setCloudinarySecret={setCloudinarySecret}
    >
      <AppShell
        session={session} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey}
        cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret}
        categories={categories} activeTab={activeTab}
        selectedImageUrl={selectedImageUrl} setSelectedImageUrl={setSelectedImageUrl}
        zoomScale={zoomScale} setZoomScale={setZoomScale}
        showLogin={showLogin} setShowLogin={setShowLogin}
        blogDdOpen={blogDdOpen} setBlogDdOpen={setBlogDdOpen}
        blogHighlightId={blogHighlightId} setBlogHighlightId={setBlogHighlightId}
        mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen}
        toast={toast} isMuted={isMuted} toggleMute={toggleMute}
        nav={nav} toggleTheme={toggleTheme} isDark={isDark}
        BLOG_PREVIEW={BLOG_PREVIEW} showToast={showToast} fetchCategories={fetchCategories}
        blogRef={blogRef} blogCloseRef={blogCloseRef}
        savedAvatarUrl={savedAvatarUrl} setSavedAvatarUrl={setSavedAvatarUrl}
      />
    </GlobalDBProvider>
  );
}

/* ── AppShell — inside GlobalDBProvider, safe to call useGlobalDB ── */
function AppShell({
  session, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret,
  categories, activeTab, selectedImageUrl, setSelectedImageUrl, zoomScale, setZoomScale,
  showLogin, setShowLogin, blogDdOpen, setBlogDdOpen,
  blogHighlightId, setBlogHighlightId, mobileMenuOpen, setMobileMenuOpen,
  toast, isMuted, toggleMute, nav, toggleTheme, isDark,
  BLOG_PREVIEW, showToast, fetchCategories, blogRef, blogCloseRef,
  savedAvatarUrl, setSavedAvatarUrl,
}) {
  const { isPersonalMode } = useGlobalDB();
  const [isAdmin, setIsAdmin] = useState(false);

  // Check admin status from Supabase
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase.from('user_settings').select('is_admin')
      .eq('user_id', session.user.id).single()
      .then(({ data }) => setIsAdmin(!!data?.is_admin));
  }, [session]);

  // Wrap nav to include logging with isPersonalMode in scope
  const navWithLog = (tab, blogId) => {
    nav(tab, blogId);
    logPageVisit(tab, session?.user?.id, isPersonalMode, { source: 'nav' });
  };

  // Redirect away from Files if user switches to guest mode
  useEffect(() => {
    if (activeTab === 'explorer' && !isPersonalMode) navWithLog('home');
  }, [isPersonalMode]);

  // Files tab only visible when logged in AND in personal mode
  const showFiles = !!(session && isPersonalMode);

  return (
      <div className="app-root">
        {/* ── NAVBAR ──────────────────────────────────────────── */}
        <header className="app-navbar">
          <button className="nav-logo-btn" onClick={() => navWithLog('home')}>
            <span className="nav-logo-mark">🔍</span>
            <span className="nav-logo-word">Enterprise<em>Lens</em></span>
            {session && <span className="nav-pro-badge">PRO</span>}
          </button>

          <nav className="nav-centre">
            {[
              {tab:'home',   label:'🏠 Home'},
              {tab:'search', label:'🔍 Search'},
              {tab:'upload', label:'☁️ Upload'},
            ].map(({tab,label}) => (
              <button key={tab} className={`nav-link${activeTab===tab?' active':''}`} onClick={() => navWithLog(tab)}>{label}</button>
            ))}
            <div
              className={`nav-dd-wrap${blogDdOpen?' open':''}`}
              ref={blogRef}
              onMouseEnter={() => { clearTimeout(blogCloseRef.current); setBlogDdOpen(true); }}
              onMouseLeave={() => { blogCloseRef.current = setTimeout(() => setBlogDdOpen(false), 220); }}
            >
              <button className={`nav-link${activeTab==='blog'?' active':''}`} onClick={() => navWithLog('blog')}>
                📝 Blog <span className="nav-chevron">▾</span>
              </button>
              <div
                className="nav-dropdown"
                onMouseEnter={() => { clearTimeout(blogCloseRef.current); setBlogDdOpen(true); }}
                onMouseLeave={() => { blogCloseRef.current = setTimeout(() => setBlogDdOpen(false), 220); }}
              >
                <div className="nav-dd-head">
                  <span className="nav-dd-label">// recent posts</span>
                  <button className="nav-dd-see-all" onClick={() => navWithLog('blog')}>All posts →</button>
                </div>
                <div className="nav-dd-list">
                  {BLOG_PREVIEW.map((p,i) => (
                    <button key={i} className="nav-dd-item" onClick={() => { navWithLog('blog', p.id); }}>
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
                {showFiles && <button className={`nav-link${activeTab==='explorer'?' active':''}`} onClick={() => navWithLog('explorer')}>📂 Files</button>}
                {session && isAdmin && <button className={`nav-link${activeTab==='admin'?' active':''}`} onClick={() => navWithLog('admin')}>🛡️ Admin</button>}
                <button className={`nav-link${activeTab==='settings'?' active':''}`} onClick={() => navWithLog('settings')}>⚙️ Settings</button>
              </>
            )}
            <button className={`nav-link${activeTab==='docs'?' active':''}`} onClick={() => navWithLog('docs')}>📖 Docs</button>
          </nav>

          <button
            className={`nav-hamburger${mobileMenuOpen ? ' open' : ''}`}
            onClick={() => { setMobileMenuOpen(o => !o); snd.soft(); }}
            aria-label="Toggle menu"
          ><span/><span/><span/></button>

          <div className="nav-right">
            {session && <NavDBToggle onNavigateSettings={() => navWithLog('settings')} />}
            <button className="nav-theme-btn" onClick={toggleTheme} title={isDark?'Light mode':'Dark mode'}>
              {isDark ? '☀️' : '🌙'}
            </button>
            {session ? (
              <div className="nav-user-group">
                <img
                  className="nav-avatar"
                  src={savedAvatarUrl || session.user.user_metadata?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64`}
                  alt="avatar" onClick={() => navWithLog('settings')} title="Go to Settings"
                  style={{cursor:'pointer'}} onMouseEnter={() => snd.hover()}
                />
                <button className="nav-signout-btn" onClick={() => {
                  snd.bye(); setPineconeKey(''); setCloudinarySecret('');
                  supabase.auth.signOut(); setActiveTab('home');
                  showToast('👋 See you soon!', 'bye');
                }}>Sign out</button>
              </div>
            ) : (
              <button className="nav-signin-btn" onClick={() => { snd.open(); setShowLogin(true); }}>Sign in →</button>
            )}
          </div>
        </header>

        {/* ── MOBILE DRAWER ───────────────────────────────────── */}
        {mobileMenuOpen && (
          <div className="mobile-overlay" onClick={() => setMobileMenuOpen(false)}>
            <nav className="mobile-drawer" onClick={e => e.stopPropagation()}>
              <div className="mobile-drawer-top">
                <span className="mobile-drawer-logo">Enterprise<em>Lens</em></span>
                <button className="mobile-drawer-close" onClick={() => setMobileMenuOpen(false)}>✕</button>
              </div>
              {[
                {tab:'home',label:'🏠 Home'},{tab:'search',label:'🔍 Search'},
                {tab:'upload',label:'☁️ Upload'},{tab:'blog',label:'📝 Blog'},{tab:'docs',label:'📖 Docs'},
              ].map(({tab,label}) => (
                <button key={tab} className={`mobile-nav-link${activeTab===tab?' active':''}`} onClick={() => navWithLog(tab)}>{label}</button>
              ))}
              {session && (
                <>
                  {showFiles && <button className={`mobile-nav-link${activeTab==='explorer'?' active':''}`} onClick={() => navWithLog('explorer')}>📂 My Files</button>}
                  <button className={`mobile-nav-link${activeTab==='settings'?' active':''}`} onClick={() => navWithLog('settings')}>⚙️ Settings</button>
                </>
              )}
              <div className="mobile-drawer-divider"/>
              <div className="mobile-drawer-foot">
                {session ? (
                  <button className="mobile-signout-btn" onClick={() => {
                    snd.bye(); setPineconeKey(''); setCloudinarySecret('');
                    supabase.auth.signOut(); setActiveTab('home'); setMobileMenuOpen(false);
                    showToast('👋 See you soon!', 'bye');
                  }}>Sign out</button>
                ) : (
                  <button className="mobile-signin-btn" onClick={() => { snd.open(); setShowLogin(true); setMobileMenuOpen(false); }}>Sign in →</button>
                )}
              </div>
            </nav>
          </div>
        )}

        {/* ── PAGES ───────────────────────────────────────────── */}
        <main className="app-main">
          {activeTab === 'home'     && <Home     onNavigate={nav} session={session} isMuted={isMuted} savedAvatarUrl={savedAvatarUrl} />}
          {activeTab === 'search'   && <Search   API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} isPersonalMode={isPersonalMode} showToast={showToast} snd={snd} setSelectedImageUrl={setSelectedImageUrl} session={session} />}
          {activeTab === 'upload'   && <Upload   API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} categories={categories} fetchCategories={() => fetchCategories(cloudinarySecret)} session={session} isPersonalMode={isPersonalMode} showToast={showToast} snd={snd} />}
          {activeTab === 'blog'     && <Blog     onNavigate={nav} highlightId={blogHighlightId} onHighlightConsumed={() => setBlogHighlightId(null)} />}
          {activeTab === 'docs'     && <Docs     onNavigate={nav} />}
          {activeTab === 'explorer' && session && <FileExplorer session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} />}
          {activeTab === 'admin'    && session && <AdminPage session={session} />}
          {activeTab === 'settings' && session && <Settings session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} onNavigate={nav} onAvatarUpdate={(url) => setSavedAvatarUrl(url)} onAccountDeleted={() => {
                  setSavedAvatarUrl(null);
                  setPineconeKey('');
                  setCloudinarySecret('');
                  navWithLog('home');
                }} />}
        </main>

        {/* ── LIGHTBOX ────────────────────────────────────────── */}
        {selectedImageUrl && (
          <div className="lightbox-overlay" onClick={() => setSelectedImageUrl(null)}
            onWheel={(e) => setZoomScale(p => Math.min(Math.max(p+(e.deltaY<0?0.15:-0.15),0.5),5))}>
            <p className="lightbox-hint">Scroll to zoom · Click to close</p>
            <div className="lightbox-content" style={{transform:`scale(${zoomScale})`}} onClick={e=>e.stopPropagation()}>
              <img src={selectedImageUrl} alt="Fullscreen" className="lightbox-image"/>
            </div>
          </div>
        )}

        {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}

        <div className={`app-toast${toast ? ' visible' : ''}${toast?.type === 'bye' ? ' bye' : (toast?.type === 'welcome' || toast?.type === 'fresh') ? ' welcome' : ''}`}>
          {toast?.msg}
        </div>

        {/* ── MUTE BUTTON (bottom-left) ───────────────────────── */}
        <button
          className={`mute-fab${isMuted ? ' muted' : ''}`}
          onClick={toggleMute}
          title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? '🔇' : '🔊'}
        </button>
      </div>
  );
}

export default function App() { return <AppInner />; }