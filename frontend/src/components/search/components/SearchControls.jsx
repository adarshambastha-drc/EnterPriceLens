// src/features/search/components/SearchControls.jsx
import React, { useRef, useState } from 'react';
import CameraModal from './CameraModal';

export default function SearchControls({ state, actions, session, logEvent, setShowFaceWarn }) {
  const [isDrag, setIsDrag] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const inputRef = useRef(null);

  const handleCameraCapture = async (files, previewUrls) => {
    if (Array.isArray(files)) {
      // Multi-photo face search: 3 angles merged
      logEvent('search.camera_captured_multi', { count: files.length });

      // Store all 3 files and auto-enable facial recognition
      // DO NOT call resetState() - it would clear multiCameraFiles!
      actions.setMultiCameraFiles(files);
      actions.setQueryPreview(previewUrls[0]); // Show first preview in sidebar
      actions.setDetectFaces(true); // Auto-enable facial recognition for multi-angle

      // Just clear the search results, not the input files
      actions.setHasSearched(false);
      actions.setResults([]);
      actions.setFaceGroups([]);
      // Will search all 3 on handleSearch
    } else {
      // Single photo (backward compat)
      actions.resetState();
      actions.setQueryFile(files);
      actions.setQueryPreview(previewUrls);
      logEvent('search.camera_captured', { filename: files.name });
    }
  };

  const handleFile = (file) => {
    if (!file?.type.startsWith('image/')) return;
    actions.setQueryFile(file); actions.setQueryPreview(URL.createObjectURL(file));
    actions.resetState();
    logEvent('search.image_selected', { filename: file.name });
  };

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const clearQuery = (e) => {
    e.stopPropagation();
    actions.setQueryFile(null); actions.setQueryPreview(null); actions.resetState();
    if (inputRef.current) inputRef.current.value = '';
    logEvent('search.image_cleared');
  };

  return (
    <aside className="page-sidebar">
      {showCamera && (
        <CameraModal
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

      <div className="glass-card search-control-card">
        <span className="section-eyebrow">// smart search</span>
        <h2 className="section-h2">Query <span>Image</span></h2>
        <p className="section-sub" style={{marginBottom:'24px'}}>
          Upload a reference image to search the vector database.
        </p>

        <div className={`drop-area search-drop ${isDrag ? ' drag-active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(true); }}
          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(false); }}
          onDrop={handleDrop}
          onClick={() => !state.multiCameraFiles && inputRef.current?.click()}>

          {state.multiCameraFiles ? (
            // Multi-camera preview: show all 3 angles
            <div className="search-preview-wrap">
              <div style={{ display: 'flex', gap: '8px', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                <img src={state.queryPreview} alt="Front" className="search-preview-img" style={{ flex: 1 }} />
                <div style={{ textAlign: 'center', color: 'var(--ink-dim)', fontSize: '0.8rem', fontWeight: 600 }}>
                  ✅ 3 Photos<br/>Ready to<br/>Search
                </div>
              </div>
              <button className="search-clear-btn" onClick={clearQuery}>✕</button>
            </div>
          ) : state.queryPreview ? (
            <div className="search-preview-wrap">
              <img src={state.queryPreview} alt="Query" className="search-preview-img" />
              <button className="search-clear-btn" onClick={clearQuery}>✕</button>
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
          <input type="file" ref={inputRef} style={{display:'none'}} onChange={e => handleFile(e.target.files?.[0])} accept="image/*" />
        </div>

        <button className="camera-pick-btn" onClick={() => setShowCamera(true)} type="button">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
            <circle cx="12" cy="13" r="4"/>
          </svg>
          Use Camera
        </button>

        {session && (
          <button className="drive-pick-btn" onClick={actions.handleDrivePick} disabled={state.driveLoading} type="button">
            {state.driveLoading ? (
              <><span className="search-spinner" /> Connecting…</>
            ) : (
              <>Pick from Google Drive</>
            )}
          </button>
        )}

        <div className="slider-wrap">
          <div className="slider-row">
            <span>Similarity Threshold</span>
            <span className="slider-value">{state.minScore}%</span>
          </div>
          <input type="range" min="0" max="100" value={state.minScore}
            onChange={e => actions.setMinScore(e.target.value)} className="styled-range" />
        </div>

        <div className="toggle-row" style={{opacity:state.isSearching?0.5:1, pointerEvents:state.isSearching?'none':'auto'}}>
          <input type="checkbox" id="searchFaceToggle" checked={state.detectFaces}
            onChange={(e) => e.target.checked ? setShowFaceWarn(true) : actions.setDetectFaces(false)} disabled={state.isSearching} />
          <label htmlFor="searchFaceToggle">
            Enable Facial Recognition <span className="toggle-hint">(slower)</span>
          </label>
        </div>

        <button className="btn-primary" onClick={actions.handleSearch} disabled={state.isSearching || (!state.queryFile && !state.multiCameraFiles)}>
          {state.isSearching ? <><span className="search-spinner" />Searching…</> : '🔍 Execute Search'}
        </button>
      </div>
    </aside>
  );
}