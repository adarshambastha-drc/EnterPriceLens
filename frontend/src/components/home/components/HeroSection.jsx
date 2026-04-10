// src/assets/components/home/components/HeroSection.jsx
import React from 'react';
import snd from '../utils/sound';

function HeroSection({ session, isNewUser, greeting, displayName, avatarUrl, onNavigate }) {
  return (
    <section className="home-hero reveal-hero is-visible">
      <div className="hero-blob" />
      <div className="hero-top-row">
        <div className="hero-left">
          <div className="hero-badge reveal-child" style={{ '--d': '0ms' }}>🔍 System Overview · v4.0</div>
          <h1 className="hero-title reveal-child" style={{ '--d': '110ms' }}>
            Next-Gen<br /><em>Visual Search</em><br />Engine
          </h1>
          <p className="hero-desc reveal-child" style={{ '--d': '220ms' }}>
            Enterprise Lens uses a <strong>Two-Lane AI Architecture</strong> to process massive
            image datasets — separating human biometrics from object semantics for unparalleled
            precision in reverse image search.
          </p>
          <div className="hero-stats reveal-child" style={{ '--d': '330ms' }}>
            <div className="stat-pill"><span className="stat-num">1024-D</span><span className="stat-label">Face Vectors</span></div>
            <div className="stat-pill"><span className="stat-num">1536-D</span><span className="stat-label">Object Vectors</span></div>
            <div className="stat-pill"><span className="stat-num">&lt;10ms</span><span className="stat-label">Query Time</span></div>
            <div className="stat-pill"><span className="stat-num">2 Lanes</span><span className="stat-label">Architecture</span></div>
          </div>
          <div className="hero-cta-row reveal-child" style={{ '--d': '420ms' }}>
            <button className="hero-cta-primary" onClick={() => { snd.click(); onNavigate?.('search'); }}>
              Try Smart Search →
            </button>
            <button className="hero-cta-secondary" onClick={() => { snd.click(); onNavigate?.('blog'); }}>
              Read the Blog
            </button>
          </div>
        </div>

        <div className="hero-animals">
          {session ? (
            <div className="hero-welcome-card reveal-child" style={{ '--d': '240ms' }}>
              <div className="hwc-top">
                <img className="hwc-avatar" src={avatarUrl} alt="avatar" />
                <div className="hwc-text">
                  <span className="hwc-greeting">
                    {isNewUser ? '👋 Welcome' : `${greeting.emoji} ${greeting.text}`}
                  </span>
                  <span className="hwc-name">{displayName || 'there'}!</span>
                </div>
              </div>
              <p className="hwc-sub">
                {isNewUser
                  ? "Let's get you set up! Add your API keys to unlock all features."
                  : "Your Enterprise Lens is ready. What are we searching today?"}
              </p>
              <div className="hwc-actions">
                {isNewUser ? (
                  <>
                    <button className="hwc-btn primary" onClick={() => { snd.click(); onNavigate?.('settings'); }}>
                      ⚙️ Setup Account
                    </button>
                    <button className="hwc-btn ghost" onClick={() => { snd.click(); onNavigate?.('search'); }}>
                      🔍 Explore
                    </button>
                  </>
                ) : (
                  <>
                    <button className="hwc-btn primary" onClick={() => { snd.click(); onNavigate?.('search'); }}>
                      🔍 Search
                    </button>
                    <button className="hwc-btn secondary" onClick={() => { snd.click(); onNavigate?.('upload'); }}>
                      ☁️ Upload
                    </button>
                    <button className="hwc-btn ghost" onClick={() => { snd.click(); onNavigate?.('settings'); }}>
                      ⚙️ Settings
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              {[
                ['🦊', 'Rusty the Fox', 'Handles face detection 🕵️'],
                ['🐧', 'Pip the Penguin', 'Runs the GPU farm 🔥'],
                ['🦦', 'Otto the Otter', 'Keeps vectors warm 🗄️'],
              ].map(([e, n, r], i) => (
                <div className="animal-card reveal-child" style={{ '--d': `${i * 120 + 240}ms` }} key={n} onMouseEnter={() => snd.hover()}>
                  <span className="animal-emoji">{e}</span>
                  <div className="animal-text">
                    <span className="animal-name">{n}</span>
                    <span className="animal-role">{r}</span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeroSection;