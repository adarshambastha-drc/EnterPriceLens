// src/components/pages/Search/Search.jsx
import React, { useState, useRef, useEffect } from 'react';
import { SearchControls } from './SearchControls';
import { FaceSelector } from './FaceSelector';
import { FaceGroupResults } from './FaceGroupResults';
import { ObjectResultsGrid } from './ObjectResultsGrid';
import { SearchEmptyState } from './SearchEmptyState';
import { SearchBackground } from './SearchBackground';
import { useLogger, logPageVisit } from '@/hooks/useLogger';
import { apiSearch } from '@/utils/api';
import './Search.css';

export default function Search({
  API_BASE_URL, pineconeKey, cloudinarySecret,
  setSelectedImageUrl, session, showToast, snd,
}) {
  const [queryFile, setQueryFile] = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [minScore, setMinScore] = useState(70);
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [faceGroups, setFaceGroups] = useState([]);
  const [searchMode, setSearchMode] = useState('object');
  const [faceDetectWarning, setFaceDetectWarning] = useState(false);
  const [activeFace, setActiveFace] = useState(null);
  const [detectFaces, setDetectFaces] = useState(false);
  const [showFaceWarn, setShowFaceWarn] = useState(false);
  const inputRef = useRef(null);
  const toast = showToast || ((msg, t) => t === 'error' ? alert(msg) : null);
  const beep = snd || { success: () => {}, error: () => {} };
  const { logEvent } = useLogger(session, false, 'search');

  useEffect(() => {
    logPageVisit('search', session?.user?.id, false, {}, session);
  }, []);

  const clearQuery = () => {
    setQueryFile(null);
    setQueryPreview(null);
    setHasSearched(false);
    setResults([]);
    setFaceGroups([]);
    setSearchMode('object');
    setActiveFace(null);
    setFaceDetectWarning(false);
    if (inputRef.current) inputRef.current.value = '';
    logEvent('search.image_cleared');
  };

  const handleFaceToggle = (e) => {
    if (e.target.checked) setShowFaceWarn(true);
    else { setDetectFaces(false); logEvent('search.face_recognition_toggled', { enabled: false }); }
  };
  const confirmFaceOn = () => { setDetectFaces(true); setShowFaceWarn(false); logEvent('search.face_recognition_toggled', { enabled: true }); };
  const cancelFaceOn = () => { setDetectFaces(false); setShowFaceWarn(false); };

  const handleSearch = async () => {
    if (!queryFile) return toast('Please select an image to search.', 'error');
    const t0 = Date.now();
    setIsSearching(true);
    setHasSearched(false);
    logEvent('search.initiated', { filename: queryFile.name, detect_faces: detectFaces, min_score: minScore });
    const fd = new FormData();
    fd.append('file', queryFile);
    fd.append('detect_faces', detectFaces);
    fd.append('user_pinecone_key', pineconeKey || '');
    fd.append('user_cloudinary_url', cloudinarySecret || '');
    fd.append('user_id', session?.user?.id || '');
    try {
      const data = await apiSearch(fd);
      const faceGroupsData = data.face_groups || [];
      const allResults = data.results || [];
      setFaceGroups(faceGroupsData);
      setResults(allResults);
      setSearchMode(data.mode || 'object');
      setHasSearched(true);
      setFaceDetectWarning(!!(detectFaces && data.mode === 'object'));
      beep.success();
      logEvent('search.complete', { duration_ms: Date.now() - t0, results: allResults.length, face_groups: faceGroupsData.length });
    } catch (err) {
      beep.error();
      toast(`Search failed: ${err.message}`, 'error');
      logEvent('search.error', { error: err.message, duration_ms: Date.now() - t0 });
    }
    setIsSearching(false);
  };

  const displayed = results.filter(r => Math.round(r.score * 100) >= minScore);

  return (
    <div className="search-page-wrap page-fade">
      <SearchBackground />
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
      <div className="page-split" style={{position:'relative', zIndex:1}}>
        <aside className="page-sidebar">
          <SearchControls
            queryPreview={queryPreview}
            isSearching={isSearching}
            minScore={minScore}
            setMinScore={setMinScore}
            detectFaces={detectFaces}
            handleFaceToggle={handleFaceToggle}
            onClearQuery={clearQuery}
            onSearch={handleSearch}
            onFileSelect={(file, preview) => {
              setQueryFile(file);
              setQueryPreview(preview);
              setHasSearched(false);
              setResults([]);
              setFaceGroups([]);
              setActiveFace(null);
              setFaceDetectWarning(false);
              logEvent('search.image_selected', { filename: file.name });
            }}
            session={session}
            inputRef={inputRef}
          />
        </aside>
        <main className="page-main">
          {hasSearched && searchMode === 'face' && faceGroups.length > 0 ? (
            <>
              <div className="results-head">
                <h2 className="results-title">👥 {faceGroups.length} Face{faceGroups.length > 1 ? 's' : ''} Detected</h2>
                <span className="count-badge">{faceGroups.reduce((s,g) => s + g.matches.length, 0)} Total Matches</span>
              </div>
              <FaceSelector faceGroups={faceGroups} activeFace={activeFace} setActiveFace={setActiveFace} />
              <FaceGroupResults faceGroups={faceGroups} activeFace={activeFace} minScore={minScore} setSelectedImageUrl={setSelectedImageUrl} onDownload={(url, idx) => { /* download logic */ }} />
            </>
          ) : hasSearched && searchMode !== 'face' && displayed.length > 0 ? (
            <ObjectResultsGrid results={displayed} setSelectedImageUrl={setSelectedImageUrl} />
          ) : hasSearched ? (
            <SearchEmptyState minScore={minScore} />
          ) : (
            <SearchEmptyState isInitial />
          )}
        </main>
      </div>
    </div>
  );
}