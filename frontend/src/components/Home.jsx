// src/components/Home.jsx
import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import './Home.css';
import { ALL_BLOGS } from './Blog';
import { supabase } from '../supabaseClient';

/* ─── Scroll reveal hook ──────────────────────────────────────── */
function useReveal(threshold = 0.1) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add('is-visible'); obs.unobserve(el); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Sound engine ────────────────────────────────────────────── */
const snd = (() => {
  let ctx = null;
  const getCtx = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; };
  const play = (f, type='sine', dur=0.08, vol=0.15) => {
    try {
      const c=getCtx(), o=c.createOscillator(), g=c.createGain();
      o.connect(g); g.connect(c.destination); o.type=type;
      o.frequency.setValueAtTime(f,c.currentTime);
      o.frequency.exponentialRampToValueAtTime(f*0.84,c.currentTime+dur);
      g.gain.setValueAtTime(0,c.currentTime);
      g.gain.linearRampToValueAtTime(vol,c.currentTime+0.005);
      g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+dur);
      o.start(c.currentTime); o.stop(c.currentTime+dur+0.02);
    } catch {}
  };
  return {
    hover:   () => play(660,'sine',0.04,0.055),
    click:   () => play(440,'triangle',0.07,0.14),
    blogHov: () => play(780,'sine',0.035,0.048),
  };
})();

/* ─── Arrow SVG ───────────────────────────────────────────────── */
const Arrow = () => (
  <svg viewBox="0 0 28 18" fill="none">
    <path d="M0 9H24M24 9L17 2M24 9L17 16" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="arrow-path"/>
  </svg>
);

/* ─── Greeting ────────────────────────────────────────────────── */
function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return { text: 'Good Morning',   emoji: '🌅' };
  if (h >= 12 && h < 17) return { text: 'Good Afternoon', emoji: '☀️'  };
  if (h >= 17 && h < 21) return { text: 'Good Evening',   emoji: '🌆' };
  return                          { text: 'Good Night',    emoji: '🌙' };
}

/* ─── Data ────────────────────────────────────────────────────── */
const STEPS_LEFT = [
  { color:'color-lime',  icon:'🖼️', name:'Input Image',  sub:'JPG · PNG · WebP' },
  { color:'color-sky',   icon:'☁️',  name:'Cloudinary',   sub:'CDN · Auto-format' },
  { color:'color-coral', icon:'🔍',  name:'SCRFD-10GF',   sub:'Face detection · 1280px' },
];
const STEPS_BRANCH = [
  { color:'color-pink', icon:'👤', name:'Face Lane',   sub:'ArcFace-R100 + AdaFace · 1024-D' },
  { color:'color-sky',  icon:'🎯', name:'Object Lane', sub:'SigLIP + DINOv2 · 1536-D' },
];
const STEPS_RIGHT = [
  { color:'color-mint',   icon:'🌲', name:'Pinecone',  sub:'Vector DB · ANN · cosine' },
  { color:'color-yellow', icon:'✨', name:'Top-K',     sub:'Ranked matches · ms latency' },
];

const FEATURED_BLOGS = [
  {
    id:1, emoji:'🦊', tag:'Architecture', tagColor:'#927000',
    thumbBg:'linear-gradient(135deg,rgba(255,213,0,0.18),rgba(255,213,0,0.36))',
    title:'Why We Split Face & Object Detection Into Two Separate AI Lanes',
    excerpt:"Most search engines shove everything into one embedding model. We found out the hard way why that's a terrible idea for biometric data.",
    date:'Mar 4, 2025', read:'8 min read',
  },
  {
    id:2, emoji:'🐙', tag:'Deep Dive', tagColor:'#ff5533',
    thumbBg:'linear-gradient(135deg,rgba(255,85,51,0.12),rgba(255,85,51,0.25))',
    title:'ArcFace-R100 vs AdaFace IR-50: Building a 1024-D Fusion Vector',
    excerpt:'Why we fuse two 512-D face models into one 1024-D vector — and the accuracy gains that made it worth it.',
    date:'Feb 18, 2025', read:'5 min read',
  },
  {
    id:3, emoji:'🦜', tag:'Infrastructure', tagColor:'#2a84ff',
    thumbBg:'linear-gradient(135deg,rgba(42,132,255,0.12),rgba(42,132,255,0.25))',
    title:'Migrating from FAISS to Pinecone in Production',
    excerpt:'Zero downtime, 2x query speed, and we only broke things twice.',
    date:'Jan 30, 2025', read:'6 min read',
  },
];

const SOCIALS = [
  { cls:'github',     icon:'🐙', platform:'GitHub',       handle:'Adarsh-Works-In-Data',       href:'https://github.com/Adarsh-Works-In-Data' },
  { cls:'huggingface',icon:'🤗', platform:'Hugging Face', handle:'AdarshDRC',                   href:'https://huggingface.co/AdarshDRC' },
  { cls:'linkedin',   icon:'💼', platform:'LinkedIn',     handle:'adarsh-ambastha',             href:'https://www.linkedin.com/in/adarsh-ambastha-05b2601a6/' },
  { cls:'email',      icon:'✉️',  platform:'Email',        handle:'adarshworksindata@gmail.com', href:'mailto:adarshworksindata@gmail.com' },
];

/* ═══════════════════════════════════════════════════════════════
   HOME BLOG MODAL
═══════════════════════════════════════════════════════════════ */
function HomeBlogModal({ post, onClose }) {
  useEffect(() => {
    if (!post) return;
    const y = window.scrollY;
    document.body.style.position  = 'fixed';
    document.body.style.top       = `-${y}px`;
    document.body.style.width     = '100%';
    document.body.style.overflowY = 'scroll';
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('keydown', esc);
      document.body.style.position  = '';
      document.body.style.top       = '';
      document.body.style.width     = '';
      document.body.style.overflowY = '';
      window.scrollTo(0, y);
    };
  }, [post]);

  if (!post) return null;

  return ReactDOM.createPortal(
    <div
      className="hbm-overlay open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="hbm-modal" onClick={e => e.stopPropagation()}>
        <div className="hbm-hero" style={{ background: post.thumbBg }}>
          <span className="hbm-emoji">{post.emoji}</span>
          <button className="hbm-close" onClick={onClose}>✕</button>
        </div>
        <div className="hbm-body">
          <span className="hbm-tag" style={post.tagStyle}>{post.tag}</span>
          <h2 className="hbm-title">{post.title}</h2>
          <div className="hbm-meta">
            <span>📅 {post.date}</span>
            <span>⏱ {post.read}</span>
          </div>
          <div className="hbm-content" dangerouslySetInnerHTML={{ __html: post.content }} />
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ═══════════════════════════════════════════════════════════════
   HOME PAGE
═══════════════════════════════════════════════════════════════ */
export default function Home({ onNavigate, session, savedAvatarUrl }) {
  const [activeBlog, setActiveBlog] = useState(null);

  const archTitleRef = useReveal(0.1);
  const pipelineRef  = useReveal(0.06);
  const capRef       = useReveal(0.08);
  const techRef      = useReveal(0.08);
  const blogTitleRef = useReveal(0.1);
  const blogGridRef  = useReveal(0.06);
  const socialRef    = useReveal(0.08);
  const footerRef    = useReveal(0.04);

  const [isNewUser, setIsNewUser] = useState(false);

  // Determine if new user — check if user_settings row exists
  // Deleted account → row removed → treated as new user on next login
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('user_settings')
      .select('user_id')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data, error }) => {
        // No row = new user (first login or after account deletion)
        setIsNewUser(!data || !!error);
      });
  }, [session?.user?.id]);

  const greeting  = getGreeting();
  const displayName = session?.user?.user_metadata?.full_name?.split(' ')[0]
    || session?.user?.email?.split('@')[0]
    || null;
  const avatarUrl = savedAvatarUrl
    || session?.user?.user_metadata?.avatar_url
    || (session ? `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64` : null);

  return (
    <div className="home-view animate-fade-in">

      {/* ══ HERO ════════════════════════════════════════════════ */}
      <section className="home-hero reveal-hero is-visible">
        <div className="hero-blob" />
        <div className="hero-top-row">
          <div className="hero-left">
            <div className="hero-badge reveal-child" style={{'--d':'0ms'}}>🔍 System Overview · v4.0</div>
            <h1 className="hero-title reveal-child" style={{'--d':'110ms'}}>
              Next-Gen<br /><em>Visual Search</em><br />Engine
            </h1>
            <p className="hero-desc reveal-child" style={{'--d':'220ms'}}>
              Enterprise Lens uses a <strong>Two-Lane AI Architecture</strong> to process massive
              image datasets — separating human biometrics from object semantics for unparalleled
              precision in reverse image search.
            </p>
            <div className="hero-stats reveal-child" style={{'--d':'330ms'}}>
              <div className="stat-pill"><span className="stat-num">1024-D</span><span className="stat-label">Face Vectors</span></div>
              <div className="stat-pill"><span className="stat-num">1536-D</span><span className="stat-label">Object Vectors</span></div>
              <div className="stat-pill"><span className="stat-num">&lt;10ms</span><span className="stat-label">Query Time</span></div>
              <div className="stat-pill"><span className="stat-num">2 Lanes</span><span className="stat-label">Architecture</span></div>
            </div>
            <div className="hero-cta-row reveal-child" style={{'--d':'420ms'}}>
              <button className="hero-cta-primary" onClick={() => { snd.click(); onNavigate?.('search'); }}>
                Try Smart Search →
              </button>
              <button className="hero-cta-secondary" onClick={() => { snd.click(); onNavigate?.('blog'); }}>
                Read the Blog
              </button>
            </div>
          </div>

          {/* Right side: welcome card if logged in, animal cards if not */}
          <div className="hero-animals">
            {session ? (
              /* ── Inline Welcome Card ──────────────────────── */
              <div className="hero-welcome-card reveal-child" style={{'--d':'240ms'}}>
                <div className="hwc-top">
                  <img className="hwc-avatar" src={avatarUrl} alt="avatar" />
                  <div className="hwc-text">
                    <span className="hwc-greeting">
                      {isNewUser
                        ? '👋 Welcome'
                        : `${greeting.emoji} ${greeting.text}`}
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
              /* ── Animal Cards (logged out) ────────────────── */
              <>
                {[
                  ['🦊','Rusty the Fox',   'Handles face detection 🕵️'],
                  ['🐧','Pip the Penguin', 'Runs the GPU farm 🔥'],
                  ['🦦','Otto the Otter',  'Keeps vectors warm 🗄️'],
                ].map(([e,n,r],i) => (
                  <div className="animal-card reveal-child" style={{'--d':`${i*120+240}ms`}} key={n} onMouseEnter={() => snd.hover()}>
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

      <div className="wave-divider"><hr /></div>

      {/* ══ ARCHITECTURE ════════════════════════════════════════ */}
      <section className="arch-section" id="section-arch">
        <div className="reveal-slideup" ref={archTitleRef}>
          <span className="section-tag">// how it works</span>
          <h2 className="section-title">The Pipeline, <span>Visualised</span></h2>
        </div>
        <div className="arch-pipeline reveal-pipeline" ref={pipelineRef}>
          {STEPS_LEFT.map((s,i) => (
            <React.Fragment key={s.name}>
              <div className="arch-step pipe-child" style={{'--pi':i}}>
                <div className={`step-card ${s.color}`} onMouseEnter={() => snd.hover()}>
                  <div className="step-icon">{s.icon}</div>
                  <div className="step-name">{s.name}</div>
                  <div className="step-sub">{s.sub}</div>
                </div>
              </div>
              <div className="arch-arrow pipe-child" style={{'--pi':i+0.6}}><Arrow /></div>
            </React.Fragment>
          ))}
          <div className="arch-branches pipe-child" style={{'--pi':3}}>
            {STEPS_BRANCH.map(s => (
              <div className="arch-branch" key={s.name}>
                <div className={`step-card ${s.color}`} onMouseEnter={() => snd.hover()}>
                  <div className="step-icon">{s.icon}</div>
                  <div className="step-name">{s.name}</div>
                  <div className="step-sub">{s.sub}</div>
                </div>
                <div className="arch-arrow"><Arrow /></div>
              </div>
            ))}
          </div>
          <div className="arch-merge pipe-child" style={{'--pi':4}}><div className="merge-dot" /></div>
          <div className="arch-arrow pipe-child" style={{'--pi':4.5}}><Arrow /></div>
          {STEPS_RIGHT.map((s,i) => (
            <React.Fragment key={s.name}>
              {i > 0 && <div className="arch-arrow pipe-child" style={{'--pi':5+i-0.4}}><Arrow /></div>}
              <div className="arch-step pipe-child" style={{'--pi':5+i}}>
                <div className={`step-card ${s.color}`} onMouseEnter={() => snd.hover()}>
                  <div className="step-icon">{s.icon}</div>
                  <div className="step-name">{s.name}</div>
                  <div className="step-sub">{s.sub}</div>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ CAPABILITIES ════════════════════════════════════════ */}
      <section className="capabilities-section" id="section-cap">
        <div className="reveal-section-wrap" ref={capRef}>
          <span className="section-tag">// capabilities</span>
          <h2 className="section-title">What It <span>Does</span></h2>
          <div className="capabilities-grid">
            <div className="cap-card current-cap reveal-fromleft">
              <span className="cap-tag">✅ Live Now</span>
              <div className="cap-icon">🦊</div>
              <h3>Currently Excels At</h3>
              <p>Highly accurate semantic retrieval for <strong>Animals, Scenery, Furniture, and general Objects</strong>. Sub-10ms Pinecone queries across million-scale vector datasets.</p>
            </div>
            <div className="cap-card future-cap reveal-fromright">
              <span className="cap-tag">✅ Live Now</span>
              <div className="cap-icon">🦾</div>
              <h3>Face Recognition</h3>
              <p>Production-grade identity search using <strong>SCRFD-10GF + ArcFace-R100 + AdaFace IR-50</strong>. Multi-scale detection at 1280px, 1024-D fused vectors — finds the same person across thousands of images.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ TECH STACK ══════════════════════════════════════════ */}
      <section className="tech-stack-section" id="section-tech">
        <div className="reveal-section-wrap" ref={techRef}>
          <span className="section-tag">// the stack</span>
          <h2 className="section-title">Powered <span>By</span></h2>
          <div className="tech-grid">
            {[
              { logos:[<img key="r" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" />, <img key="f" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" alt="FastAPI" />], name:'FastAPI & React', desc:'Async Python backend paired with a snappy React SPA frontend.' },
              { logos:[<img key="p" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg" alt="PyTorch" />], name:'PyTorch + InsightFace', desc:'ArcFace-R100 + AdaFace IR-50 fused 1024-D face vectors. SigLIP + DINOv2 1536-D object vectors.' },
              { logos:[<span key="c" style={{fontSize:'1.8rem'}}>☁️</span>], name:'Cloudinary', desc:'Blazing-fast image CDN, auto-format transformations, and storage at scale.' },
              { logos:[<span key="pc" className="text-logo">🌲 PC</span>], name:'Pinecone', desc:'Managed vector DB — separate indexes for face (1024-D) and object (1536-D) vectors.' },
            ].map((c,i) => (
              <div className="tech-card reveal-popcard" style={{'--ci':i}} key={c.name} onMouseEnter={() => snd.hover()}>
                <div className="tech-logos">{c.logos}</div>
                <h3>{c.name}</h3>
                <p>{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ FEATURED BLOGS ══════════════════════════════════════ */}
      <section className="blog-section" id="section-blog">
        <div className="reveal-slideup" ref={blogTitleRef}>
          <div className="blog-header">
            <div>
              <span className="section-tag">// from the lab</span>
              <h2 className="section-title" style={{marginBottom:0}}>Featured <span>Posts</span></h2>
            </div>
            <button className="blog-see-all" onClick={() => { snd.click(); onNavigate?.('blog'); }}>
              All posts →
            </button>
          </div>
        </div>
        <div className="blog-grid reveal-blogcards" ref={blogGridRef}>
          {FEATURED_BLOGS.map((b,i) => (
            <div
              className="blog-card reveal-blogcard"
              style={{'--bi':i}}
              key={b.id}
              onClick={() => { snd.click(); setActiveBlog(ALL_BLOGS.find(p => p.id === b.id)); }}
              onMouseEnter={() => snd.blogHov()}
            >
              <div className="blog-thumb" style={{background:b.thumbBg}}>{b.emoji}</div>
              <div className="blog-body">
                <span className="blog-tag" style={{color:b.tagColor}}>{b.tag}</span>
                <h3 className="blog-title">{b.title}</h3>
                <p className="blog-excerpt">{b.excerpt}</p>
                <div className="blog-meta">
                  <span className="blog-date">{b.date}</span>
                  <span className="blog-read">{b.read}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ SOCIAL ══════════════════════════════════════════════ */}
      <section className="social-section" id="section-social">
        <div className="reveal-scale" ref={socialRef}>
          <div className="social-inner">
            <div className="social-left">
              <span className="social-eyebrow">// the builder</span>
              <h2 className="social-title">Building <em>AI</em><br />that actually<br />ships 🚀</h2>
              <p className="social-desc">
                AI Engineer with a foundation in <strong>Data Science</strong> (Masters) and
                <strong> Computer Science</strong> (Bachelors), focused on shipping
                production-ready machine learning systems.
              </p>
              <p className="social-desc" style={{marginTop:'12px'}}>
                Currently building intelligent vision systems at <strong>DRC Systems</strong>.
                Passionate about <strong>practical AI</strong> — vector search, computer vision,
                and making complex models accessible to everyone. 🐧
              </p>
            </div>
            <div className="social-right">
              <div className="social-grid">
                {SOCIALS.map((s,i) => (
                  <a key={s.cls} className={`social-card ${s.cls} reveal-socialcard`}
                    style={{'--si':i}} href={s.href}
                    onMouseEnter={() => snd.hover()} onClick={() => snd.click()}>
                    <span className="social-icon">{s.icon}</span>
                    <div>
                      <span className="social-platform">{s.platform}</span>
                      <span className="social-handle">{s.handle}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ FOOTER ══════════════════════════════════════════════ */}
      <footer className="app-footer reveal-slideup" ref={footerRef}>
        <div className="footer-left">
          <span className="footer-mascot">🦦</span>
          <p className="footer-text">
            With the Grace of <span className="author-name">Guru, Gopal &amp; Gauranga</span>
            <br />Designed &amp; Engineered by <span className="author-name">Adarsh</span>
          </p>
        </div>
        <span className="footer-right">Enterprise Lens · v2.0 · 2026</span>
      </footer>

      {/* ══ INLINE BLOG MODAL ═══════════════════════════════════ */}
      <HomeBlogModal post={activeBlog} onClose={() => setActiveBlog(null)} />
    </div>
  );
}