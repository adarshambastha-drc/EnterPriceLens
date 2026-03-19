import React, { useState } from 'react';
import './Docs.css';

/* ─── Section data ────────────────────────────────────────────── */
const SECTIONS = [
  { id: 'upload',       icon: '☁️',  label: 'How to Upload'          },
  { id: 'search',       icon: '🔍',  label: 'How to Search'          },
  { id: 'login',        icon: '🔐',  label: 'Login & PRO Benefits'   },
  { id: 'cloudinary',   icon: '🌩️',  label: 'Set Up Cloudinary'      },
  { id: 'pinecone',     icon: '🌲',  label: 'Set Up Pinecone'        },
  { id: 'facial',       icon: '👤',  label: 'Facial Recognition'     },
];

/* ─── Step component ──────────────────────────────────────────── */
function Step({ num, title, children }) {
  return (
    <div className="doc-step">
      <div className="doc-step-num">{num}</div>
      <div className="doc-step-body">
        <h4 className="doc-step-title">{title}</h4>
        <div className="doc-step-content">{children}</div>
      </div>
    </div>
  );
}

/* ─── Code block ──────────────────────────────────────────────── */
function Code({ children }) {
  return <code className="doc-code-block">{children}</code>;
}

/* ─── Callout ─────────────────────────────────────────────────── */
function Callout({ type = 'info', children }) {
  const icons = { info: 'ℹ️', tip: '💡', warning: '⚠️', success: '✅' };
  return (
    <div className={`doc-callout doc-callout-${type}`}>
      <span className="doc-callout-icon">{icons[type]}</span>
      <div>{children}</div>
    </div>
  );
}

/* ─── Section panels ──────────────────────────────────────────── */

function UploadSection({ onNavigate }) {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(201,246,60,0.15),rgba(40,232,158,0.1))'}}>
        <span className="doc-panel-emoji">☁️</span>
        <div>
          <h2 className="doc-panel-title">How to Upload Images</h2>
          <p className="doc-panel-subtitle">Vectorize your image collection into the database</p>
        </div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">
          <strong>Guest users</strong> upload into the shared public database. <strong>PRO users</strong> (signed in with their own credentials) upload into their private Pinecone + Cloudinary space.
        </Callout>

        <h3 className="doc-section-h3">Step-by-step</h3>

        <Step num="1" title="Open the Upload page">
          Click <strong>☁️ Upload</strong> in the navbar. You'll see a two-column layout — folder settings on the left, the drop zone on the right.
        </Step>

        <Step num="2" title="Name or pick your folder">
          <p>Type a new folder name (e.g. <em>wildlife-2025</em> or <em>team-photos</em>) in the text field.</p>
          <p style={{marginTop:8}}>If you've uploaded before, your existing Cloudinary folders appear in the dropdown — just pick one to add more images to it.</p>
        </Step>

        <Step num="3" title="Add your images">
          <p>Drag and drop image files or entire folders directly onto the drop zone, or click it to browse your device. Supported formats: <strong>jpg · png · webp</strong>.</p>
          <p style={{marginTop:8}}>You'll see a preview stack and a count of staged images appear.</p>
        </Step>

        <Step num="4" title="Decide on Facial Recognition">
          <p>The <strong>Enable Facial Recognition</strong> toggle is <strong>OFF by default</strong> — keep it that way unless your images contain people you want to search by face.</p>
          <p style={{marginTop:8}}>Enabling it runs the Face Recognition Lane (SCRFD-10GF + ArcFace-R100 + AdaFace IR-50) per image and can slow uploads by 3–5× on CPU.</p>
        </Step>

        <Step num="5" title="Hit Upload">
          Click <strong>☁️ Process &amp; Upload</strong>. A progress bar shows each image being vectorized. When done you'll get a success notification and your folders list refreshes.
        </Step>

        <Callout type="tip">
          Batch large uploads folder by folder — the backend processes one image at a time so smaller batches give you faster feedback.
        </Callout>

        <div className="doc-cta-row">
          <button className="doc-cta-btn" onClick={() => onNavigate?.('upload')}>
            Go to Upload →
          </button>
        </div>
      </div>
    </div>
  );
}

function SearchSection({ onNavigate }) {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(42,132,255,0.12),rgba(124,92,255,0.1))'}}>
        <span className="doc-panel-emoji">🔍</span>
        <div>
          <h2 className="doc-panel-title">How to Search</h2>
          <p className="doc-panel-subtitle">Find visually similar images using AI embeddings</p>
        </div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">
          Enterprise Lens uses a <strong>Two-Lane AI Architecture</strong> — Object Lane (SigLIP + DINOv2 · 1536-D) for all images and a Face Lane (SCRFD-10GF + ArcFace-R100 + AdaFace IR-50 · 1024-D) for people. Every search queries Pinecone's vector index for nearest-neighbour matches.
        </Callout>

        <h3 className="doc-section-h3">Step-by-step</h3>

        <Step num="1" title="Open the Search page">
          Click <strong>🔍 Search</strong> in the navbar.
        </Step>

        <Step num="2" title="Upload a query image">
          Drag and drop any image onto the drop zone, or click to browse. This is your <em>reference image</em> — the AI will find images similar to this one.
        </Step>

        <Step num="3" title="Adjust the Similarity Threshold">
          <p>The slider controls the minimum match score (0–100%). Higher = stricter, fewer results. Lower = more lenient, more results.</p>
          <p style={{marginTop:8}}>Default is <strong>70%</strong> — a good starting point. Try <strong>50–60%</strong> if you're getting no results.</p>
        </Step>

        <Step num="4" title="Enable Facial Recognition (optional)">
          Only turn this on if your query image contains a face and you want identity-based matches. It's slower but much more accurate for people.
        </Step>

        <Step num="5" title="Hit Execute Search">
          Click <strong>🔍 Execute Search</strong>. Results appear as a grid with match scores. Click any result to open the full-size lightbox. Hover a result to reveal the <strong>⬇ Download</strong> button.
        </Step>

        <Callout type="tip">
          If you get zero results, first lower the threshold. If still nothing, make sure the query image style/content matches what's in your database.
        </Callout>

        <div className="doc-cta-row">
          <button className="doc-cta-btn" onClick={() => onNavigate?.('search')}>
            Go to Search →
          </button>
        </div>
      </div>
    </div>
  );
}

function LoginSection({ onNavigate }) {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(255,85,51,0.1),rgba(255,213,0,0.1))'}}>
        <span className="doc-panel-emoji">🔐</span>
        <div>
          <h2 className="doc-panel-title">Login &amp; PRO Benefits</h2>
          <p className="doc-panel-subtitle">Why sign in and what you unlock</p>
        </div>
      </div>
      <div className="doc-panel-body">
        <div className="doc-compare-grid">
          <div className="doc-compare-card guest">
            <div className="doc-compare-badge">👤 Guest</div>
            <ul className="doc-compare-list">
              <li>✅ Search the shared demo database</li>
              <li>✅ Upload to the public shared index</li>
              <li>✅ Browse the blog</li>
              <li>❌ No private database</li>
              <li>❌ Uploads visible to everyone</li>
              <li>❌ No file management</li>
              <li>❌ No custom Cloudinary</li>
            </ul>
          </div>
          <div className="doc-compare-card pro">
            <div className="doc-compare-badge">⭐ PRO (Signed In)</div>
            <ul className="doc-compare-list">
              <li>✅ Everything in Guest</li>
              <li>✅ <strong>Your own private Pinecone index</strong></li>
              <li>✅ <strong>Your own private Cloudinary storage</strong></li>
              <li>✅ Toggle between guest &amp; personal DB</li>
              <li>✅ Browse &amp; manage your files</li>
              <li>✅ Delete images &amp; vectors</li>
              <li>✅ Reset your entire database</li>
            </ul>
          </div>
        </div>

        <h3 className="doc-section-h3">How to sign in</h3>
        <Step num="1" title="Click Sign in →">
          Found in the top-right of the navbar. A modal will appear.
        </Step>
        <Step num="2" title="Continue with Google">
          Click the Google button. You'll be redirected to Google's OAuth flow — approve access and you'll be returned to Enterprise Lens, now logged in.
        </Step>
        <Step num="3" title="Add your credentials">
          Go to <strong>⚙️ Settings → Configuration</strong> and enter your Pinecone API key and Cloudinary URL. Once saved, you'll be in PRO mode with your own private database.
        </Step>

        <Callout type="tip">
          You can still use the app without adding credentials — you'll just be searching the shared guest database until you configure your own.
        </Callout>
      </div>
    </div>
  );
}

function CloudinarySection() {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(42,132,255,0.1),rgba(40,232,158,0.08))'}}>
        <span className="doc-panel-emoji">🌩️</span>
        <div>
          <h2 className="doc-panel-title">Set Up Cloudinary</h2>
          <p className="doc-panel-subtitle">Your private image storage &amp; CDN</p>
        </div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">
          Cloudinary stores and serves your images. Enterprise Lens uses it as the CDN for all uploaded images. Each PRO user has their own Cloudinary account so images are completely private.
        </Callout>

        <h3 className="doc-section-h3">Create a free account</h3>

        <Step num="1" title="Sign up for Cloudinary">
          <p>Go to <a className="doc-link" href="https://cloudinary.com/users/register_free" target="_blank" rel="noreferrer">cloudinary.com/users/register_free</a> and create a free account. The free tier gives you <strong>25 GB storage + 25 GB bandwidth/month</strong> — plenty to start.</p>
        </Step>

        <Step num="2" title="Find your Cloud Name, API Key and API Secret">
          <p>After signing in, go to your <strong>Cloudinary Dashboard</strong>. At the top you'll see three values:</p>
          <ul className="doc-list">
            <li><strong>Cloud Name</strong> — e.g. <em>dxyz1234</em></li>
            <li><strong>API Key</strong> — a long number</li>
            <li><strong>API Secret</strong> — click the eye icon to reveal it</li>
          </ul>
        </Step>

        <Step num="3" title="Build your Cloudinary Environment URL">
          <p>Combine them into this format:</p>
          <Code>cloudinary://API_KEY:API_SECRET@CLOUD_NAME</Code>
          <p style={{marginTop:10}}>Example:</p>
          <Code>cloudinary://123456789012345:abcDEFghiJKLmno@dxyz1234</Code>
          <Callout type="warning">
            <strong>Keep this URL private.</strong> It contains your API Secret. Never share it publicly or commit it to Git.
          </Callout>
        </Step>

        <Step num="4" title="Paste it into Enterprise Lens Settings">
          Go to <strong>⚙️ Settings → Configuration → Cloudinary Environment URL</strong> and paste the full URL. Hit Save.
        </Step>

        <Callout type="success">
          Once saved, all your uploads go to your private Cloudinary account and only you can see them.
        </Callout>
      </div>
    </div>
  );
}

function PineconeSection() {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(40,232,158,0.12),rgba(201,246,60,0.08))'}}>
        <span className="doc-panel-emoji">🌲</span>
        <div>
          <h2 className="doc-panel-title">Set Up Pinecone</h2>
          <p className="doc-panel-subtitle">Your private vector database for AI search</p>
        </div>
      </div>
      <div className="doc-panel-body">
        <Callout type="info">
          Pinecone stores the AI embeddings (vectors) of your images. When you search, your query image is embedded and Pinecone finds the nearest vectors — those are your matches.
        </Callout>

        <h3 className="doc-section-h3">Create a free account</h3>

        <Step num="1" title="Sign up for Pinecone">
          Go to <a className="doc-link" href="https://www.pinecone.io/" target="_blank" rel="noreferrer">pinecone.io</a> and create a free account. The free Starter plan gives you one project with enough capacity for hundreds of thousands of image vectors.
        </Step>

        <Step num="2" title="Create two indexes">
          <p>Enterprise Lens needs <strong>two separate indexes</strong> — one for face embeddings, one for object embeddings:</p>
          <div className="doc-index-table">
            <div className="doc-index-row header">
              <span>Index Name</span><span>Dimensions</span><span>Metric</span>
            </div>
            <div className="doc-index-row">
              <span><code>enterprise-faces</code></span><span>1024</span><span>cosine</span>
            </div>
            <div className="doc-index-row">
              <span><code>enterprise-objects</code></span><span>1536</span><span>cosine</span>
            </div>
          </div>
          <p style={{marginTop:10}}>In your Pinecone dashboard click <strong>Create Index</strong>, set the name, dimensions, and metric exactly as above.</p>
        </Step>

        <Step num="3" title="Get your API Key">
          <p>In the Pinecone dashboard go to <strong>API Keys</strong> (left sidebar). Copy your default API key — it starts with <code>pcsk_</code>.</p>
        </Step>

        <Step num="4" title="Paste it into Enterprise Lens Settings">
          Go to <strong>⚙️ Settings → Configuration → Pinecone API Key</strong> and paste the key. Hit Save.
        </Step>

        <Callout type="warning">
          Make sure both index names are <strong>exactly</strong> <code>enterprise-faces</code> and <code>enterprise-objects</code> — the backend looks for these exact names.
        </Callout>
      </div>
    </div>
  );
}

function FacialSection() {
  return (
    <div className="doc-panel">
      <div className="doc-panel-hero" style={{background:'linear-gradient(135deg,rgba(255,106,176,0.12),rgba(124,92,255,0.1))'}}>
        <span className="doc-panel-emoji">👤</span>
        <div>
          <h2 className="doc-panel-title">Facial Recognition</h2>
          <p className="doc-panel-subtitle">What it is, when to use it, and why it's slow</p>
        </div>
      </div>
      <div className="doc-panel-body">
        <h3 className="doc-section-h3">What is the Facial Recognition checkbox?</h3>
        <p className="doc-body-text">
          Enterprise Lens has a <strong>Two-Lane AI Architecture</strong>. The checkbox activates the <strong>Face Lane</strong> which runs in addition to the standard Object Lane:
        </p>

        <div className="doc-lane-grid">
          <div className="doc-lane-card object-lane">
            <div className="doc-lane-icon">🎯</div>
            <div className="doc-lane-label">Object Lane</div>
            <div className="doc-lane-desc">Always runs. Uses <strong>SigLIP + DINOv2</strong> to understand visual content, style, colour, and composition. Good for all images.</div>
            <div className="doc-lane-badge always">Always ON</div>
          </div>
          <div className="doc-lane-card face-lane">
            <div className="doc-lane-icon">👤</div>
            <div className="doc-lane-label">Face Lane</div>
            <div className="doc-lane-desc">Optional. Uses <strong>SCRFD-10GF + ArcFace-R100 + AdaFace IR-50</strong> — detects faces at 1280px, fuses two 512-D embeddings into a 1024-D identity vector.</div>
            <div className="doc-lane-badge optional">Optional (slow)</div>
          </div>
        </div>

        <h3 className="doc-section-h3">When should I enable it?</h3>
        <div className="doc-when-grid">
          <div className="doc-when-card yes">
            <div className="doc-when-head">✅ Enable it when…</div>
            <ul className="doc-compare-list">
              <li>Your database contains <strong>photos of people</strong></li>
              <li>You want to search by <strong>face identity</strong></li>
              <li>You're building an <strong>employee directory</strong> or portrait database</li>
              <li>You're searching for a <strong>specific person</strong> across many photos</li>
            </ul>
          </div>
          <div className="doc-when-card no">
            <div className="doc-when-head">❌ Keep it OFF when…</div>
            <ul className="doc-compare-list">
              <li>Your database has <strong>no people</strong> (wildlife, objects, landscapes)</li>
              <li>You want <strong>faster search</strong></li>
              <li>You're doing <strong>style or object</strong> similarity search</li>
              <li>Speed matters more than face-level accuracy</li>
            </ul>
          </div>
        </div>

        <h3 className="doc-section-h3">Why is it slow?</h3>
        <p className="doc-body-text">
          The backend is hosted on a <strong>Hugging Face Space (free tier)</strong> — a CPU-only machine. Running SCRFD-10GF detection + ArcFace-R100 + AdaFace IR-50 fusion on top of the standard SigLIP + DINOv2 pipeline roughly <strong>triples to quintuples</strong> inference time per image on CPU.
        </p>
        <Callout type="tip">
          Build separate databases — one with face recognition enabled for people photos, one without for everything else. Then use the DB toggle to switch between them during search.
        </Callout>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN DOCS PAGE
═══════════════════════════════════════════════════════════════ */
export default function Docs({ onNavigate }) {
  const [active, setActive] = useState('upload');

  const panels = {
    upload:     <UploadSection    onNavigate={onNavigate} />,
    search:     <SearchSection    onNavigate={onNavigate} />,
    login:      <LoginSection     onNavigate={onNavigate} />,
    cloudinary: <CloudinarySection />,
    pinecone:   <PineconeSection  />,
    facial:     <FacialSection    />,
  };

  return (
    <div className="docs-page page-fade">
      {/* Header */}
      <div className="docs-header">
        <div className="docs-header-inner">
          <span className="docs-eyebrow">// documentation</span>
          <h1 className="docs-title">How to use <em>Enterprise Lens</em></h1>
          <p className="docs-subtitle">
            Everything you need to know — from uploading your first image to setting up your own private AI search engine.
          </p>
        </div>
      </div>

      <div className="docs-layout">
        {/* Sidebar nav */}
        <nav className="docs-nav">
          {SECTIONS.map(s => (
            <button
              key={s.id}
              className={"docs-nav-item" + (active === s.id ? ' active' : '')}
              onClick={() => setActive(s.id)}
            >
              <span className="docs-nav-icon">{s.icon}</span>
              <span className="docs-nav-label">{s.label}</span>
            </button>
          ))}
          <div className="docs-nav-divider" />
          <a
            className="docs-nav-item docs-nav-external"
            href="https://huggingface.co/AdarshDRC"
            target="_blank" rel="noreferrer"
          >
            <span className="docs-nav-icon">🤗</span>
            <span className="docs-nav-label">HuggingFace Models</span>
          </a>
        </nav>

        {/* Content */}
        <div className="docs-content">
          {panels[active]}
        </div>
      </div>
    </div>
  );
}