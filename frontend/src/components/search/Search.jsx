// src/features/search/Search.jsx
import React, { useEffect, useState } from 'react';
import { useLogger, logPageVisit } from '../../hooks/useLogger';
import { useSearch } from './hooks/useSearch';
import SearchControls from './components/SearchControls';
import FaceWarningModal from './components/FaceWarningModal';
import FaceResults from './components/FaceResults';
import ObjectResults from './components/ObjectResults';
import SearchEmptyState from './components/SearchEmptyState';

// 👇 Importing your single, original CSS file
import '../Search.css';

export default function Search({ API_BASE_URL, pineconeKey, cloudinarySecret, setSelectedImageUrl, session, isPersonalMode, showToast, snd }) {
  const [showFaceWarn, setShowFaceWarn] = useState(false);
  const toast = showToast || ((msg, t) => t === 'error' ? alert(msg) : null);
  const beep  = snd || { success: () => {}, error: () => {} };
  
  const { logEvent } = useLogger(session, isPersonalMode, 'search');
  
  const { state, actions } = useSearch({ 
    API_BASE_URL, pineconeKey, cloudinarySecret, session, toast, beep, logEvent 
  });

  useEffect(() => {
    logPageVisit('search', session?.user?.id, isPersonalMode, {}, session);
  }, []);

  const handleDownload = async (url, idx) => {
    logEvent('search.result_downloaded', { rank: idx + 1 });
    try {
      const res = await fetch(url); const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `match-${idx + 1}.jpg`; a.click();
    } catch { window.open(url, '_blank'); }
  };

  const displayed = state.results.filter(r => Math.round(r.score * 100) >= state.minScore);

  return (
    <div className="search-page-wrap page-fade">
      {showFaceWarn && (
        <FaceWarningModal 
          cancelFaceOn={() => { actions.setDetectFaces(false); setShowFaceWarn(false); }} 
          confirmFaceOn={() => { actions.setDetectFaces(true); setShowFaceWarn(false); }} 
        />
      )}
      
      <div className="search-bg-grid" aria-hidden="true" />
      
      {/* 👇 Restored your background orbs! */}
      <div className="search-bg-orbs" aria-hidden="true">
        <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
      </div>

      <div className="page-split" style={{position:'relative', zIndex:1}}>
        
        <SearchControls state={state} actions={actions} session={session} logEvent={logEvent} setShowFaceWarn={setShowFaceWarn} />
        
        <main className="page-main">
          {state.faceDetectWarning && state.hasSearched && (
             <div className="face-fallback-notice">
               <span className="face-fallback-icon">⚠️</span>
               <span>No face detected in query image — showing visual similarity results instead.</span>
             </div>
          )}

          {state.hasSearched && state.searchMode === 'face' && state.faceGroups.length > 0 ? (
            <FaceResults faceGroups={state.faceGroups} minScore={state.minScore} handleResultView={setSelectedImageUrl} handleDownload={handleDownload} />
          ) : state.hasSearched && state.searchMode !== 'face' && displayed.length > 0 ? (
            <ObjectResults displayed={displayed} handleResultView={setSelectedImageUrl} handleDownload={handleDownload} />
          ) : (
            <SearchEmptyState hasSearched={state.hasSearched} minScore={state.minScore} />
          )}
        </main>
      </div>
    </div>
  );
}