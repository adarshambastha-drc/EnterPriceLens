import React, { useState, useEffect, useRef } from 'react';
import './Home.css';

/* ─────────────────────────────────────────────────────────────────
   useReveal — attaches an IntersectionObserver to a ref.
   When element enters viewport, adds class "is-visible".
   `delay` optional extra CSS delay (ms) for staggered children.
───────────────────────────────────────────────────────────────── */
function useReveal(options = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add('is-visible'); obs.unobserve(el); } },
      { threshold: 0.12, ...options }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ── Arrow SVG ───────────────────────────────────────────────── */
const Arrow = () => (
  <svg viewBox="0 0 28 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 9H24M24 9L17 2M24 9L17 16" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="arrow-path"/>
  </svg>
);

/* ── Data ────────────────────────────────────────────────────── */
const BLOGS = [
  { emoji:'🦊', tag:'Architecture',  title:'Why We Split Face & Object Detection Into Two Separate AI Lanes', excerpt:"Most search engines shove everything into one embedding model. We found out the hard way why that's a terrible idea for biometric data.", date:'Mar 4, 2025', read:'8 min read' },
  { emoji:'🐙', tag:'Deep Dive',     title:'GhostFaceNet vs ArcFace: The 512-D Showdown', excerpt:'We benchmarked both extensively on our dataset. The results surprised us.', date:'Feb 18, 2025', read:'5 min read' },
  { emoji:'🦜', tag:'Infrastructure',title:'Migrating from FAISS to Pinecone in Production', excerpt:'Zero downtime, 2x query speed, and we only broke things twice.', date:'Jan 30, 2025', read:'6 min read' },
];
const SOCIALS = [
  { cls:'github',   icon:'🐙', platform:'GitHub',    handle:'@adarsh-dev',     href:'#' },
  { cls:'twitter',  icon:'🐦', platform:'Twitter/X', handle:'@adarsh_builds',  href:'#' },
  { cls:'linkedin', icon:'💼', platform:'LinkedIn',  handle:'in/adarsh-dev',   href:'#' },
  { cls:'email',    icon:'✉️',  platform:'Email',     handle:'adarsh@lens.dev', href:'#' },
];

/* ── Pipeline steps ──────────────────────────────────────────── */
const STEPS_LEFT = [
  { color:'color-lime',  icon:'🖼️', name:'Input Image',  sub:'jpg · png · webp' },
  { color:'color-sky',   icon:'☁️', name:'Cloudinary',    sub:'CDN + Transform'  },
  { color:'color-coral', icon:'🧠', name:'Smart Router',  sub:'RetinaFace detect' },
];
const STEPS_BRANCH = [
  { color:'color-pink', icon:'👤', name:'Face Lane',   sub:'GhostFaceNet 512-D' },
  { color:'color-sky',  icon:'🎯', name:'Object Lane', sub:'SigLIP + DINOv2'   },
];
const STEPS_RIGHT = [
  { color:'color-mint',   icon:'🌲', name:'Pinecone', sub:'Vector DB · ANN' },
  { color:'color-yellow', icon:'✨', name:'Results',   sub:'Top-K matches'   },
];

/* ══════════════════════════════════════════════════════════════ */
export default function Home() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('el-theme') === 'dark'; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { localStorage.setItem('el-theme', dark ? 'dark' : 'light'); } catch {}
  }, [dark]);

  /* per-section reveal refs */
  const heroRef      = useReveal();
  const archTitleRef = useReveal();
  const pipelineRef  = useReveal();
  const capRef       = useReveal();
  const techRef      = useReveal();
  const blogTitleRef = useReveal();
  const blogGridRef  = useReveal();
  const socialRef    = useReveal();
  const footerRef    = useReveal();

  return (
    <div className="home-view animate-fade-in">

      {/* ── THEME TOGGLE ───────────────────────────────────────── */}
      <button className="theme-toggle" onClick={() => setDark(d => !d)}
        aria-label="Toggle dark mode">
        <span className="toggle-track">
          <span className="toggle-thumb">{dark ? '🌙' : '☀️'}</span>
        </span>
        <span className="toggle-label">{dark ? 'Dark' : 'Light'}</span>
      </button>

      {/* ══ HERO — fade-up on load ════════════════════════════════ */}
      <section className="home-hero reveal-hero is-visible" ref={heroRef}>
        <div className="hero-blob" />
        <div className="hero-top-row">
          <div className="hero-left">
            <div className="hero-badge reveal-child" style={{'--d':'0ms'}}>🔍 System Overview · v2.0</div>
            <h1 className="hero-title reveal-child" style={{'--d':'100ms'}}>
              Next-Gen<br /><em>Visual Search</em><br />Engine
            </h1>
            <p className="hero-desc reveal-child" style={{'--d':'200ms'}}>
              Enterprise Lens uses a <strong>Two-Lane AI Architecture</strong> to process massive image datasets — separating human biometrics from object semantics for unparalleled precision in reverse image search.
            </p>
            <div className="hero-stats reveal-child" style={{'--d':'300ms'}}>
              <div className="stat-pill"><span className="stat-num">512-D</span><span className="stat-label">Embeddings</span></div>
              <div className="stat-pill"><span className="stat-num">&lt;10ms</span><span className="stat-label">Query Time</span></div>
              <div className="stat-pill"><span className="stat-num">2 Lanes</span><span className="stat-label">Architecture</span></div>
            </div>
          </div>
          <div className="hero-animals">
            {[['🦊','Rusty the Fox','Handles face detection 🕵️'],
              ['🐧','Pip the Penguin','Runs the GPU farm 🔥'],
              ['🦦','Otto the Otter','Keeps vectors warm 🗄️']].map(([e,n,r],i) => (
              <div className="animal-card reveal-child" style={{'--d':`${i*120+200}ms`}} key={n}>
                <span className="animal-emoji">{e}</span>
                <div className="animal-text">
                  <span className="animal-name">{n}</span>
                  <span className="animal-role">{r}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ ARCHITECTURE — title slides up, pipeline slides in from left ═ */}
      <section className="arch-section">
        <div className="reveal-slideup" ref={archTitleRef}>
          <span className="section-tag">// how it works</span>
          <h2 className="section-title">The Pipeline, <span>Visualised</span></h2>
        </div>

        {/* pipeline: each step staggers in left→right */}
        <div className="arch-pipeline reveal-pipeline" ref={pipelineRef}>
          {STEPS_LEFT.map((s, i) => (
            <React.Fragment key={s.name}>
              <div className="arch-step pipe-child" style={{'--pi': i}}>
                <div className={`step-card ${s.color}`}>
                  <div className="step-icon">{s.icon}</div>
                  <div className="step-name">{s.name}</div>
                  <div className="step-sub">{s.sub}</div>
                </div>
              </div>
              <div className="arch-arrow pipe-child" style={{'--pi': i + 0.6}}><Arrow /></div>
            </React.Fragment>
          ))}

          <div className="arch-branches pipe-child" style={{'--pi': 3}}>
            {STEPS_BRANCH.map((s, i) => (
              <div className="arch-branch" key={s.name}>
                <div className={`step-card ${s.color}`}>
                  <div className="step-icon">{s.icon}</div>
                  <div className="step-name">{s.name}</div>
                  <div className="step-sub">{s.sub}</div>
                </div>
                <div className="arch-arrow"><Arrow /></div>
              </div>
            ))}
          </div>

          <div className="arch-merge pipe-child" style={{'--pi': 4}}>
            <div className="merge-dot" />
          </div>
          <div className="arch-arrow pipe-child" style={{'--pi': 4.5}}><Arrow /></div>

          {STEPS_RIGHT.map((s, i) => (
            <React.Fragment key={s.name}>
              {i > 0 && <div className="arch-arrow pipe-child" style={{'--pi': 5 + i - 0.4}}><Arrow /></div>}
              <div className="arch-step pipe-child" style={{'--pi': 5 + i}}>
                <div className={`step-card ${s.color}`}>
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

      {/* ══ CAPABILITIES — cards split in from sides ══════════════ */}
      <section className="capabilities-section">
        <div className="reveal-slideup" ref={capRef}>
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
              <span className="cap-tag">🚀 Coming Soon</span>
              <div className="cap-icon">🦾</div>
              <h3>Next Generation</h3>
              <p>Actively improving <strong>Human Facial Recognition</strong> accuracy and integrating <strong>Llama 3.2 Vision</strong> for natural language query support. Yes, you'll be able to just describe images.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ TECH STACK — cards pop up staggered ══════════════════ */}
      <section className="tech-stack-section">
        <div className="reveal-slideup" ref={techRef}>
          <span className="section-tag">// the stack</span>
          <h2 className="section-title">Powered <span>By</span></h2>
          <div className="tech-grid">
            {[
              { logos: [
                  <img key="r" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" />,
                  <img key="f" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" alt="FastAPI" />
                ], name:'FastAPI & React', desc:'Async Python backend paired with a snappy React SPA frontend.' },
              { logos: [<img key="p" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg" alt="PyTorch" />],
                name:'PyTorch (CUDA)', desc:'Hardware-accelerated deep learning tensors batched on GPU.' },
              { logos: [<span key="c" style={{fontSize:'1.8rem'}}>☁️</span>],
                name:'Cloudinary', desc:'Blazing-fast image CDN, transformations, and storage at scale.' },
              { logos: [<span key="pc" className="text-logo">🌲 PC</span>],
                name:'Pinecone', desc:'Managed vector database — billion-scale ANN with zero ops overhead.' },
            ].map((c, i) => (
              <div className="tech-card reveal-popcard" style={{'--ci': i}} key={c.name}>
                <div className="tech-logos">{c.logos}</div>
                <h3>{c.name}</h3>
                <p>{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="wave-divider"><hr /></div>

      {/* ══ BLOG — title then cards stagger down ══════════════════ */}
      <section className="blog-section">
        <div className="reveal-slideup" ref={blogTitleRef}>
          <div className="blog-header">
            <div>
              <span className="section-tag">// from the lab</span>
              <h2 className="section-title" style={{marginBottom:0}}>The <span>Blog</span></h2>
            </div>
            <a className="blog-see-all" href="#">See all posts →</a>
          </div>
        </div>

        <div className="blog-grid reveal-blogcards" ref={blogGridRef}>
          {BLOGS.map((b, i) => (
            <div className="blog-card reveal-blogcard" style={{'--bi': i}} key={i}>
              <div className="blog-thumb">{b.emoji}</div>
              <div className="blog-body">
                <span className="blog-tag">{b.tag}</span>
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

      {/* ══ SOCIAL — scales up from slightly smaller ══════════════ */}
      <section className="social-section">
        <div className="reveal-scale" ref={socialRef}>
          <div className="social-inner">
            <div className="social-left">
              <span className="social-eyebrow">// the builder</span>
              <h2 className="social-title">Built by a<br /><em>real human</em><br />not a committee</h2>
              <p className="social-desc">Hey, I'm Adarsh. I design and engineer weird, useful things at the intersection of computer vision and developer tooling. Come say hi — I don't bite (much). 🐧</p>
            </div>
            <div className="social-right">
              <div className="social-grid">
                {SOCIALS.map((s, i) => (
                  <a key={s.cls} className={`social-card ${s.cls} reveal-socialcard`} style={{'--si': i}} href={s.href}>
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

      {/* ══ FOOTER ════════════════════════════════════════════════ */}
      <footer className="app-footer reveal-slideup" ref={footerRef}>
        <div className="footer-left">
          <span className="footer-mascot">🦦</span>
          <p className="footer-text">Designed &amp; engineered by <span className="author-name">Adarsh</span></p>
        </div>
        <span className="footer-right">Enterprise Lens · v2.0 · 2025</span>
      </footer>

    </div>
  );
}