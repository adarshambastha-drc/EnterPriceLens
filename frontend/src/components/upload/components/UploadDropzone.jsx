// src/features/upload/components/UploadDropzone.jsx
import React, { useState } from 'react';

export default function UploadDropzone({ state, actions, inputRef }) {
  const [isDrag, setIsDrag] = useState(false);

  const handleDrop = async (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    const items = e.dataTransfer.items;
    if (items) {
      const arrs = await Promise.all(Array.from(items).map(i => { const en = i.webkitGetAsEntry(); return en ? actions.getFilesFromEntry(en) : []; }));
      actions.addFiles(arrs.flat());
    } else {
      actions.addFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div>
      <label className="field-label">Images or Folders</label>
      <div className={`drop-area upload-drop ${isDrag ? ' drag-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDrag(true); }}
        onDragLeave={() => setIsDrag(false)} onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        {state.uploadFiles.length > 0 ? (
          <>
            <button className="upload-clear-btn" onClick={(e) => { e.stopPropagation(); actions.setUploadFiles([]); }}>✕</button>
            <div className="upload-stack">
              {state.uploadPreviews.map((url, i) => <img key={i} src={url} alt="" className={`stack-img stack-pos-${3 - state.uploadPreviews.length + i}`} />)}
              <div className="stack-count">{state.uploadFiles.length}</div>
            </div>
            <p className="drop-primary" style={{ color: 'var(--mint)' }}>Images Staged ✓</p>
            <p className="drop-secondary" style={{ maxWidth: '200px', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {state.uploadFiles.slice(-3).map(f => f.name).join(', ')}
              {state.uploadFiles.length > 3 ? ` …+${state.uploadFiles.length - 3} more` : ''}
            </p>
          </>
        ) : (
          <>
            <div className="drop-icon"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg></div>
            <p className="drop-primary">Drag &amp; Drop Folders</p>
            <p className="drop-secondary">or click to browse files</p>
          </>
        )}
        <input type="file" multiple ref={inputRef} style={{ display: 'none' }} onChange={(e) => { if (e.target.files) actions.addFiles(Array.from(e.target.files)); }} accept="image/*" />
      </div>
    </div>
  );
}