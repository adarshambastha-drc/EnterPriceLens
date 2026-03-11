// src/components/Upload.jsx
import React, { useState, useRef, useEffect } from 'react';
import './Upload.css';
import GlobalDBToggle from './GlobalDBToggle';
import { supabase } from '../supabaseClient';

// ── Google Drive Picker (same helper as Search) ────────────────
function loadGapiScript() {
  return new Promise((resolve) => {
    if (window.gapi) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/api.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
}

async function openDrivePickerMulti(accessToken, onFilesPicked) {
  await loadGapiScript();
  await new Promise(r => window.gapi.load('picker', r));

  const pickerCallback = async (data) => {
    if (data.action !== window.google.picker.Action.PICKED) return;
    const files = data.docs;
    const fileObjects = await Promise.all(files.map(async (f) => {
      const url = `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`;
      const res  = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
      const blob = await res.blob();
      return new File([blob], f.name, { type: blob.type || 'image/jpeg' });
    }));
    onFilesPicked(fileObjects);
  };

  await new Promise((resolve) => {
    if (window.google?.picker) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/platform.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });

  const view = new window.google.picker.View(window.google.picker.ViewId.DOCS_IMAGES);
  view.setMimeTypes('image/jpeg,image/png,image/webp,image/gif');
  const picker = new window.google.picker.PickerBuilder()
    .addView(view)
    .setOAuthToken(accessToken)
    .setCallback(pickerCallback)
    .setTitle('Select images from Google Drive')
    .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
    .build();
  picker.setVisible(true);
}

export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories, session, onNavigate }) {
  const [uploadFiles,    setUploadFiles]    = useState([]);
  const [categoryName,   setCategoryName]   = useState('');
  const [isUploading,    setIsUploading]    = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [detectFaces,    setDetectFaces]    = useState(false);
  const [isDrag,         setIsDrag]         = useState(false);
  const [showFaceWarn,   setShowFaceWarn]   = useState(false);
  const [driveLoading,   setDriveLoading]   = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (uploadFiles.length === 0) { setUploadPreviews([]); return; }
    const urls = uploadFiles.slice(-3).map(f => URL.createObjectURL(f));
    setUploadPreviews(urls);
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  }, [uploadFiles]);

  const getFilesFromEntry = async (entry) => {
    if (entry.isFile) return new Promise(res => entry.file(res));
    if (entry.isDirectory) {
      const reader = entry.createReader();
      const entries = [];
      const read = async () => {
        const batch = await new Promise((res,rej) => reader.readEntries(res,rej));
        if (batch.length > 0) { entries.push(...batch); await read(); }
      };
      await read();
      return (await Promise.all(entries.map(getFilesFromEntry))).flat();
    }
    return [];
  };

  const addFiles = (newFiles) => {
    const imgs = newFiles.filter(f => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setUploadFiles(prev => {
      const existing = new Set(prev.map(f => f.name + f.size));
      return [...prev, ...imgs.filter(f => !existing.has(f.name + f.size))];
    });
  };

  const handleDrop = async (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    const items = e.dataTransfer.items;
    if (items) {
      const arrs = await Promise.all(Array.from(items).map(i => { const en = i.webkitGetAsEntry(); return en ? getFilesFromEntry(en) : []; }));
      addFiles(arrs.flat());
    } else addFiles(Array.from(e.dataTransfer.files));
  };

  const handleChange = (e) => { if (e.target.files) addFiles(Array.from(e.target.files)); };

  const handleFaceToggle = (e) => {
    if (e.target.checked) setShowFaceWarn(true);
    else setDetectFaces(false);
  };
  const confirmFaceOn = () => { setDetectFaces(true);  setShowFaceWarn(false); };
  const cancelFaceOn  = () => { setDetectFaces(false); setShowFaceWarn(false); };

  // ── Google Drive multi-pick ────────────────────────────────
  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true);
    try {
      const accessToken = session.provider_token;
      if (!accessToken) {
        alert('Google Drive access requires signing in with Google. Please sign out and sign back in.');
        setDriveLoading(false);
        return;
      }
      await openDrivePickerMulti(accessToken, (files) => {
        addFiles(files);
        setDriveLoading(false);
      });
    } catch (err) {
      console.error('Drive picker error:', err);
      alert('Could not open Google Drive. Please try again.');
      setDriveLoading(false);
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return alert('Select images and enter a collection name.');
    setIsUploading(true); setUploadProgress(0);
    let done = 0;
    const total = uploadFiles.length;
    try {
      for (const file of uploadFiles) {
        const fd = new FormData();
        fd.append('files', file);
        fd.append('folder_name', categoryName);
        fd.append('detect_faces', detectFaces);
        fd.append('user_pinecone_key', pineconeKey || '');
        fd.append('user_cloudinary_url', cloudinarySecret || '');
        const res = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: fd });
        if (!res.ok) {
          const e = await res.json();
          throw new Error(e.detail || 'Upload failed.');
        }
        done++;
        // Smooth progress: each file gets equal share, last file → 99 then 100
        setUploadProgress(done === total ? 99 : Math.round((done / total) * 95));
      }

      // ── Register folder ownership in Supabase (logged-in users) ──
      if (session) {
        await supabase.from('user_folders').upsert({
          user_id: session.user.id,
          folder_name: categoryName,
        }, { onConflict: 'user_id,folder_name' });
      }

      // Hit 100% after all done
      setUploadProgress(100);
      await new Promise(r => setTimeout(r, 500));
      alert(`✅ Successfully uploaded ${done} image${done > 1 ? 's' : ''}!`);
      setUploadFiles([]); setCategoryName('');
      fetchCategories();
    } catch (err) { alert(`Upload failed: ${err.message}`); }
    setIsUploading(false); setUploadProgress(0);
  };

  return (
    <div className="center-wrap page-fade">

      {/* ── Face warning modal ──────────────────────────────── */}
      {showFaceWarn && (
        <div className="face-warn-overlay" onClick={cancelFaceOn}>
          <div className="face-warn-modal" onClick={e => e.stopPropagation()}>
            <div className="face-warn-icon">⚠️</div>
            <h3 className="face-warn-title">Enable Facial Recognition?</h3>
            <p className="face-warn-body">
              When enabled, each image goes through a <strong>second AI pipeline</strong> (RetinaFace + GhostFaceNet)
              to extract facial embeddings alongside the standard object embeddings.
            </p>
            <p className="face-warn-body" style={{marginTop:'10px'}}>
              Because the backend runs on a <strong>low-power machine</strong>, this can increase
              upload time by <strong>3–8× per image</strong>.
            </p>
            <p className="face-warn-body" style={{marginTop:'10px'}}>
              ✅ <strong>Only enable this</strong> if your collection contains <strong>human faces</strong> you want to search by identity.
            </p>
            <div className="face-warn-actions">
              <button className="face-warn-cancel" onClick={cancelFaceOn}>Keep it Off</button>
              <button className="face-warn-confirm" onClick={confirmFaceOn}>Enable Anyway</button>
            </div>
          </div>
        </div>
      )}

      <div className="center-card">
        <div className="glass-card upload-glass">

          {/* ── Header ─────────────────────────────────────── */}
          <div className="upload-header">
            <div>
              <span className="section-eyebrow">// data ingestion</span>
              <h2 className="section-h2">Upload <span>Collection</span></h2>
              <p className="section-sub">Vectorize images into your Pinecone index for AI-powered search.</p>
            </div>
            {/* DB Mode toggle */}
            <div className="upload-db-toggle">
              <GlobalDBToggle
                session={session}
                onNavigateSettings={() => onNavigate?.('settings')}
              />
            </div>
          </div>

          <div className="upload-form-grid">

            {/* ── Left: Collection config ────────────────────── */}
            <div className="upload-left-col">
              <label className="field-label">📁 Target Collection</label>
              <p className="upload-folder-hint">
                Name a new collection or pick an existing one from your Cloudinary library.
              </p>
              <input
                type="text"
                className="field-input"
                placeholder="e.g. wildlife-2025, product-shots…"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                style={{marginBottom:'16px'}}
              />
              {categories.length > 0 && (
                <div>
                  <label className="field-label" style={{fontSize:'0.82rem',color:'var(--ink-ghost)'}}>
                    Or pick an existing collection:
                  </label>
                  <select
                    className="field-select"
                    value={categories.includes(categoryName) ? categoryName : ''}
                    onChange={(e) => setCategoryName(e.target.value)}
                  >
                    <option value="" disabled>— Choose a collection —</option>
                    {categories.map(c => <option key={c} value={c}>📁 {c}</option>)}
                  </select>
                </div>
              )}

              {/* Face recognition toggle */}
              <div className="toggle-row" style={{marginTop:'20px', opacity:isUploading?0.5:1, pointerEvents:isUploading?'none':'auto'}}>
                <input type="checkbox" id="uploadFaceToggle" checked={detectFaces} onChange={handleFaceToggle} disabled={isUploading} />
                <label htmlFor="uploadFaceToggle">
                  Enable Facial Recognition
                  <span className="toggle-hint"> (slower)</span>
                </label>
              </div>

              {/* Google Drive button */}
              {session && (
                <button
                  className="drive-pick-btn"
                  onClick={handleDrivePick}
                  disabled={driveLoading || isUploading}
                  type="button"
                  style={{marginTop:'4px'}}
                >
                  {driveLoading ? (
                    <><span className="upload-spinner" /> Connecting to Drive…</>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 87.3 78" style={{flexShrink:0}}>
                        <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                        <path d="M43.65 25L29.9 0c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                        <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75L85.1 57.5c.8-1.4 1.2-2.95 1.2-4.5H58.8l5.85 11.65z" fill="#ea4335"/>
                        <path d="M43.65 25L57.4 0H29.9z" fill="#00832d"/>
                        <path d="M58.8 53H86.3l-28.7-48.5c-1.35-.8-2.9-1.2-4.5-1.2H43.65L58.8 53z" fill="#2684fc"/>
                        <path d="M27.5 53l-13.75 23.8c1.6.4 3.25.65 4.95.65h50c1.7 0 3.35-.25 4.95-.65L58.8 53z" fill="#ffba00"/>
                      </svg>
                      Import from Google Drive
                    </>
                  )}
                </button>
              )}
            </div>

            {/* ── Right: Drop zone ───────────────────────────── */}
            <div>
              <label className="field-label">Images or Folders</label>
              <div
                className={"drop-area upload-drop" + (isDrag ? ' drag-active' : '')}
                onDragOver={(e)=>{e.preventDefault();e.stopPropagation();setIsDrag(true);}}
                onDragLeave={(e)=>{e.preventDefault();e.stopPropagation();setIsDrag(false);}}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
              >
                {uploadFiles.length > 0 ? (
                  <>
                    <button className="upload-clear-btn" onClick={(e)=>{e.stopPropagation();setUploadFiles([]);}}>✕</button>
                    <div className="upload-stack">
                      {uploadPreviews.map((url, i) => {
                        const pos = 3 - uploadPreviews.length + i;
                        return <img key={i} src={url} alt="" className={"stack-img stack-pos-" + pos} />;
                      })}
                      <div className="stack-count">{uploadFiles.length}</div>
                    </div>
                    <p className="drop-primary" style={{color:'var(--mint)'}}>Images Staged ✓</p>
                    <p className="drop-secondary" style={{maxWidth:'200px',textAlign:'center',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                      {uploadFiles.slice(-3).map(f => f.name).join(', ')}
                      {uploadFiles.length > 3 ? ` …+${uploadFiles.length - 3} more` : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="drop-icon">
                      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      </svg>
                    </div>
                    <p className="drop-primary">Drag &amp; Drop Folders</p>
                    <p className="drop-secondary">or click to browse files</p>
                  </>
                )}
                <input type="file" multiple ref={inputRef} style={{display:'none'}} onChange={handleChange} accept="image/*" />
              </div>
            </div>
          </div>

          {/* ── Progress / Upload button ───────────────────── */}
          {isUploading ? (
            <div className="progress-wrap">
              <div className="progress-head">
                <span>Vectorizing &amp; Extracting Features…</span>
                <span className="progress-pct">{uploadProgress}%</span>
              </div>
              <div className="progress-bg">
                <div className="progress-fill" style={{width:`${uploadProgress}%`}} />
              </div>
              <p className="progress-sub">
                {uploadProgress < 100
                  ? `Processing image ${Math.min(Math.ceil((uploadProgress / 95) * uploadFiles.length), uploadFiles.length)} of ${uploadFiles.length}…`
                  : '✅ Finalising upload…'}
              </p>
            </div>
          ) : (
            <button
              className="btn-primary"
              style={{marginTop:'28px'}}
              onClick={handleUpload}
              disabled={uploadFiles.length === 0 || !categoryName}
            >
              ☁️  Vectorize &amp; Upload {uploadFiles.length > 0 ? `${uploadFiles.length} Image${uploadFiles.length > 1 ? 's' : ''}` : 'Collection'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}