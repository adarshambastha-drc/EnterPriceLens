// src/components/Upload.jsx
import React, { useState, useRef, useEffect } from 'react';
import './Upload.css';
import { supabase } from '../supabaseClient';
import { useLogger, logPageVisit } from '../hooks/useLogger';

function loadGapiScript() {
  return new Promise((resolve) => {
    if (window.gapi) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/api.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
}

async function openDrivePickerMulti(accessToken, onFilesPicked, onBatchProgress) {
  await loadGapiScript();
  await new Promise(r => window.gapi.load('picker', r));

  const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

  const pickerCallback = async (data) => {
    if (data.action !== window.google.picker.Action.PICKED) return;
    const allFiles = data.docs;
    const BATCH    = 5;
    const total    = allFiles.length;
    const allValid = [], allSkipped = [];

    if (onBatchProgress) onBatchProgress({ downloaded: 0, total, valid: 0, skipped: 0 });

    for (let i = 0; i < total; i += BATCH) {
      const chunk = allFiles.slice(i, i + BATCH);

      // Download this batch in parallel
      const results = await Promise.all(chunk.map(async (f) => {
        try {
          const url = `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`;
          const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
          if (!res.ok) return { skip: true, name: f.name, reason: 'Download failed' };
          const blob = await res.blob();
          if (blob.size > MAX_BYTES) {
            return { skip: true, name: f.name, reason: (blob.size/1024/1024).toFixed(1) + ' MB exceeds 10 MB limit' };
          }
          return { skip: false, file: new File([blob], f.name, { type: blob.type || 'image/jpeg' }) };
        } catch {
          return { skip: true, name: f.name, reason: 'Download error' };
        }
      }));

      const batchValid   = results.filter(r => !r.skip).map(r => r.file);
      const batchSkipped = results.filter(r => r.skip);
      allValid.push(...batchValid);
      allSkipped.push(...batchSkipped);

      if (onBatchProgress) {
        onBatchProgress({
          downloaded: Math.min(i + BATCH, total),
          total,
          valid:   allValid.length,
          skipped: allSkipped.length,
          batch:   batchValid,       // files ready NOW for immediate processing
          batchSkipped,
        });
      }

      // Yield to UI thread between batches
      await new Promise(r => setTimeout(r, 20));
    }

    onFilesPicked(allValid, allSkipped);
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


/* ── DrivePipeline — shows during Drive import ── */
function DrivePipeline({ p }) {
  if (!p || !p.total) return null;
  const pct = Math.round((p.downloaded / p.total) * 100);
  const stages = [
    { label:'Drive',      color:'#2a84ff', val: p.total },
    { label:'Download',   color:'#2a84ff', val: p.downloaded },
    { label:'Size check', color:'#c9f63c', val: p.valid + p.skipped },
    { label:'Valid',      color:'#28e89e', val: p.valid },
  ];
  return (
    <div style={{
      margin:'12px 0', padding:'16px',
      background:'var(--surface)', border:'1.5px solid var(--border)',
      borderRadius:'var(--radius-lg)', boxShadow:'3px 3px 0 var(--shadow-soft)',
    }}>
      <div style={{display:'flex', justifyContent:'space-between', marginBottom:'10px'}}>
        <span style={{fontFamily:'var(--font-mono)', fontSize:'0.68rem', color:'var(--ink-ghost)', letterSpacing:'1px', textTransform:'uppercase'}}>
          // importing from drive
        </span>
        <span style={{fontFamily:'var(--font-mono)', fontSize:'0.72rem', color:'var(--lime-dim)', fontWeight:700}}>
          {p.downloaded}/{p.total} · {p.skipped > 0 ? p.skipped + ' skipped' : 'checking sizes'}
        </span>
      </div>

      {/* Progress bar */}
      <div style={{height:'4px', background:'var(--border)', borderRadius:'2px', overflow:'hidden', marginBottom:'12px'}}>
        <div style={{
          height:'100%', borderRadius:'2px', background:'var(--lime)',
          width: pct + '%', transition:'width 0.3s ease',
        }} />
      </div>

      {/* Stage pills */}
      <div style={{display:'flex', gap:'6px', flexWrap:'wrap'}}>
        {stages.map((s, i) => (
          <div key={i} style={{
            padding:'3px 10px', borderRadius:'20px',
            background:'var(--surface-2)',
            border:'1.5px solid ' + (s.val > 0 ? s.color : 'var(--border)'),
            fontFamily:'var(--font-mono)', fontSize:'0.68rem',
            color: s.val > 0 ? s.color : 'var(--ink-ghost)',
            fontWeight: s.val > 0 ? 700 : 400,
            transition:'all 0.3s',
          }}>
            {s.label}: {s.val}
          </div>
        ))}
        {p.skipped > 0 && (
          <div style={{
            padding:'3px 10px', borderRadius:'20px',
            background:'rgba(255,85,51,0.08)',
            border:'1.5px solid var(--coral)',
            fontFamily:'var(--font-mono)', fontSize:'0.68rem',
            color:'var(--coral)', fontWeight:700,
          }}>
            skipped: {p.skipped}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories, session, isPersonalMode, onNavigate, showToast, snd }) {
  const [uploadFiles,    setUploadFiles]    = useState([]);
  const [categoryName,   setCategoryName]   = useState('');
  const [isUploading,    setIsUploading]    = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [detectFaces,    setDetectFaces]    = useState(false);
  const [isDrag,         setIsDrag]         = useState(false);
  const [showFaceWarn,   setShowFaceWarn]   = useState(false);
  const [driveLoading,   setDriveLoading]   = useState(false);
  const [drivePipeline,  setDrivePipeline]  = useState(null);   // { downloaded, total, valid, skipped }
  const inputRef = useRef(null);

  const { logEvent } = useLogger(session, isPersonalMode, 'upload');
  // Log page visit on mount
  React.useEffect(() => { logPageVisit('upload', session?.user?.id, isPersonalMode, {}, session); }, []);

  const toast = showToast || ((msg) => alert(msg));
  const beep  = snd || { success: () => {}, error: () => {}, upload: () => {} };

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
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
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
  const confirmFaceOn = () => { setDetectFaces(true);  setShowFaceWarn(false); logEvent('upload.face_recognition_toggled', { enabled: true }); };
  const cancelFaceOn  = () => { setDetectFaces(false); setShowFaceWarn(false); logEvent('upload.face_recognition_toggled', { enabled: false }); };

  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true);
    setDrivePipeline(null);
    logEvent('upload.drive_picker_opened');
    try {
      const accessToken = session.provider_token;
      if (!accessToken) {
        toast('Google Drive access requires re-signing in with Google.', 'error');
        setDriveLoading(false); return;
      }
      await openDrivePickerMulti(
        accessToken,
        // onFilesPicked — called once all done, add to file list as before
        (validFiles, skippedFiles) => {
          addFiles(validFiles);
          setDriveLoading(false);
          setDrivePipeline(null);
          if (skippedFiles?.length > 0) {
            const names = skippedFiles.map(s => s.name + ' (' + s.reason + ')').join(', ');
            toast('⚠️ ' + skippedFiles.length + ' file' + (skippedFiles.length > 1 ? 's' : '') + ' skipped (too large): ' + names, 'error');
          }
          logEvent('upload.drive_files_imported', { count: validFiles.length, skipped: skippedFiles?.length || 0 });
        },
        // onBatchProgress — update pipeline animation
        (progress) => {
          setDrivePipeline(progress);
        }
      );
    } catch (err) {
      console.error('Drive picker error:', err);
      toast('Could not open Google Drive. Please try again.', 'error');
      setDriveLoading(false);
      setDrivePipeline(null);
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) {
      toast('Select images and enter a collection name.', 'error'); return;
    }
    setIsUploading(true); setUploadProgress(0);
    const _t0 = Date.now();
    let done = 0;
    const skipped = [];
    const total = uploadFiles.length;
    logEvent('upload.initiated', {
      folder: categoryName, file_count: total,
      detect_faces: detectFaces,
      file_names: uploadFiles.slice(0,5).map(f => f.name),
    });
    try {
      for (const file of uploadFiles) {
        // Pre-flight size check — skip files >10MB
        if (file.size > 10 * 1024 * 1024) {
          skipped.push({ name: file.name, reason: (file.size/1024/1024).toFixed(1) + ' MB — max 10 MB' });
          done++;
          setUploadProgress(Math.round((done / total) * 95));
          continue;
        }
        const fd = new FormData();
        fd.append('files', file);
        fd.append('folder_name', categoryName);
        fd.append('detect_faces', detectFaces);
        fd.append('user_pinecone_key', pineconeKey || '');
        fd.append('user_cloudinary_url', cloudinarySecret || '');
        fd.append('user_id',             session?.user?.id || '');
        const res = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: fd });
        if (!res.ok) {
          // FIX #9: handle non-JSON responses gracefully
          let errMsg = 'Upload failed. Please try again.';
          try {
            const e = await res.json();
            errMsg = e.detail || errMsg;
          } catch {
            if (res.status === 404) errMsg = 'Pinecone index not found. Go to Settings → Verify & Save to recreate your indexes.';
            else if (res.status === 401) errMsg = 'Invalid Pinecone API Key. Check your key in Settings.';
            else if (res.status === 500) errMsg = 'Server error. Please re-verify your keys in Settings.';
          }
          const isFileTooLarge =
            errMsg.toLowerCase().includes('file size too large') ||
            errMsg.toLowerCase().includes('10485760') ||
            res.status === 413;
          if (isFileTooLarge) {
            skipped.push({ name: file.name, reason: 'File too large for Cloudinary free tier' });
          } else {
            throw new Error(errMsg);
          }
        } else {
          done++;
        }
        setUploadProgress(Math.round(((done + skipped.length) / total) * 95));
      }

      // Register folder in Supabase
      if (session) {
        await supabase.from('user_folders').upsert(
          { user_id: session.user.id, folder_name: categoryName },
          { onConflict: 'user_id,folder_name' }
        );
      }

      setUploadProgress(100);
      await new Promise(r => setTimeout(r, 500));
      beep.upload();
      logEvent('upload.complete', {
        folder: categoryName, files_uploaded: done,
        detect_faces: detectFaces, duration_ms: Date.now() - _t0,
      });
      if (skipped.length > 0) {
        const names = skipped.map(s => s.name).join(', ');
        toast('✅ ' + done + ' uploaded · ⚠️ ' + skipped.length + ' skipped (too large): ' + names, 'warning');
      } else {
        toast('✅ Uploaded ' + done + ' image' + (done > 1 ? 's' : '') + ' to "' + categoryName + '"!', 'success');
      }
      setUploadFiles([]); setCategoryName('');
      fetchCategories();
    } catch (err) {
      beep.error();
      logEvent('upload.error', { folder: categoryName, detect_faces: detectFaces, error: err.message, duration_ms: Date.now() - _t0 });
      toast(`Upload failed: ${err.message}`, 'error');
    }
    setIsUploading(false); setUploadProgress(0);
  };

  return (
    <div className="center-wrap page-fade">

      {/* Face warn modal */}
      {showFaceWarn && (
        <div className="face-warn-overlay" onClick={cancelFaceOn}>
          <div className="face-warn-modal" onClick={e => e.stopPropagation()}>
            <div className="face-warn-icon">⚠️</div>
            <h3 className="face-warn-title">Enable Facial Recognition?</h3>
            <p className="face-warn-body">
              Each image goes through a <strong>second AI pipeline</strong> (RetinaFace + GhostFaceNet)
              alongside standard object embeddings.
            </p>
            <p className="face-warn-body" style={{ marginTop: '10px' }}>
              On a <strong>low-power machine</strong>, this increases upload time by <strong>3–8× per image</strong>.
            </p>
            <p className="face-warn-body" style={{ marginTop: '10px' }}>
              ✅ <strong>Only enable</strong> if your collection contains <strong>human faces</strong> you want to search by identity.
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

          {/* Header */}
          <div style={{ marginBottom: '28px' }}>
            <span className="section-eyebrow">// data ingestion</span>
            <h2 className="section-h2">Upload <span>Collection</span></h2>
            <p className="section-sub">Vectorize images into your Pinecone index for AI-powered search.</p>
          </div>

          <div className="upload-form-grid">

            {/* Left: Collection config */}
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
                style={{ marginBottom: '16px' }}
              />
              {categories.length > 0 && (
                <div>
                  <label className="field-label" style={{ fontSize: '0.82rem', color: 'var(--ink-ghost)' }}>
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

              <div className="toggle-row" style={{ marginTop: '20px', opacity: isUploading ? 0.5 : 1, pointerEvents: isUploading ? 'none' : 'auto' }}>
                <input type="checkbox" id="uploadFaceToggle" checked={detectFaces} onChange={handleFaceToggle} disabled={isUploading} />
                <label htmlFor="uploadFaceToggle">
                  Enable Facial Recognition
                  <span className="toggle-hint"> (slower)</span>
                </label>
              </div>

              <DrivePipeline p={drivePipeline} />

              {session && (
                <button
                  className="drive-pick-btn"
                  onClick={handleDrivePick}
                  disabled={driveLoading || isUploading}
                  type="button"
                  style={{ marginTop: '4px' }}
                >
                  {driveLoading ? (
                    <><span className="upload-spinner" />
                      {drivePipeline?.total > 0
                        ? 'Downloading ' + drivePipeline.downloaded + ' / ' + drivePipeline.total + ' files…'
                        : 'Opening Drive…'}
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 87.3 78" style={{ flexShrink: 0 }}>
                        <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da" />
                        <path d="M43.65 25L29.9 0c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47" />
                        <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75L85.1 57.5c.8-1.4 1.2-2.95 1.2-4.5H58.8l5.85 11.65z" fill="#ea4335" />
                        <path d="M43.65 25L57.4 0H29.9z" fill="#00832d" />
                        <path d="M58.8 53H86.3l-28.7-48.5c-1.35-.8-2.9-1.2-4.5-1.2H43.65L58.8 53z" fill="#2684fc" />
                        <path d="M27.5 53l-13.75 23.8c1.6.4 3.25.65 4.95.65h50c1.7 0 3.35-.25 4.95-.65L58.8 53z" fill="#ffba00" />
                      </svg>
                      Import from Google Drive
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Right: Drop zone */}
            <div>
              <label className="field-label">Images or Folders</label>
              <div
                className={"drop-area upload-drop" + (isDrag ? ' drag-active' : '')}
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(true); }}
                onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(false); }}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
              >
                {uploadFiles.length > 0 ? (
                  <>
                    <button className="upload-clear-btn" onClick={(e) => { e.stopPropagation(); setUploadFiles([]); }}>✕</button>
                    <div className="upload-stack">
                      {uploadPreviews.map((url, i) => {
                        const pos = 3 - uploadPreviews.length + i;
                        return <img key={i} src={url} alt="" className={"stack-img stack-pos-" + pos} />;
                      })}
                      <div className="stack-count">{uploadFiles.length}</div>
                    </div>
                    <p className="drop-primary" style={{ color: 'var(--mint)' }}>Images Staged ✓</p>
                    <p className="drop-secondary" style={{ maxWidth: '200px', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {uploadFiles.slice(-3).map(f => f.name).join(', ')}
                      {uploadFiles.length > 3 ? ` …+${uploadFiles.length - 3} more` : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="drop-icon">
                      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                    </div>
                    <p className="drop-primary">Drag &amp; Drop Folders</p>
                    <p className="drop-secondary">or click to browse files</p>
                  </>
                )}
                <input type="file" multiple ref={inputRef} style={{ display: 'none' }} onChange={handleChange} accept="image/*" />
              </div>
            </div>
          </div>

          {/* Progress / Upload button */}
          {isUploading ? (
            <div className="progress-wrap">
              <div className="progress-head">
                <span>Vectorizing &amp; Extracting Features…</span>
                <span className="progress-pct">{uploadProgress}%</span>
              </div>
              <div className="progress-bg">
                <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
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
              style={{ marginTop: '28px' }}
              onClick={handleUpload}
              disabled={uploadFiles.length === 0 || !categoryName}
            >
              ☁️&nbsp; Vectorize &amp; Upload {uploadFiles.length > 0 ? `${uploadFiles.length} Image${uploadFiles.length > 1 ? 's' : ''}` : 'Collection'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}