// src/components/Search.jsx
import React, { useState, useRef, useEffect } from 'react';
import './Search.css';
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

async function openDrivePicker(accessToken, onFilePicked) {
  await loadGapiScript();
  await new Promise(r => window.gapi.load('picker', r));
  const pickerCallback = async (data) => {
    if (data.action !== window.google.picker.Action.PICKED) return;
    const file = data.docs[0];
    const url  = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
    const res  = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    const blob = await res.blob();
    onFilePicked(new File([blob], file.name, { type: blob.type || 'image/jpeg' }));
  };
  await new Promise((resolve) => {
    if (window.google?.picker) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/platform.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
  const view = new window.google.picker.View(window.google.picker.ViewId.DOCS_IMAGES);
  new window.google.picker.PickerBuilder()
    .addView(view).setOAuthToken(accessToken).setCallback(pickerCallback)
    .setTitle('Select an image from Google Drive').build().setVisible(true);
}

export default function Search({
  API_BASE_URL, pineconeKey, cloudinarySecret,
  setSelectedImageUrl, session, isPersonalMode, showToast, snd,
}) {
  const [queryFile,    setQueryFile]    = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [minScore,     setMinScore]     = useState(70);
  const [results,      setResults]      = useState([]);
  const [isSearching,  setIsSearching]  = useState(false);
  const [hasSearched,  setHasSearched]  = useState(false);
  const [faceGroups,        setFaceGroups]        = useState([]);
  const [searchMode,        setSearchMode]        = useState('object');
  const [faceDetectWarning, setFaceDetectWarning] = useState(false); // true when face ON but no face found
  const [activeFace,   setActiveFace]   = useState(null);   // selected face group idx
  const [detectFaces,  setDetectFaces]  = useState(false);
  const [isDrag,       setIsDrag]       = useState(false);
  const [showFaceWarn, setShowFaceWarn] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);
  const inputRef = useRef(null);

  const toast = showToast || ((msg, t) => t === 'error' ? alert(msg) : null);
  const beep  = snd       || { success: () => {}, error: () => {} };
  const { logEvent } = useLogger(session, isPersonalMode, 'search');

  // Log page visit once on mount
  useEffect(() => {
    logPageVisit('search', session?.user?.id, isPersonalMode, {}, session);
  }, []);

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file?.type.startsWith('image/')) {
      setQueryFile(file); setQueryPreview(URL.createObjectURL(file));
      setHasSearched(false); setResults([]); setFaceGroups([]); setSearchMode('object'); setActiveFace(null); setFaceDetectWarning(false);
      logEvent('search.image_dropped', { filename: file.name, size_kb: Math.round(file.size / 1024) });
    } else toast('Please drop an image file.', 'error');
  };

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setQueryFile(file); setQueryPreview(URL.createObjectURL(file));
      setHasSearched(false); setResults([]); setFaceGroups([]); setSearchMode('object'); setActiveFace(null); setFaceDetectWarning(false);
      logEvent('search.image_selected', { filename: file.name, size_kb: Math.round(file.size / 1024) });
    }
  };

  const clearQuery = (e) => {
    e.stopPropagation();
    setQueryFile(null); setQueryPreview(null); setHasSearched(false); setResults([]); setFaceGroups([]); setSearchMode('object'); setActiveFace(null); setFaceDetectWarning(false);
    if (inputRef.current) inputRef.current.value = '';
    logEvent('search.image_cleared');
  };

  const handleFaceToggle = (e) => {
    if (e.target.checked) setShowFaceWarn(true);
    else { setDetectFaces(false); logEvent('search.face_recognition_toggled', { enabled: false }); }
  };
  const confirmFaceOn = () => {
    setDetectFaces(true); setShowFaceWarn(false);
    logEvent('search.face_recognition_toggled', { enabled: true });
  };
  const cancelFaceOn = () => { setDetectFaces(false); setShowFaceWarn(false); };

  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true);
    logEvent('search.drive_picker_opened');
    try {
      const accessToken = session.provider_token;
      if (!accessToken) {
        toast('Google Drive requires re-signing in with Google.', 'error');
        logEvent('search.drive_picker_error', { reason: 'no_provider_token' });
        setDriveLoading(false); return;
      }
      await openDrivePicker(accessToken, (file) => {
        setQueryFile(file); setQueryPreview(URL.createObjectURL(file));
        setHasSearched(false); setResults([]); setFaceGroups([]); setSearchMode('object'); setActiveFace(null); setFaceDetectWarning(false);
        logEvent('search.drive_image_picked', { filename: file.name });
        setDriveLoading(false);
      });
    } catch (err) {
      toast('Could not open Google Drive. Please try again.', 'error');
      logEvent('search.drive_picker_error', { error: err.message });
      setDriveLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!queryFile) return toast('Please select an image to search.', 'error');
    const t0 = Date.now();
    setIsSearching(true); setHasSearched(false);

    logEvent('search.initiated', {
      filename:     queryFile.name,
      size_kb:      Math.round(queryFile.size / 1024),
      detect_faces: detectFaces,
      min_score:    minScore,
    });

    const fd = new FormData();
    fd.append('file',                queryFile);
    fd.append('detect_faces',        detectFaces);
    fd.append('user_pinecone_key',   pineconeKey       || '');
    fd.append('user_cloudinary_url', cloudinarySecret  || '');
    fd.append('user_id',             session?.user?.id || '');

    try {
      const res = await fetch(`${API_BASE_URL}/api/search`, { method: 'POST', body: fd });
      if (!res.ok) {
        let errMsg = 'Search failed. Please try again.';
        try { const e = await res.json(); errMsg = e.detail || errMsg; }
        catch {
          if (res.status === 404) errMsg = 'Pinecone index not found. Go to Settings → Verify & Save to recreate indexes.';
          else if (res.status === 401) errMsg = 'Invalid Pinecone API Key. Check Settings.';
        }
        throw new Error(errMsg);
      }
      const data = await res.json();
      // V3: handle both face_groups (face mode) and results (object mode)
      const faceGroups = data.face_groups || [];
      const all        = data.results     || [];
      setFaceGroups(faceGroups);
      setResults(all);
      setSearchMode(data.mode || 'object');
      setHasSearched(true);
      // Warn if user enabled face detection but backend fell back to object mode
      // This means InsightFace detected 0 faces (quality gate, angle, blur etc.)
      setFaceDetectWarning(!!(detectFaces && data.mode === 'object'));
      beep.success();
      logEvent('search.complete', {
        filename:               queryFile.name,
        detect_faces:           detectFaces,
        search_mode:            data.mode || 'object',
        face_groups:            faceGroups.length,
        results_total:          data.mode === 'face'
                                  ? faceGroups.reduce((s,g) => s + g.matches.length, 0)
                                  : all.length,
        top_score:              data.mode === 'face'
                                  ? (faceGroups[0]?.matches[0]?.score || 0)
                                  : (all[0]?.score || 0),
        duration_ms:            Date.now() - t0,
      });
    } catch (err) {
      beep.error();
      toast(`Search failed: ${err.message}`, 'error');
      logEvent('search.error', {
        filename: queryFile.name, detect_faces: detectFaces,
        error: err.message, duration_ms: Date.now() - t0,
      });
    }
    setIsSearching(false);
  };

  const handleDownload = async (url, idx) => {
    logEvent('search.result_downloaded', { rank: idx + 1 });
    try {
      const res  = await fetch(url);
      const blob = await res.blob();
      const a    = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `match-${idx + 1}.jpg`; a.click();
      URL.revokeObjectURL(a.href);
    } catch { window.open(url, '_blank'); }
  };

  const handleResultView = (url, rank) => {
    logEvent('search.result_viewed', { rank });
    setSelectedImageUrl(url);
  };

  const displayed = results.filter(r => Math.round(r.score * 100) >= minScore);

  return (
    <div className="search-page-wrap page-fade">
      {showFaceWarn && (
        <div className="face-warn-overlay" onClick={cancelFaceOn}>
          <div className="face-warn-modal" onClick={e => e.stopPropagation()}>
            <div className="face-warn-icon">⚠️</div>
            <h3 className="face-warn-title">Enable Facial Recognition?</h3>
            <p className="face-warn-body">This runs a <strong>second AI pipeline</strong> (RetinaFace + GhostFaceNet). On a <strong>low-power machine</strong> this can be <strong>3–10× slower</strong>.</p>
            <p className="face-warn-body" style={{marginTop:'10px'}}>✅ Keep it OFF unless searching for faces.</p>
            <div className="face-warn-actions">
              <button className="face-warn-cancel" onClick={cancelFaceOn}>Keep it Off</button>
              <button className="face-warn-confirm" onClick={confirmFaceOn}>Enable Anyway</button>
            </div>
          </div>
        </div>
      )}

      <div className="search-bg-grid" aria-hidden="true" />
      <div className="search-bg-orbs" aria-hidden="true">
        <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
      </div>

      <div className="page-split" style={{position:'relative', zIndex:1}}>
        <aside className="page-sidebar">
          <div className="glass-card search-control-card">
            <span className="section-eyebrow">// smart search</span>
            <h2 className="section-h2">Query <span>Image</span></h2>
            <p className="section-sub" style={{marginBottom:'24px'}}>
              Upload a reference image to search the vector database.
            </p>

            <div
              className={"drop-area search-drop" + (isDrag ? ' drag-active' : '')}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(true); }}
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDrag(false); }}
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

            {session && (
              <button className="drive-pick-btn" onClick={handleDrivePick} disabled={driveLoading} type="button">
                {driveLoading ? (
                  <><span className="search-spinner" /> Connecting…</>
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
                    Pick from Google Drive
                  </>
                )}
              </button>
            )}

            <div className="slider-wrap">
              <div className="slider-row">
                <span>Similarity Threshold</span>
                <span className="slider-value">{minScore}%</span>
              </div>
              <input type="range" min="0" max="100" value={minScore}
                onChange={e => setMinScore(e.target.value)}
                onMouseUp={e => logEvent('search.threshold_changed', { threshold: Number(e.target.value) })}
                onTouchEnd={e => logEvent('search.threshold_changed', { threshold: Number(e.target.value) })}
                className="styled-range"
              />
            </div>

            <div className="toggle-row" style={{opacity:isSearching?0.5:1, pointerEvents:isSearching?'none':'auto'}}>
              <input type="checkbox" id="searchFaceToggle" checked={detectFaces}
                onChange={handleFaceToggle} disabled={isSearching} />
              <label htmlFor="searchFaceToggle">
                Enable Facial Recognition <span className="toggle-hint">(slower)</span>
              </label>
            </div>

            <button className="btn-primary" onClick={handleSearch} disabled={isSearching || !queryFile}>
              {isSearching ? <><span className="search-spinner" />Searching…</> : '🔍  Execute Search'}
            </button>
          </div>
        </aside>

        <main className="page-main">
          {/* ── V3 FACE MODE — grouped by detected face ───────── */}
          {/* ── Face detection fallback warning ─────────────── */}
          {faceDetectWarning && hasSearched && (
            <div className="face-fallback-notice">
              <span className="face-fallback-icon">⚠️</span>
              <span>No face detected in query image — showing visual similarity results instead.</span>
            </div>
          )}

          {hasSearched && searchMode === 'face' && faceGroups.length > 0 ? (
            <div className="results-section">
              <div className="results-head">
                <h2 className="results-title">
                  👥 {faceGroups.length} Face{faceGroups.length > 1 ? 's' : ''} Detected
                </h2>
                <span className="count-badge">
                  {faceGroups.reduce((s,g) => s + g.matches.length, 0)} Total Matches
                </span>
              </div>

              {/* Face selector circles */}
              <div className="face-selector-row">
                {faceGroups.map((group, gi) => (
                  <button
                    key={gi}
                    className={`face-selector-btn ${activeFace === gi ? 'active' : ''}`}
                    onClick={() => setActiveFace(activeFace === gi ? null : gi)}
                    title={`Face ${gi + 1} — ${group.matches.length} matches`}
                  >
                    {group.query_face_crop ? (
                      <img
                        src={`data:image/jpeg;base64,${group.query_face_crop}`}
                        alt={`Face ${gi + 1}`}
                        className="face-selector-img"
                      />
                    ) : (
                      <span className="face-selector-placeholder">👤</span>
                    )}
                    <span className="face-selector-count">{group.matches.length}</span>
                  </button>
                ))}
                {activeFace !== null && (
                  <button className="face-selector-clear" onClick={() => setActiveFace(null)}>
                    Show All
                  </button>
                )}
              </div>

              {/* Results for selected or all faces */}
              {(activeFace !== null ? [faceGroups[activeFace]] : faceGroups).map((group, gi) => (
                <div key={gi} className="face-group-section">
                  <div className="face-group-header">
                    {group.query_face_crop && (
                      <img
                        src={`data:image/jpeg;base64,${group.query_face_crop}`}
                        className="face-group-thumb"
                        alt="face"
                      />
                    )}
                    <span className="face-group-label">
                      Face {activeFace !== null ? activeFace + 1 : gi + 1}
                    </span>
                    <span className="count-badge">{group.matches.length} matches</span>
                  </div>
                  <div className="results-grid">
                    {group.matches
                      .filter(r => Math.round(r.score * 100) >= minScore)
                      .map((r, i) => (
                        <div key={i} className="result-card">
                          <img src={r.url} alt="Match" className="result-img"
                            onClick={() => handleResultView(r.url, i + 1)} />
                          <div className="result-overlay">
                            <span className="result-caption caption-face">👤 Identity Match</span>
                            <span className="result-score">{Math.round(r.score * 100)}%</span>
                          </div>
                          <button className="result-download-btn"
                            onClick={(e) => { e.stopPropagation(); handleDownload(r.url, i); }}
                            title="Download">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                            </svg>
                          </button>
                          <button className="result-zoom-btn"
                            onClick={() => handleResultView(r.url, i + 1)} title="View full size">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M15 3h6m0 0v6m0-6l-7 7M9 21H3m0 0v-6m0 6l7-7"/>
                            </svg>
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>

          /* ── OBJECT MODE — original flat results ─────────────── */
          ) : hasSearched && searchMode !== 'face' && displayed.length > 0 ? (
            <div className="results-section">
              <div className="results-head">
                <h2 className="results-title">Matches Found</h2>
                <span className="count-badge">{displayed.length} Results</span>
              </div>
              <div className="results-grid">
                {displayed.map((r, i) => (
                  <div key={i} className="result-card">
                    <img src={r.url} alt="Match" className="result-img"
                      onClick={() => handleResultView(r.url, i + 1)} />
                    <div className="result-overlay">
                      <span className={"result-caption " + (r.caption?.includes('Identity') ? 'caption-face' : 'caption-object')}>
                        {r.caption || 'Visual Match'}
                      </span>
                      <span className="result-score">{Math.round(r.score * 100)}%</span>
                    </div>
                    <button className="result-download-btn"
                      onClick={(e) => { e.stopPropagation(); handleDownload(r.url, i); }} title="Download">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                      </svg>
                    </button>
                    <button className="result-zoom-btn"
                      onClick={() => handleResultView(r.url, i + 1)} title="View full size">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M15 3h6m0 0v6m0-6l-7 7M9 21H3m0 0v-6m0 6l7-7"/>
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>

          /* ── NO RESULTS ──────────────────────────────────────── */
          ) : hasSearched ? (
            <div className="empty-state" style={{borderColor:'rgba(255,85,51,0.25)'}}>
              <div className="empty-icon">🏜️</div>
              <h2 className="empty-title">No Matches Found</h2>
              <p className="empty-desc">No images above <strong>{minScore}%</strong> threshold. Try lowering the slider.</p>
            </div>

          /* ── AWAITING QUERY ───────────────────────────────────── */
          ) : (
            <div className="empty-state search-empty-state">
              <div className="search-empty-visual">
                <div className="search-pulse-ring" /><div className="search-pulse-ring delay-1" /><div className="search-pulse-ring delay-2" />
                <div className="empty-icon" style={{position:'relative', zIndex:1}}>✨</div>
              </div>
              <h2 className="empty-title">Awaiting Query</h2>
              <p className="empty-desc">Upload a query image and run a search to see AI-matched results.</p>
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