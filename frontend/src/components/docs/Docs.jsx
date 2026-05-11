// src/features/docs/Docs.jsx
import React, { useState } from 'react';
import UploadSection from './components/UploadSection';
import SearchSection from './components/SearchSection';
import LoginSection from './components/LoginSection';
import CloudinarySection from './components/CloudinarySection';
import PineconeSection from './components/PineconeSection';
import FacialSection from './components/FacialSection';

// 👇 Your untouched CSS file
import './Docs.css';

const SECTIONS = [
  { id: 'upload',     icon: '☁️', label: 'How to Upload'        },
  { id: 'search',     icon: '🔍', label: 'How to Search'        },
  { id: 'login',      icon: '🔐', label: 'Login & PRO Benefits' },
  { id: 'cloudinary', icon: '🌩️', label: 'Set Up Cloudinary'    },
  { id: 'pinecone',   icon: '🌲', label: 'Set Up Pinecone'      },
  { id: 'facial',     icon: '👤', label: 'Facial Recognition'   },
];

export default function Docs({ onNavigate }) {
  const [active, setActive] = useState('upload');

  const panels = {
    upload:     <UploadSection onNavigate={onNavigate} />,
    search:     <SearchSection onNavigate={onNavigate} />,
    login:      <LoginSection onNavigate={onNavigate} />,
    cloudinary: <CloudinarySection />,
    pinecone:   <PineconeSection />,
    facial:     <FacialSection />,
  };

  return (
    <div className="docs-page page-fade">
      <div className="docs-header">
        <div className="docs-header-inner">
          <span className="docs-eyebrow">// documentation</span>
          <h1 className="docs-title">How to use <em>Enterprise Lens</em></h1>
          <p className="docs-subtitle">Everything you need to know — from uploading your first image to setting up your own private AI search engine.</p>
        </div>
      </div>

      <div className="docs-layout">
        <nav className="docs-nav">
          {SECTIONS.map(s => (
            <button key={s.id} className={`docs-nav-item ${active === s.id ? 'active' : ''}`} onClick={() => setActive(s.id)}>
              <span className="docs-nav-icon">{s.icon}</span><span className="docs-nav-label">{s.label}</span>
            </button>
          ))}
          <div className="docs-nav-divider" />
          <a className="docs-nav-item docs-nav-external" href="https://huggingface.co/AdarshDRC" target="_blank" rel="noreferrer">
            <span className="docs-nav-icon">🤗</span><span className="docs-nav-label">HuggingFace Models</span>
          </a>
        </nav>

        <div className="docs-content">
          {panels[active]}
        </div>
      </div>
    </div>
  );
}