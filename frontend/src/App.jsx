// src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { supabase } from './supabaseClient';
import { GlobalDBProvider, useGlobalDB } from './context/GlobalDBContext';
import { snd, setSndMuted } from './utils/soundEngine';

import Home         from './components/home/Home';
import Search       from './components/search/Search';
import Upload       from './components/upload/Upload';
import Settings     from './components/settings/Settings';
import Blog         from './components/blog/Blog';
import Docs         from './components/docs/Docs';
import FileExplorer from './components/explorer/FileExplorer';
import PeopleView   from './components/people/PeopleView';
import AdminPage    from './components/admin/AdminPage';

import Navbar          from './components/layouts/Navbar';
import LoginModal      from './components/modals/LoginModal';
import OnboardingModal from './components/modals/OnboardingModal';

const API_BASE_URL = "https://adarshdrc-visual-search-api.hf.space";

const BLOG_PREVIEW = [
  {id:1, emoji:'🦊', tag:'Architecture', title:'Why We Split Face & Object Detection Into Two Lanes', date:'Mar 4'},
  {id:2, emoji:'🐙', tag:'Deep Dive',    title:'GhostFaceNet vs ArcFace: The 512-D Showdown', date:'Feb 18'},
  {id:3, emoji:'🦜', tag:'Infra',        title:'Migrating from FAISS to Pinecone in Production', date:'Jan 30'},
  {id:4, emoji:'🌿', tag:'Performance',  title:'How We Got Sub-10ms Query Latency at 50M Vectors', date:'Jan 12'},
];

function AppInner() {
  const [session,          setSession]          = useState(null);
  const [theme,            setTheme]            = useState(() => { try { return localStorage.getItem('el-theme')||'dark'; } catch { return 'dark'; } });
  const [activeTab,        setActiveTab]        = useState('home');
  const [categories,       setCategories]       = useState([]);
  const [pineconeKey,      setPineconeKey]      = useState('');
  const [cloudinarySecret, setCloudinarySecret] = useState('');
  const [savedAvatarUrl,   setSavedAvatarUrl]   = useState('');
  const [savedDisplayName, setSavedDisplayName] = useState('');
  const [isAdmin,          setIsAdmin]          = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [zoomScale,        setZoomScale]        = useState(1);
  const [showLogin,        setShowLogin]        = useState(false);
  const [blogDdOpen,       setBlogDdOpen]       = useState(false);
  const [blogHighlightId,  setBlogHighlightId]  = useState(null);
  const [mobileMenuOpen,   setMobileMenuOpen]   = useState(false);
  const [toast,            setToast]            = useState(null);
  const [isMuted,          setIsMuted]          = useState(false);
  const blogRef      = useRef(null);
  const blogCloseRef = useRef(null);
  const toastTimer   = useRef(null);

  const toggleMute = () => { setIsMuted(!isMuted); setSndMuted(!isMuted); if (isMuted) snd.toggle(); };
  const showToast = (msg, type='success') => { clearTimeout(toastTimer.current); setToast({ msg, type }); toastTimer.current = setTimeout(() => setToast(null), 3800); };
  const nav = (tab, blogId) => { snd.click(); setActiveTab(tab); setBlogDdOpen(false); setMobileMenuOpen(false); if (blogId !== undefined) setBlogHighlightId(blogId); };
  const toggleTheme = () => { snd.toggle(); setTheme(t => t==='dark'?'light':'dark'); };
  const isDark = theme === 'dark';

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user?.id) {
        supabase.from('user_settings').select('avatar_url, is_admin, display_name').eq('user_id', session.user.id).single()
          .then(({ data }) => {
            if (data?.avatar_url) setSavedAvatarUrl(data.avatar_url);
            if (data?.display_name) setSavedDisplayName(data.display_name);
            setIsAdmin(!!data?.is_admin);
          });
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' && s) {
        snd.login();
        showToast(`👋 Welcome back, ${s.user.user_metadata?.full_name?.split(' ')[0] || 'there'}!`, 'welcome');
        // Fetch saved profile (display_name, avatar) so Home shows the correct name immediately
        supabase.from('user_settings').select('avatar_url, is_admin, display_name').eq('user_id', s.user.id).single()
          .then(({ data }) => {
            if (data?.avatar_url)    setSavedAvatarUrl(data.avatar_url);
            if (data?.display_name) setSavedDisplayName(data.display_name);
            setIsAdmin(!!data?.is_admin);
          });
      }
      if (event === 'SIGNED_OUT') { setPineconeKey(''); setCloudinarySecret(''); setSavedDisplayName(''); setSavedAvatarUrl(''); setIsAdmin(false); }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchCategories = async (cldUrl) => {
    try {
      const fd = new FormData(); fd.append("user_cloudinary_url", (cldUrl !== undefined ? cldUrl : cloudinarySecret) || '');
      const res = await fetch(`${API_BASE_URL}/api/categories`, { method: 'POST', body: fd });
      if (res.ok) setCategories((await res.json()).categories || []);
    } catch {}
  };

  useEffect(() => { fetchCategories(cloudinarySecret); }, [cloudinarySecret]);
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); try { localStorage.setItem('el-theme', theme); } catch {} }, [theme]);
  useEffect(() => { if (selectedImageUrl) setZoomScale(1); }, [selectedImageUrl]);
  useEffect(() => {
    const h = (e) => { if (blogRef.current && !blogRef.current.contains(e.target)) setBlogDdOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <GlobalDBProvider session={session} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret}>
      <AppShell session={session} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} savedAvatarUrl={savedAvatarUrl} setSavedAvatarUrl={setSavedAvatarUrl} savedDisplayName={savedDisplayName} setSavedDisplayName={setSavedDisplayName} isAdmin={isAdmin} categories={categories} activeTab={activeTab} selectedImageUrl={selectedImageUrl} setSelectedImageUrl={setSelectedImageUrl} zoomScale={zoomScale} setZoomScale={setZoomScale} showLogin={showLogin} setShowLogin={setShowLogin} blogDdOpen={blogDdOpen} setBlogDdOpen={setBlogDdOpen} blogHighlightId={blogHighlightId} setBlogHighlightId={setBlogHighlightId} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} toast={toast} isMuted={isMuted} toggleMute={toggleMute} nav={nav} toggleTheme={toggleTheme} isDark={isDark} BLOG_PREVIEW={BLOG_PREVIEW} showToast={showToast} fetchCategories={fetchCategories} blogRef={blogRef} blogCloseRef={blogCloseRef} />
    </GlobalDBProvider>
  );
}

function AppShell({ session, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret, savedAvatarUrl, setSavedAvatarUrl, savedDisplayName, setSavedDisplayName, isAdmin, categories, activeTab, selectedImageUrl, setSelectedImageUrl, zoomScale, setZoomScale, showLogin, setShowLogin, blogDdOpen, setBlogDdOpen, blogHighlightId, setBlogHighlightId, mobileMenuOpen, setMobileMenuOpen, toast, isMuted, toggleMute, nav, toggleTheme, isDark, BLOG_PREVIEW, showToast, fetchCategories, blogRef, blogCloseRef }) {
  const { hasPersonalKeys, keysLoaded, personalPinecone, personalCloudinary } = useGlobalDB();

  useEffect(() => {
    if (activeTab === 'explorer' && !hasPersonalKeys) nav('home');
    if (activeTab === 'admin'    && !isAdmin)         nav('home');
  }, [hasPersonalKeys, isAdmin]);

  const effectivePinecone   = !session ? '' : (hasPersonalKeys ? personalPinecone   : '__blocked__');
  const effectiveCloudinary = !session ? '' : (hasPersonalKeys ? personalCloudinary : '__blocked__');

  return (
    <div className="app-root">
      {session && keysLoaded && !hasPersonalKeys && (
        <OnboardingModal session={session} API_BASE_URL={API_BASE_URL} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret} onSignOut={() => { setPineconeKey(''); setCloudinarySecret(''); supabase.auth.signOut(); showToast('👋 See you soon!', 'bye'); }} />
      )}
      
      <Navbar session={session} nav={nav} activeTab={activeTab} toggleTheme={toggleTheme} isDark={isDark} savedAvatarUrl={savedAvatarUrl} setShowLogin={setShowLogin} showFiles={!!(session && hasPersonalKeys)} isAdmin={isAdmin} showToast={showToast} setPineconeKey={setPineconeKey} setCloudinarySecret={setCloudinarySecret} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} blogDdOpen={blogDdOpen} setBlogDdOpen={setBlogDdOpen} BLOG_PREVIEW={BLOG_PREVIEW} blogRef={blogRef} blogCloseRef={blogCloseRef} />

      <main className="app-main">
        {activeTab === 'home'     && <Home     onNavigate={nav} session={session} savedAvatarUrl={savedAvatarUrl} savedDisplayName={savedDisplayName} />}
        {activeTab === 'search'   && <Search   API_BASE_URL={API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} setSelectedImageUrl={setSelectedImageUrl} session={session} />}
        {activeTab === 'upload'   && <Upload   API_BASE_URL={API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} categories={categories} fetchCategories={() => fetchCategories(effectiveCloudinary)} session={session} />}
        {activeTab === 'blog'     && <Blog     onNavigate={nav} highlightId={blogHighlightId} onHighlightConsumed={() => setBlogHighlightId(null)} />}
        {activeTab === 'docs'     && <Docs     onNavigate={nav} />}
        {activeTab === 'explorer' && session && <FileExplorer session={session} API_BASE_URL={API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} setSelectedImageUrl={setSelectedImageUrl} />}
        {activeTab === 'people'   && session && <PeopleView session={session} API_BASE_URL={API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} setSelectedImageUrl={setSelectedImageUrl} showToast={showToast} />}
        {activeTab === 'settings' && session && <Settings session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} onNavigate={nav} onAvatarUpdate={setSavedAvatarUrl} onNameUpdate={setSavedDisplayName} onAccountDeleted={() => { setSavedAvatarUrl(''); setSavedDisplayName(''); setPineconeKey(''); setCloudinarySecret(''); nav('home'); }} />}
        {activeTab === 'admin'    && session && isAdmin && <AdminPage session={session} />}
      </main>

      {selectedImageUrl && (
        <div className="lightbox-overlay" onClick={() => setSelectedImageUrl(null)} onWheel={(e) => setZoomScale(p => Math.min(Math.max(p+(e.deltaY<0?0.15:-0.15),0.5),5))}>
          <p className="lightbox-hint">Scroll to zoom · Click to close</p>
          <div className="lightbox-content" style={{transform:`scale(${zoomScale})`}} onClick={e=>e.stopPropagation()}><img src={selectedImageUrl} alt="Fullscreen" className="lightbox-image"/></div>
        </div>
      )}

      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
      <div className={`app-toast${toast ? ' visible' : ''}${toast?.type === 'bye' ? ' bye' : toast?.type === 'welcome' ? ' welcome' : ''}`}>{toast?.msg}</div>
      <button className={`mute-fab${isMuted ? ' muted' : ''}`} onClick={toggleMute} title={isMuted ? 'Unmute sounds' : 'Mute sounds'} aria-label={isMuted ? 'Unmute' : 'Mute'}>{isMuted ? '🔇' : '🔊'}</button>
    </div>
  );
}

export default function App() { return <AppInner />; }