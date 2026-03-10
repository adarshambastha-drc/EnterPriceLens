import React, { useState, useRef, useEffect } from 'react';
import './Upload.css';

export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories }) {
  const [uploadFiles,    setUploadFiles]    = useState([]);
  const [categoryName,   setCategoryName]   = useState('');
  const [isUploading,    setIsUploading]    = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [detectFaces,    setDetectFaces]    = useState(true);
  const [isDrag,         setIsDrag]         = useState(false);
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
      const existing = new Set(prev.map(f => f.name+f.size));
      return [...prev, ...imgs.filter(f => !existing.has(f.name+f.size))];
    });
  };

  const handleDrop = async (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    const items = e.dataTransfer.items;
    if (items) {
      const arrs = await Promise.all(Array.from(items).map(i => { const e=i.webkitGetAsEntry(); return e ? getFilesFromEntry(e) : []; }));
      addFiles(arrs.flat());
    } else addFiles(Array.from(e.dataTransfer.files));
  };

  const handleChange = (e) => { if (e.target.files) addFiles(Array.from(e.target.files)); };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return alert("Select files and enter a folder name.");
    setIsUploading(true); setUploadProgress(0);
    let done = 0;
    try {
      for (const file of uploadFiles) {
        const fd = new FormData();
        fd.append("files", file);
        fd.append("folder_name", categoryName);
        fd.append("detect_faces", detectFaces);
        fd.append("user_pinecone_key", pineconeKey||"");
        fd.append("user_cloudinary_url", cloudinarySecret||"");
        const res = await fetch(`${API_BASE_URL}/api/upload`, { method:"POST", body:fd });
        if (!res.ok) {
          const e = await res.json();
          throw new Error(e.detail || "Upload failed.");
        }
        done++;
        setUploadProgress(Math.round((done/uploadFiles.length)*100));
      }
      alert(`✅ Successfully uploaded ${done} images!`);
      setUploadFiles([]); setCategoryName('');
      fetchCategories();
    } catch (err) { alert(`Upload failed: ${err.message}`); }
    setIsUploading(false); setUploadProgress(0);
  };

  return (
    <div className="center-wrap page-fade">
      <div className="center-card">
        <div className="glass-card">
          {/* Header */}
          <div style={{marginBottom:'32px', textAlign:'center'}}>
            <span className="section-eyebrow">// data ingestion</span>
            <h2 className="section-h2">Upload <span>Images</span></h2>
            <p className="section-sub">Vectorize images or entire folders into your Pinecone index.</p>
          </div>

          <div className="upload-form-grid">
            {/* Left: folder name */}
            <div className="upload-left-col">
              <label className="field-label">Destination Folder</label>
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
                  <label className="field-label" style={{fontSize:'0.82rem',color:'var(--ink-ghost)'}}>Or pick an existing folder:</label>
                  <select
                    className="field-select"
                    value={categories.includes(categoryName)?categoryName:""}
                    onChange={(e) => setCategoryName(e.target.value)}
                  >
                    <option value="" disabled>— Choose a folder —</option>
                    {categories.map(c => <option key={c} value={c}>📁 {c}</option>)}
                  </select>
                </div>
              )}

              {/* Face detection toggle */}
              <div className="toggle-row" style={{marginTop:'20px', opacity:isUploading?0.5:1, pointerEvents:isUploading?'none':'auto'}}>
                <input type="checkbox" id="uploadFaceToggle" checked={detectFaces} onChange={(e) => setDetectFaces(e.target.checked)} disabled={isUploading} />
                <label htmlFor="uploadFaceToggle">Enable Facial Recognition (Slower)</label>
              </div>
            </div>

            {/* Right: drop zone */}
            <div>
              <label className="field-label">Images or Folders</label>
              <div
                className={`drop-area upload-drop${isDrag?' drag-active':''}`}
                onDragOver={(e)=>{e.preventDefault();e.stopPropagation();setIsDrag(true);}}
                onDragLeave={(e)=>{e.preventDefault();e.stopPropagation();setIsDrag(false);}}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
              >
                {uploadFiles.length > 0 ? (
                  <>
                    <button className="upload-clear-btn" onClick={(e)=>{e.stopPropagation();setUploadFiles([]);}}>✕</button>
                    <div className="upload-stack">
                      {uploadPreviews.map((url,i) => {
                        const pos = 3 - uploadPreviews.length + i;
                        return <img key={i} src={url} alt="" className={`stack-img stack-pos-${pos}`} />;
                      })}
                      <div className="stack-count">{uploadFiles.length}</div>
                    </div>
                    <p className="drop-primary" style={{color:'var(--mint)'}}>Images Staged ✓</p>
                    <p className="drop-secondary" style={{maxWidth:'200px',textAlign:'center',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                      {uploadFiles.slice(-3).map(f=>f.name).join(', ')}
                      {uploadFiles.length > 3 ? ` …+${uploadFiles.length-3} more` : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="drop-icon">
                      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      </svg>
                    </div>
                    <p className="drop-primary">Drag & Drop Folders</p>
                    <p className="drop-secondary">or click to browse files</p>
                  </>
                )}
                <input type="file" multiple ref={inputRef} style={{display:'none'}} onChange={handleChange} accept="image/*" />
              </div>
            </div>
          </div>

          {/* Progress / Button */}
          {isUploading ? (
            <div className="progress-wrap">
              <div className="progress-head">
                <span>Vectorizing & Extracting Features…</span>
                <span className="progress-pct">{uploadProgress}%</span>
              </div>
              <div className="progress-bg">
                <div className="progress-fill" style={{width:`${uploadProgress}%`}} />
              </div>
            </div>
          ) : (
            <button
              className="btn-primary"
              style={{marginTop:'28px'}}
              onClick={handleUpload}
              disabled={uploadFiles.length===0||!categoryName}
            >
              ☁️  Process & Upload {uploadFiles.length > 0 ? `${uploadFiles.length} Images` : 'Batch'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}