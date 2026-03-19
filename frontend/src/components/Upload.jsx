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

// Drive: download one batch of files, size-check each, return valid ones
// Large files (>10MB) are skipped immediately — never downloaded fully
async function downloadDriveBatch(driveFiles, accessToken) {
  const MAX_BYTES = 10 * 1024 * 1024; // 10 MB Cloudinary free limit
  const valid   = [];
  const skipped = [];
  await Promise.all(driveFiles.map(async (f) => {
    try {
      const url = `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!res.ok) { skipped.push({ name: f.name, reason: 'Download failed' }); return; }
      const blob = await res.blob();
      if (blob.size > MAX_BYTES) {
        skipped.push({ name: f.name, reason: (blob.size / 1024 / 1024).toFixed(1) + ' MB — max 10 MB' });
        return;
      }
      valid.push(new File([blob], f.name, { type: blob.type || 'image/jpeg' }));
    } catch {
      skipped.push({ name: f.name, reason: 'Download failed' });
    }
  }));
  return { valid, skipped };
}

async function openDrivePickerMulti(accessToken, onBatchReady, onProgress) {
  await loadGapiScript();
  await new Promise(r => window.gapi.load('picker', r));

  const pickerCallback = async (data) => {
    if (data.action !== window.google.picker.Action.PICKED) return;
    const allFiles = data.docs;
    const BATCH    = 5;
    const total    = allFiles.length;
    if (onProgress) onProgress({ downloaded: 0, total });

    // ── Shared queue between downloader and uploader ──────────
    const queue     = [];   // batches of valid files waiting to upload
    let   dlDone    = false; // signals downloader finished

    // ── PRODUCER: download batches, push into queue ───────────
    const downloader = async () => {
      let downloaded = 0;
      for (let i = 0; i < total; i += BATCH) {
        const chunk = allFiles.slice(i, i + BATCH);
        const { valid, skipped } = await downloadDriveBatch(chunk, accessToken);
        downloaded += chunk.length;
        if (onProgress) onProgress({ downloaded, total });
        if (valid.length > 0 || skipped.length > 0) {
          queue.push({ valid, skipped }); // push to queue for uploader
        }
        await new Promise(r => setTimeout(r, 10)); // yield to uploader
      }
      dlDone = true; // signal: no more batches coming
    };

    // ── CONSUMER: upload batches as they arrive in queue ──────
    const uploader = async () => {
      while (!dlDone || queue.length > 0) {
        if (queue.length > 0) {
          const { valid, skipped } = queue.shift();
          await onBatchReady(valid, skipped); // upload this batch
        } else {
          // Queue empty but downloader still running — wait briefly
          await new Promise(r => setTimeout(r, 20));
        }
      }
    };

    // ── Run both in parallel ───────────────────────────────────
    await Promise.all([downloader(), uploader()]);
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
  const [driveProgress,  setDriveProgress]  = useState({ done: 0, total: 0 });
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
    if (!session || !categoryName.trim()) {
      if (!categoryName.trim()) toast('Enter a collection name first, then import from Drive.', 'error');
      return;
    }
    setDriveLoading(true);
    setDriveProgress({ done: 0, total: 0 });
    logEvent('upload.drive_picker_opened');

    const accessToken = session.provider_token;
    if (!accessToken) {
      toast('Google Drive access requires re-signing in with Google.', 'error');
      setDriveLoading(false); return;
    }

    // Counters across all batches
    let totalUploaded = 0;
    let totalSkipped  = [];

    try {
      await openDrivePickerMulti(
        accessToken,
        // onBatchReady — called immediately after each batch of 5 is downloaded
        async (validFiles, skippedFiles) => {
          if (skippedFiles?.length) totalSkipped.push(...skippedFiles);

          // Upload this batch immediately
          for (const file of validFiles) {
            try {
              const fd = new FormData();
              fd.append('files',               file);
              fd.append('folder_name',         categoryName);
              fd.append('detect_faces',        detectFaces);
              fd.append('user_pinecone_key',   pineconeKey    || '');
              fd.append('user_cloudinary_url', cloudinarySecret || '');
              fd.append('user_id',             session?.user?.id || '');
              const res = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: fd });
              if (res.ok) {
                totalUploaded++;
              } else {
                let errMsg = 'Upload failed';
                try { const e = await res.json(); errMsg = e.detail || errMsg; } catch {}
                totalSkipped.push({ name: file.name, reason: errMsg });
              }
            } catch (err) {
              totalSkipped.push({ name: file.name, reason: err.message });
            }
          }

          // Register folder in Supabase after first successful upload
          if (totalUploaded === validFiles.length && session) {
            await supabase.from('user_folders').upsert(
              { user_id: session.user.id, folder_name: categoryName },
              { onConflict: 'user_id,folder_name' }
            ).catch(() => {});
          }
        },
        // onProgress — update UI
        ({ downloaded, total, skipped }) => {
          setDriveProgress({ done: downloaded, total });
        }
      );

      // All batches done — show final summary
      setDriveLoading(false);
      setDriveProgress({ done: 0, total: 0 });

      if (totalUploaded > 0) {
        beep.upload();
        fetchCategories();
        if (totalSkipped.length === 0) {
          toast('✅ ' + totalUploaded + ' image' + (totalUploaded > 1 ? 's' : '') + ' imported and uploaded to "' + categoryName + '"!', 'success');
        } else {
          const skipNames = totalSkipped.map(s => s.name + ' (' + s.reason + ')').join(', ');
          toast('✅ ' + totalUploaded + ' uploaded · ⚠️ ' + totalSkipped.length + ' skipped: ' + skipNames, 'warning');
        }
        logEvent('upload.drive_complete', { uploaded: totalUploaded, skipped: totalSkipped.length });
      } else if (totalSkipped.length > 0) {
        beep.error();
        const skipNames = totalSkipped.map(s => s.name + ' (' + s.reason + ')').join(', ');
        toast('⚠️ All files skipped: ' + skipNames, 'error');
      }

    } catch (err) {
      console.error('Drive picker error:', err);
      toast('Could not open Google Drive. Please try again.', 'error');
      setDriveLoading(false);
      setDriveProgress({ done: 0, total: 0 });
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) {
      toast('Select images and enter a collection name.', 'error'); return;
    }
    setIsUploading(true); setUploadProgress(0);
    const _t0 = Date.now();
    let done = 0;
    const skipped = []; // { name, reason }
    const total = uploadFiles.length;
    logEvent('upload.initiated', {
      folder: categoryName, file_count: total,
      detect_faces: detectFaces,
      file_names: uploadFiles.slice(0,5).map(f => f.name),
    });
    try {
      for (const file of uploadFiles) {
        // ── Pre-flight: client-side size check ─────────────────
        // Cloudinary free tier limit is 10 MB (10485760 bytes)
        const MAX_CLD_BYTES = 10 * 1024 * 1024; // 10 MB
        if (file.size > MAX_CLD_BYTES) {
          skipped.push({ name: file.name, reason: `Too large (${(file.size / 1024 / 1024).toFixed(1)} MB — max 10 MB)` });
          done++;
          setUploadProgress(done === total ? 99 : Math.round((done / total) * 95));
          continue; // skip, do NOT abort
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
          let errMsg = 'Upload failed';
          try {
            const e = await res.json();
            errMsg = e.detail || errMsg;
          } catch {
            if (res.status === 404) errMsg = 'Pinecone index not found — re-verify keys in Settings.';
            else if (res.status === 401) errMsg = 'Invalid Pinecone API Key.';
            else if (res.status === 500) errMsg = 'Server error — re-verify keys in Settings.';
          }
          // ── Per-file error: detect specific skippable errors ──
          const isSkippable =
            errMsg.toLowerCase().includes('file size too large') ||
            errMsg.toLowerCase().includes('maximum is') ||
            errMsg.toLowerCase().includes('upgrade your plan') ||
            errMsg.toLowerCase().includes('10485760') ||
            res.status === 413;

          if (isSkippable) {
            // Extract size from Cloudinary error if possible
            const sizeMatch = errMsg.match(/Got (\d+)/);
            const sizeMB = sizeMatch ? (parseInt(sizeMatch[1]) / 1024 / 1024).toFixed(1) + ' MB' : 'too large';
            skipped.push({ name: file.name, reason: `File too large (${sizeMB} — max 10 MB on free tier)` });
          } else {
            // Non-skippable error (auth, network, server) — abort all
            throw new Error(errMsg);
          }
        } else {
          done++;
        }
        setUploadProgress(done === total ? 99 : Math.round(((done + skipped.length) / total) * 95));
      }

      // Register folder in Supabase if at least one succeeded
      if (done > 0 && session) {
        await supabase.from('user_folders').upsert(
          { user_id: session.user.id, folder_name: categoryName },
          { onConflict: 'user_id,folder_name' }
        );
      }

      setUploadProgress(100);
      await new Promise(r => setTimeout(r, 400));

      // ── Build result toast ──────────────────────────────────
      if (done > 0 && skipped.length === 0) {
        beep.upload();
        toast(`✅ Uploaded ${done} image${done > 1 ? 's' : ''} to "${categoryName}"!`, 'success');
      } else if (done > 0 && skipped.length > 0) {
        beep.upload();
        const skipNames = skipped.map(s => s.name + ' (' + s.reason + ')').join(', ');
        toast(`✅ ${done} uploaded · ⚠️ ${skipped.length} skipped (too large): ${skipNames}`, 'warning');
      } else if (done === 0 && skipped.length > 0) {
        beep.error();
        const skipNames = skipped.map(s => s.name + ' (' + s.reason + ')').join(', ');
        toast(`⚠️ All ${skipped.length} file${skipped.length > 1 ? 's' : ''} skipped — exceeded 10 MB limit: ${skipNames}`, 'error');
      }

      logEvent('upload.complete', {
        folder: categoryName, files_uploaded: done, files_skipped: skipped.length,
        detect_faces: detectFaces, duration_ms: Date.now() - _t0,
      });

      if (done > 0) {
        setUploadFiles([]); setCategoryName('');
        fetchCategories();
      } else {
        // Keep files in UI so user can see what was skipped
        setUploadFiles(prev => prev.filter(f => !skipped.find(s => s.name === f.name)));
      }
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

              {session && (
                <button
                  className="drive-pick-btn"
                  onClick={handleDrivePick}
                  disabled={driveLoading || isUploading}
                  type="button"
                  style={{ marginTop: '4px' }}
                >
                  {driveLoading ? (
                    <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:'6px', width:'100%'}}>
                      <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                        <span className="upload-spinner" />
                        {driveProgress.total > 0
                          ? `Downloading ${driveProgress.done} / ${driveProgress.total} files…`
                          : 'Opening Google Drive…'
                        }
                      </div>
                      {driveProgress.total > 0 && (
                        <div style={{width:'100%', height:'3px', background:'var(--border)', borderRadius:'2px', overflow:'hidden'}}>
                          <div style={{
                            height:'100%', borderRadius:'2px',
                            background:'var(--lime)',
                            width: driveProgress.total > 0
                              ? ((driveProgress.done / driveProgress.total) * 100) + '%'
                              : '0%',
                            transition:'width 0.3s ease',
                          }} />
                        </div>
                      )}
                    </div>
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