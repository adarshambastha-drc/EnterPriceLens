// src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { supabase } from './supabaseClient';

import Home     from './components/Home';
import Search   from './components/Search';
import Upload   from './components/Upload';
import Settings from './components/Settings';
import Blog     from './components/Blog';
import Docs     from './components/Docs';

const API_BASE_URL = "https://adarshdrc-visual-search-api.hf.space";
// Guest keys live ONLY on the HF Space backend as env vars (never in the browser).
// Frontend sends empty strings for guests — backend fills in from env vars.

/* ── tiny sound engine ───────────────────────────────────────── */
const snd = (() => {
  let ctx = null;
  const getCtx = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; };
  const tone = (f, type='sine', dur=0.08, vol=0.13) => {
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
    click:  ()=>tone(440,'triangle',0.07),
    soft:   ()=>tone(330,'sine',0.06,0.09),
    toggle: ()=>{ tone(880,'sine',0.05,0.08); setTimeout(()=>tone(1100,'sine',0.06,0.06),55); },
    open:   ()=>{ tone(520,'triangle',0.06,0.11); setTimeout(()=>tone(650,'triangle',0.06,0.08),50); },
    modal:  ()=>{ tone(440,'sine',0.08,0.11); setTimeout(()=>tone(550,'sine',0.08,0.09),80); setTimeout(()=>tone(660,'sine',0.1,0.07),160); },
  };
})();

/* ── Login Modal ─────────────────────────────────────────────── */
function LoginModal({ onClose }) {
  const [loading, setLoading] = useState(false);
  const handleGoogle = async () => {
    snd.click(); setLoading(true);
    await supabase.auth.signInWithOAuth({ provider: 'google' });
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
        <div className="login-modal-logo-wrap">
          <span className="login-modal-logo-icon">🔍</span>
        </div>
        <h2 className="login-modal-title">Sign in to Enterprise Lens</h2>
        <p className="login-modal-desc">Access your private vector indexes, manage API keys, and upload image collections.</p>
        <button className="login-google-btn" onClick={handleGoogle} disabled={loading}>
          {loading
            ? <span className="login-spinner"/>
            : <svg width="18" height="18" viewBox="0 0 24 24" style={{flexShrink:0}}>
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
          }
          <span>{loading ? 'Connecting…' : 'Continue with Google'}</span>
        </button>
        <p className="login-modal-fine">
          By signing in you agree to our <a href="#">Terms</a> and <a href="#">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}

/* ── Main App ─────────────────────────────────────────────────── */
export default function App() {
  const [session,          setSession]          = useState(null);
  const [theme,            setTheme]            = useState(() => { try { return localStorage.getItem('el-theme')||'dark'; } catch { return 'dark'; } });
  const [activeTab,        setActiveTab]        = useState('home');
  const [categories,       setCategories]       = useState([]);

  // These are the ACTIVE keys used for all API calls.
  // '' = guest mode — backend uses HF Space DEFAULT_* env vars
  // For PRO users → their own keys loaded from Supabase
  // These are NEVER leaked to each other — see the session useEffect below.
  const [pineconeKey,      setPineconeKey]      = useState('');
  const [cloudinarySecret, setCloudinarySecret] = useState('');

  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [zoomScale,        setZoomScale]        = useState(1);
  const [showLogin,        setShowLogin]        = useState(false);
  const [blogDdOpen,       setBlogDdOpen]       = useState(false);
  const [mobileMenuOpen,   setMobileMenuOpen]   = useState(false);
  const [toast,            setToast]            = useState(null);
  const blogRef    = useRef(null);
  const toastTimer = useRef(null);

  const showToast = (msg, type='success') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  };

  // ── Auth listener ─────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' && s) {
        const name = s.user.user_metadata?.full_name?.split(' ')[0] || s.user.email?.split('@')[0] || 'there';
        showToast(`👋 Welcome back, ${name}!`, 'welcome');
      }
      if (event === 'SIGNED_OUT') {
        // Clear PRO keys synchronously — cloudinarySecret becoming ''
        // will trigger the useEffect above which re-fetches guest folders
        setPineconeKey('');
        setCloudinarySecret('');
        // Note: do NOT call setCategories([]) here — the useEffect on
        // cloudinarySecret will fire fetchCategories('') and repopulate
        // with the guest/demo folders from the backend's DEFAULT_CLOUDINARY_URL
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // ── Load PRO keys when session changes ───────────────────────
  useEffect(() => {
    if (session) {
      // Logged-in: load THIS user's own keys from Supabase
      supabase.from('user_settings')
        .select('pinecone_key,cloudinary_secret')
        .eq('user_id', session.user.id)
        .single()
        .then(({ data }) => {
          // If user has saved keys → use them. Otherwise fall back to guest keys
          // so they can still browse the demo data while they set up their own.
          setPineconeKey(data?.pinecone_key || '');
          setCloudinarySecret(data?.cloudinary_secret || '');
        });
    } else {
      // Not logged in → empty strings, backend uses DEFAULT_* env vars for guest
      // Setting cloudinarySecret to '' triggers fetchCategories('') via useEffect
      // which repopulates categories with demo/guest folders
      setPineconeKey('');
      setCloudinarySecret('');
    }
  }, [session]);

  // ── Fetch categories ─────────────────────────────────────────
  // Always calls the backend — even with empty URL (guest mode).
  // Backend uses DEFAULT_CLOUDINARY_URL env var when url is empty → shows demo folders.
  // PRO users send their own URL → shows their own folders.
  // Takes explicit cldUrl arg to avoid stale closure reads.
  const fetchCategories = async (cldUrl) => {
    const url = (cldUrl !== undefined ? cldUrl : cloudinarySecret) || '';
    try {
      const fd = new FormData();
      fd.append("user_cloudinary_url", url);   // empty string for guests — backend handles it
      const res = await fetch(`${API_BASE_URL}/api/categories`, { method: 'POST', body: fd });
      if (res.ok) { const d = await res.json(); setCategories(d.categories || []); }
    } catch {}
  };

  // Re-fetch whenever cloudinarySecret changes:
  // • App load ('' → guest folders from DEFAULT_CLOUDINARY_URL)
  // • PRO login ('' → user's own URL → their folders)
  // • PRO logout (user's URL → '' → back to guest folders)
  useEffect(() => {
    fetchCategories(cloudinarySecret);
  }, [cloudinarySecret]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('el-theme', theme); } catch {}
  }, [theme]);

  useEffect(() => { if (selectedImageUrl) setZoomScale(1); }, [selectedImageUrl]);

  useEffect(() => {
    const h = (e) => { if (blogRef.current && !blogRef.current.contains(e.target)) setBlogDdOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const nav = (tab) => { snd.click(); setActiveTab(tab); setBlogDdOpen(false); setMobileMenuOpen(false); };
  const toggleTheme = () => { snd.toggle(); setTheme(t => t==='dark'?'light':'dark'); };
  const isDark = theme === 'dark';

  const BLOG_PREVIEW = [
    {emoji:'🦊', tag:'Architecture', title:'Why We Split Face & Object Detection Into Two Lanes', date:'Mar 4'},
    {emoji:'🐙', tag:'Deep Dive',    title:'GhostFaceNet vs ArcFace: The 512-D Showdown', date:'Feb 18'},
    {emoji:'🦜', tag:'Infra',        title:'Migrating from FAISS to Pinecone in Production', date:'Jan 30'},
    {emoji:'🌿', tag:'Performance',  title:'How We Got Sub-10ms Query Latency at 50M Vectors', date:'Jan 12'},
  ];

  return (
    <div className="app-root">
      {/* ════════════════════════════════════════════════════════
          SINGLE NAVBAR — only one in the entire app
      ════════════════════════════════════════════════════════ */}
      <header className="app-navbar">
        {/* Logo */}
        <button className="nav-logo-btn" onClick={() => nav('home')}>
          <span className="nav-logo-mark">🔍</span>
          <span className="nav-logo-word">Enterprise<em>Lens</em></span>
          {session && <span className="nav-pro-badge">PRO</span>}
        </button>

        {/* Centre links */}
        <nav className="nav-centre">
          {[
            {tab:'home',   label:'🏠 Home'},
            {tab:'search', label:'🔍 Search'},
            {tab:'upload', label:'☁️ Upload'},
          ].map(({tab,label}) => (
            <button
              key={tab}
              className={`nav-link${activeTab===tab?' active':''}`}
              onClick={() => nav(tab)}
            >{label}</button>
          ))}

          {/* Blog dropdown — opens on hover */}
          <div
            className={`nav-dd-wrap${blogDdOpen?' open':''}`}
            ref={blogRef}
            onMouseEnter={() => setBlogDdOpen(true)}
            onMouseLeave={() => setBlogDdOpen(false)}
          >
            <button
              className={`nav-link${activeTab==='blog'?' active':''}`}
              onClick={() => nav('blog')}
            >
              📝 Blog <span className="nav-chevron">▾</span>
            </button>
            <div className="nav-dropdown">
              <div className="nav-dd-head">
                <span className="nav-dd-label">// recent posts</span>
                <button className="nav-dd-see-all" onClick={() => nav('blog')}>All posts →</button>
              </div>
              <div className="nav-dd-list">
                {BLOG_PREVIEW.map((p,i) => (
                  <button key={i} className="nav-dd-item" onClick={() => nav('blog')}>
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
            <button className={`nav-link${activeTab==='settings'?' active':''}`} onClick={() => nav('settings')}>⚙️ Settings</button>
          )}
          <button className={`nav-link${activeTab==='docs'?' active':''}`} onClick={() => nav('docs')}>📖 Docs</button>
        </nav>

        {/* Hamburger — mobile only */}
        <button
          className={`nav-hamburger${mobileMenuOpen ? ' open' : ''}`}
          onClick={() => { setMobileMenuOpen(o => !o); snd.soft(); }}
          aria-label="Toggle menu"
        >
          <span/><span/><span/>
        </button>

        {/* Right actions */}
        <div className="nav-right">
          <button className="nav-theme-btn" onClick={toggleTheme} title={isDark?'Light mode':'Dark mode'}>
            {isDark ? '☀️' : '🌙'}
          </button>
          {session ? (
            <div className="nav-user-group">
              <img
                className="nav-avatar"
                src={session.user.user_metadata?.avatar_url
                  || `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64`}
                alt="avatar"
                onClick={() => nav('settings')}
                title="Go to Settings"
                style={{cursor:'pointer'}}
              />
              <button className="nav-signout-btn" onClick={() => { snd.soft(); setPineconeKey(''); setCloudinarySecret(''); supabase.auth.signOut(); setActiveTab('home'); showToast('👋 See you soon! Come back anytime.', 'bye'); }}>
                Sign out
              </button>
            </div>
          ) : (
            <button className="nav-signin-btn" onClick={() => { snd.open(); setShowLogin(true); }}>
              Sign in →
            </button>
          )}
        </div>
      </header>

      {/* ── MOBILE MENU DRAWER ────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="mobile-overlay" onClick={() => setMobileMenuOpen(false)}>
          <nav className="mobile-drawer" onClick={e => e.stopPropagation()}>
            <div className="mobile-drawer-top">
              <span className="mobile-drawer-logo">Enterprise<em>Lens</em></span>
              <button className="mobile-drawer-close" onClick={() => setMobileMenuOpen(false)}>✕</button>
            </div>
            {[
              {tab:'home',   label:'🏠 Home'},
              {tab:'search', label:'🔍 Search'},
              {tab:'upload', label:'☁️ Upload'},
              {tab:'blog',   label:'📝 Blog'},
              {tab:'docs',   label:'📖 Docs'},
            ].map(({tab,label}) => (
              <button
                key={tab}
                className={`mobile-nav-link${activeTab===tab?' active':''}`}
                onClick={() => nav(tab)}
              >{label}</button>
            ))}
            {session && (
              <button
                className={`mobile-nav-link${activeTab==='settings'?' active':''}`}
                onClick={() => nav('settings')}
              >⚙️ Settings</button>
            )}
            <div className="mobile-drawer-divider"/>
            <div className="mobile-drawer-foot">
              {session ? (
                <button className="mobile-signout-btn" onClick={() => { snd.soft(); setPineconeKey(''); setCloudinarySecret(''); supabase.auth.signOut(); setActiveTab('home'); setMobileMenuOpen(false); showToast('👋 See you soon!', 'bye'); }}>
                  Sign out
                </button>
              ) : (
                <button className="mobile-signin-btn" onClick={() => { snd.open(); setShowLogin(true); setMobileMenuOpen(false); }}>
                  Sign in →
                </button>
              )}
            </div>
          </nav>
        </div>
      )}

      {/* ── PAGES ─────────────────────────────────────────────── */}
      <main className="app-main">
        {activeTab === 'home'     && <Home     onNavigate={nav} session={session} />}
        {activeTab === 'search'   && <Search   API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} setSelectedImageUrl={setSelectedImageUrl} />}
        {activeTab === 'upload'   && <Upload   API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} categories={categories} fetchCategories={() => fetchCategories(cloudinarySecret)} />}
        {activeTab === 'blog'     && <Blog     onNavigate={nav} />}
        {activeTab === 'docs'     && <Docs     onNavigate={nav} />}
        {activeTab === 'settings' && session   && <Settings session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} />}
      </main>

      {/* ── LIGHTBOX ──────────────────────────────────────────── */}
      {selectedImageUrl && (
        <div className="lightbox-overlay" onClick={() => setSelectedImageUrl(null)}
          onWheel={(e) => setZoomScale(p => Math.min(Math.max(p+(e.deltaY<0?0.15:-0.15),0.5),5))}>
          <p className="lightbox-hint">Scroll to zoom · Click to close</p>
          <div className="lightbox-content" style={{transform:`scale(${zoomScale})`}} onClick={e=>e.stopPropagation()}>
            <img src={selectedImageUrl} alt="Fullscreen" className="lightbox-image"/>
          </div>
        </div>
      )}

      {/* ── LOGIN MODAL ───────────────────────────────────────── */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}

      {/* ── TOAST ─────────────────────────────────────────────── */}
      <div className={`app-toast${toast ? ' visible' : ''}${toast?.type === 'bye' ? ' bye' : toast?.type === 'welcome' ? ' welcome' : ''}`}>
        {toast?.msg}
      </div>
    </div>
  );
}