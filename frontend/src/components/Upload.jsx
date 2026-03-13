import React, { useState, useRef, useEffect } from 'react';
import './Upload.css';

export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories }) {
  const [uploadFiles,    setUploadFiles]    = useState([]);
  const [categoryName,   setCategoryName]   = useState('');
  const [isUploading,    setIsUploading]    = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [detectFaces,    setDetectFaces]    = useState(false);  // ← default OFF
  const [isDrag,         setIsDrag]         = useState(false);
  const [showFaceWarn,   setShowFaceWarn]   = useState(false);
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

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return alert('Select files and enter a folder name.');
    setIsUploading(true); setUploadProgress(0);
    let done = 0;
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
          // FIX #9: Handle non-JSON responses gracefully
          let errMsg = 'Upload failed. Please try again.';
          try {
            const e = await res.json();
            errMsg = e.detail || errMsg;
          } catch {
            if (res.status === 404) errMsg = 'Pinecone index not found. Please go to Settings and click "Verify & Save" to recreate your indexes.';
            else if (res.status === 401) errMsg = 'Invalid Pinecone API Key. Please check your key in Settings.';
            else if (res.status === 500) errMsg = 'Server error during upload. Please try again or re-verify your keys in Settings.';
          }
          throw new Error(errMsg);
        }
        done++;
        // Set to 99% after the last file — jump to 100% only when fully done
        setUploadProgress(done === uploadFiles.length ? 99 : Math.round((done / uploadFiles.length) * 95));
      }
      // Reach 100% only after everything is complete
      setUploadProgress(100);
      await new Promise(r => setTimeout(r, 600)); // let bar visually hit 100
      alert(`✅ Successfully uploaded ${done} images!`);
      setUploadFiles([]); setCategoryName('');
      fetchCategories();
    } catch (err) { alert(`Upload failed: ${err.message}`); }
    setIsUploading(false); setUploadProgress(0);
  };

  return (
    <div className="center-wrap page-fade">

      {/* Face warning modal */}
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
              ✅ <strong>Only enable this</strong> if your database contains <strong>human faces</strong> you want to search by identity.
            </p>
            <div className="face-warn-actions">
              <button className="face-warn-cancel" onClick={cancelFaceOn}>Keep it Off</button>
              <button className="face-warn-confirm" onClick={confirmFaceOn}>Enable Anyway</button>
            </div>
          </div>
        </div>
      )}

      <div className="center-card">
        <div className="glass-card">
          <div style={{marginBottom:'32px', textAlign:'center'}}>
            <span className="section-eyebrow">// data ingestion</span>
            <h2 className="section-h2">Upload <span>Images</span></h2>
            <p className="section-sub">Vectorize images or entire folders into your Pinecone index.</p>
          </div>

          <div className="upload-form-grid">
            {/* Left: folder */}
            <div className="upload-left-col">
              <label className="field-label">📁 Create or Pick a Folder</label>
              <p className="upload-folder-hint">
                Name a new folder to upload into, or pick an existing one from your Cloudinary database.
              </p>
              <input
                type="text"
                className="field-input"
                placeholder="e.g. wildlife-2025, employee-faces…"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                style={{marginBottom:'16px'}}
              />
              {categories.length > 0 && (
                <div>
                  <label className="field-label" style={{fontSize:'0.82rem',color:'var(--ink-ghost)'}}>
                    Or pick from your existing Cloudinary folders:
                  </label>
                  <select
                    className="field-select"
                    value={categories.includes(categoryName) ? categoryName : ''}
                    onChange={(e) => setCategoryName(e.target.value)}
                  >
                    <option value="" disabled>— Choose a folder —</option>
                    {categories.map(c => <option key={c} value={c}>📁 {c}</option>)}
                  </select>
                </div>
              )}

              <div className="toggle-row" style={{marginTop:'20px', opacity:isUploading?0.5:1, pointerEvents:isUploading?'none':'auto'}}>
                <input type="checkbox" id="uploadFaceToggle" checked={detectFaces} onChange={handleFaceToggle} disabled={isUploading} />
                <label htmlFor="uploadFaceToggle">
                  Enable Facial Recognition
                  <span className="toggle-hint"> (slower)</span>
                </label>
              </div>
            </div>

            {/* Right: drop zone */}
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
                  ? `Processing image ${Math.ceil((uploadProgress / 95) * uploadFiles.length)} of ${uploadFiles.length}…`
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
              ☁️  Process &amp; Upload {uploadFiles.length > 0 ? `${uploadFiles.length} Images` : 'Batch'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}