// src/App.jsx
import React, { useState, useEffect } from 'react';
import './App.css';
import { supabase } from './supabaseClient'; 

// --- Components ---
import Home from './components/Home';
import Search from './components/Search';
import Upload from './components/Upload';
import Settings from './components/Settings';

const API_BASE_URL = "http://127.0.0.1:8000"; 

export default function App() {
  const [session, setSession] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [activeTab, setActiveTab] = useState('home'); 
  
  const [categories, setCategories] = useState([]);
  const [pineconeKey, setPineconeKey] = useState('');
  const [cloudinarySecret, setCloudinarySecret] = useState('');
  
  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);

  // --- Auth Listeners ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => subscription.unsubscribe();
  }, []);

  // --- Fetch User Keys ---
  useEffect(() => {
    if (session) {
      const fetchSettings = async () => {
        const { data } = await supabase.from('user_settings').select('pinecone_key, cloudinary_secret').eq('user_id', session.user.id).single();
        if (data) { setPineconeKey(data.pinecone_key || ''); setCloudinarySecret(data.cloudinary_secret || ''); }
      };
      fetchSettings();
    } else {
      setPineconeKey(''); setCloudinarySecret('');
    }
  }, [session]);

  // --- Fetch Categories ---
  const fetchCategories = async () => {
    if (session && !cloudinarySecret) { setCategories([]); return; }
    try {
      const formData = new FormData();
      formData.append("user_cloudinary_url", cloudinarySecret || "");
      const res = await fetch(`${API_BASE_URL}/api/categories`, { method: "POST", body: formData });
      if (res.ok) { const data = await res.json(); if (data.categories) setCategories(data.categories); }
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchCategories(); }, [session, cloudinarySecret]);

  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);
  useEffect(() => { if (selectedImageUrl) setZoomScale(1); }, [selectedImageUrl]);

  return (
    <div className="app-wrapper">
      <div className="ambient-glow glow-1"></div>
      <div className="ambient-glow glow-2"></div>

      <div className="app-container">
       {/* --- HEADER --- */}
        <header className="header-container glass-panel">
          <div className="logo-section">
            {/* --- RESTORED LOGO SVG --- */}
            <svg className="app-logo" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            
            <h1 className="title">Enterprise Lens</h1>
            {session && <span className="badge-pro" style={{marginLeft:'10px', fontSize:'0.7rem', background:'var(--primary)', padding:'2px 8px', borderRadius:'10px', color:'white', fontWeight: 'bold'}}>PRO</span>}
          </div>

          <nav className="tab-navigation">
            <button className={`tab-btn ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>🏠 Home</button>
            <button className={`tab-btn ${activeTab === 'search' ? 'active' : ''}`} onClick={() => setActiveTab('search')}>🔍 Smart Search</button>
            <button className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`} onClick={() => setActiveTab('upload')}>☁️ Upload Data</button>
            {session && <button className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>⚙️ Settings</button>}
          </nav>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '🌙' : '☀️'}</button>
            {session ? (
              <button className="theme-toggle" style={{ color: 'var(--primary)', fontWeight: 'bold' }} onClick={() => { supabase.auth.signOut(); setActiveTab('home'); }}>Logout</button>
            ) : (
              <button className="theme-toggle" style={{ color: 'var(--primary)', fontWeight: 'bold' }} onClick={() => supabase.auth.signInWithOAuth({ provider: 'google' })}>Login</button>
            )}
          </div>
        </header>

        {/* --- TAB ROUTER --- */}
        {activeTab === 'home' && <Home />}
        {activeTab === 'search' && <Search API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} setSelectedImageUrl={setSelectedImageUrl} />}
        {activeTab === 'upload' && <Upload API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} cloudinarySecret={cloudinarySecret} categories={categories} fetchCategories={fetchCategories} />}
        {activeTab === 'settings' && session && <Settings session={session} API_BASE_URL={API_BASE_URL} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} />}

      </div>

      {/* --- LIGHTBOX (Global Overlay) --- */}
      {selectedImageUrl && (
        <div className="lightbox-overlay" onClick={() => setSelectedImageUrl(null)} onWheel={(e) => setZoomScale(p => Math.min(Math.max(p + (e.deltaY < 0 ? 0.15 : -0.15), 0.5), 5))}>
          <div className="lightbox-content" style={{ transform: `scale(${zoomScale})` }} onClick={(e) => e.stopPropagation()}>
            <img src={selectedImageUrl} alt="Fullscreen" className="lightbox-image" />
          </div>
        </div>
      )}
    </div>
  );
}