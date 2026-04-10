// src/components/pages/Upload/UploadDropZone.jsx
import React, { useRef, useState } from 'react';

export function UploadDropZone({ uploadFiles, setUploadFiles, isUploading }) {
  const [isDrag, setIsDrag] = useState(false);
  const inputRef = useRef(null);
  const [uploadPreviews, setUploadPreviews] = useState([]);

  React.useEffect(() => {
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

  const clearFiles = (e) => { e.stopPropagation(); setUploadFiles([]); };

  return (
    <div>
      <label className="field-label">Images or Folders</label>
      <div
        className={`drop-area upload-drop${isDrag ? ' drag-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(false); }}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        {uploadFiles.length > 0 ? (
          <>
            <button className="upload-clear-btn" onClick={clearFiles}>✕</button>
            <div className="upload-stack">
              {uploadPreviews.map((url, i) => {
                const pos = 3 - uploadPreviews.length + i;
                return <img key={i} src={url} alt="" className={`stack-img stack-pos-${pos}`} />;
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
  );
}