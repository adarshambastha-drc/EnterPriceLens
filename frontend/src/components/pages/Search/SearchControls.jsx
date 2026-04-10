// src/components/pages/Search/SearchControls.jsx
import React, { useState } from 'react';
import { openDrivePicker } from '@/hooks/useDrivePicker';

export function SearchControls({
  queryPreview, isSearching, minScore, setMinScore,
  detectFaces, handleFaceToggle, onClearQuery, onSearch,
  onFileSelect, session, inputRef,
}) {
  const [isDrag, setIsDrag] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);

  const handleDrop = async (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file?.type.startsWith('image/')) {
      onFileSelect(file, URL.createObjectURL(file));
    }
  };

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file, URL.createObjectURL(file));
  };

  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true);
    try {
      const accessToken = session.provider_token;
      if (!accessToken) throw new Error('No provider token');
      await openDrivePicker(accessToken, (file) => {
        onFileSelect(file, URL.createObjectURL(file));
        setDriveLoading(false);
      });
    } catch (err) {
      alert('Google Drive requires re-signing in with Google.');
      setDriveLoading(false);
    }
  };

  return (
    <div className="glass-card search-control-card">
      <span className="section-eyebrow">// smart search</span>
      <h2 className="section-h2">Query <span>Image</span></h2>
      <p className="section-sub" style={{marginBottom:'24px'}}>Upload a reference image to search the vector database.</p>
      <div
        className={`drop-area search-drop${isDrag ? ' drag-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(false); }}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        {queryPreview ? (
          <div className="search-preview-wrap">
            <img src={queryPreview} alt="Query" className="search-preview-img" />
            <button className="search-clear-btn" onClick={(e) => { e.stopPropagation(); onClearQuery(); }}>✕</button>
          </div>
        ) : (
          <>
            <div className="drop-icon">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
              </svg>
            </div>
            <p className="drop-primary">Drag &amp; Drop image here</p>
            <p className="drop-secondary">or click to browse · jpg, png, webp</p>
          </>
        )}
        <input type="file" ref={inputRef} style={{display:'none'}} onChange={handleChange} accept="image/*" />
      </div>
      {session && (
        <button className="drive-pick-btn" onClick={handleDrivePick} disabled={driveLoading} type="button">
          {driveLoading ? <><span className="search-spinner" /> Connecting…</> : <>📂 Pick from Google Drive</>}
        </button>
      )}
      <div className="slider-wrap">
        <div className="slider-row"><span>Similarity Threshold</span><span className="slider-value">{minScore}%</span></div>
        <input type="range" min="0" max="100" value={minScore} onChange={e => setMinScore(e.target.value)} className="styled-range" />
      </div>
      <div className="toggle-row" style={{opacity:isSearching?0.5:1, pointerEvents:isSearching?'none':'auto'}}>
        <input type="checkbox" id="searchFaceToggle" checked={detectFaces} onChange={handleFaceToggle} disabled={isSearching} />
        <label htmlFor="searchFaceToggle">Enable Facial Recognition <span className="toggle-hint">(slower)</span></label>
      </div>
      <button className="btn-primary" onClick={onSearch} disabled={isSearching || !queryPreview}>
        {isSearching ? <><span className="search-spinner" />Searching…</> : '🔍  Execute Search'}
      </button>
    </div>
  );
}