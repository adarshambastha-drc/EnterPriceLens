import React, { useState, useRef } from 'react';
import './Search.css';

export default function Search({ API_BASE_URL, pineconeKey, cloudinarySecret, setSelectedImageUrl }) {
  const [queryFile,    setQueryFile]    = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [minScore,     setMinScore]     = useState(70);
  const [results,      setResults]      = useState([]);
  const [isSearching,  setIsSearching]  = useState(false);
  const [hasSearched,  setHasSearched]  = useState(false);
  const [detectFaces,  setDetectFaces]  = useState(false);
  const [isDrag,       setIsDrag]       = useState(false);
  const [showFaceWarn, setShowFaceWarn] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file?.type.startsWith('image/')) { setQueryFile(file); setQueryPreview(URL.createObjectURL(file)); setHasSearched(false); setResults([]); }
    else alert('Please drop an image file.');
  };
  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) { setQueryFile(file); setQueryPreview(URL.createObjectURL(file)); setHasSearched(false); setResults([]); }
  };
  const clearQuery = (e) => {
    e.stopPropagation();
    setQueryFile(null); setQueryPreview(null); setHasSearched(false); setResults([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFaceToggle = (e) => {
    if (e.target.checked) setShowFaceWarn(true);
    else setDetectFaces(false);
  };
  const confirmFaceOn = () => { setDetectFaces(true);  setShowFaceWarn(false); };
  const cancelFaceOn  = () => { setDetectFaces(false); setShowFaceWarn(false); };

  const handleSearch = async () => {
    if (!queryFile) return alert('Please select an image to search.');
    setIsSearching(true); setHasSearched(false);
    const fd = new FormData();
    fd.append('file', queryFile);
    fd.append('detect_faces', detectFaces);
    fd.append('user_pinecone_key', pineconeKey || '');
    fd.append('user_cloudinary_url', cloudinarySecret || '');
    try {
      const res = await fetch(`${API_BASE_URL}/api/search`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Search failed.'); }
      const data = await res.json();
      setResults(data.results || []); setHasSearched(true);
    } catch (err) { alert(`Search failed: ${err.message}`); }
    setIsSearching(false);
  };

  const handleDownload = async (url, idx) => {
    try {
      const res  = await fetch(url);
      const blob = await res.blob();
      const a    = document.createElement('a');
      a.href     = URL.createObjectURL(blob);
      a.download = `match-${idx + 1}.jpg`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch { window.open(url, '_blank'); }
  };

  const displayed = results.filter(r => Math.round(r.score * 100) >= minScore);

  return (
    <div className="search-page-wrap page-fade">

      {showFaceWarn && (
        <div className="face-warn-overlay" onClick={cancelFaceOn}>
          <div className="face-warn-modal" onClick={e => e.stopPropagation()}>
            <div className="face-warn-icon">⚠️</div>
            <h3 className="face-warn-title">Enable Facial Recognition?</h3>
            <p className="face-warn-body">
              Facial Recognition runs a <strong>second AI pipeline</strong> (RetinaFace + GhostFaceNet)
              on top of the standard object search. Because the backend runs on a <strong>low-power machine</strong>,
              this can increase search time by <strong>3–10×</strong>.
            </p>
            <p className="face-warn-body" style={{marginTop:'10px'}}>
              ✅ <strong>Keep it OFF</strong> unless you are specifically searching for people or faces in your database.
            </p>
            <div className="face-warn-actions">
              <button className="face-warn-cancel" onClick={cancelFaceOn}>Keep it Off</button>
              <button className="face-warn-confirm" onClick={confirmFaceOn}>Enable Anyway</button>
            </div>
          </div>
        </div>
      )}

      <div className="search-bg-grid" aria-hidden="true" />

      <div className="page-split">
        <aside className="page-sidebar">
          <div className="glass-card search-control-card">
            <span className="section-eyebrow">// smart search</span>
            <h2 className="section-h2">Query <span>Image</span></h2>
            <p className="section-sub" style={{marginBottom:'24px'}}>
              Upload a reference image to search the vector database.
            </p>

            <div
              className={"drop-area search-drop" + (isDrag ? ' drag-active' : '')}
              onDragOver={(e)=>{e.preventDefault();e.stopPropagation();setIsDrag(true);}}
              onDragLeave={(e)=>{e.preventDefault();e.stopPropagation();setIsDrag(false);}}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
            >
              {queryPreview ? (
                <div className="search-preview-wrap">
                  <img src={queryPreview} alt="Query" className="search-preview-img" />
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
              <input type="file" ref={inputRef} style={{display:'none'}} onChange={handleChange} accept="image/*" />
            </div>

            <div className="slider-wrap">
              <div className="slider-row">
                <span>Similarity Threshold</span>
                <span className="slider-value">{minScore}%</span>
              </div>
              <input
                type="range" min="0" max="100" value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
                className="styled-range"
              />
            </div>

            <div className="toggle-row" style={{opacity:isSearching?0.5:1, pointerEvents:isSearching?'none':'auto'}}>
              <input type="checkbox" id="searchFaceToggle" checked={detectFaces} onChange={handleFaceToggle} disabled={isSearching} />
              <label htmlFor="searchFaceToggle">
                Enable Facial Recognition
                <span className="toggle-hint"> (slower)</span>
              </label>
            </div>

            <button className="btn-primary" onClick={handleSearch} disabled={isSearching || !queryFile}>
              {isSearching ? <><span className="search-spinner" />Searching…</> : '🔍  Execute Search'}
            </button>
          </div>
        </aside>

        <main className="page-main">
          {displayed.length > 0 ? (
            <div className="results-section">
              <div className="results-head">
                <h2 className="results-title">Matches Found</h2>
                <span className="count-badge">{displayed.length} Results</span>
              </div>
              <div className="results-grid">
                {displayed.map((r, i) => (
                  <div key={i} className="result-card">
                    <img src={r.url} alt="Match" className="result-img" onClick={() => setSelectedImageUrl(r.url)} />
                    <div className="result-overlay">
                      <span className={"result-caption " + (r.caption?.includes('Identity') ? 'caption-face' : 'caption-object')}>
                        {r.caption || 'Visual Match'}
                      </span>
                      <span className="result-score">{Math.round(r.score * 100)}%</span>
                    </div>
                    <button
                      className="result-download-btn"
                      onClick={(e) => { e.stopPropagation(); handleDownload(r.url, i); }}
                      title="Download image"
                    >⬇</button>
                  </div>
                ))}
              </div>
            </div>
          ) : hasSearched ? (
            <div className="empty-state" style={{borderColor:'rgba(255,85,51,0.25)'}}>
              <div className="empty-icon">🏜️</div>
              <h2 className="empty-title">No Matches Found</h2>
              <p className="empty-desc">The AI could not find any images above your <strong>{minScore}%</strong> threshold. Try lowering the slider.</p>
            </div>
          ) : (
            <div className="empty-state search-empty-state">
              <div className="search-empty-visual">
                <div className="search-pulse-ring" />
                <div className="search-pulse-ring delay-1" />
                <div className="search-pulse-ring delay-2" />
                <div className="empty-icon" style={{position:'relative',zIndex:1}}>✨</div>
              </div>
              <h2 className="empty-title">Awaiting Query</h2>
              <p className="empty-desc">Upload a query image and run a search to see AI-matched results from your vector database.</p>
              <div className="search-hint-pills">
                <span className="hint-pill">🖼️ Drop any image</span>
                <span className="hint-pill">🎯 Adjust threshold</span>
                <span className="hint-pill">🔍 Hit search</span>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}