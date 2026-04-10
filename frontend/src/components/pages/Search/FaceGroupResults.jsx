// src/components/pages/Search/FaceGroupResults.jsx
import React from 'react';

export function FaceGroupResults({ faceGroups, activeFace, minScore, setSelectedImageUrl, onDownload }) {
  const groupsToShow = activeFace !== null ? [faceGroups[activeFace]] : faceGroups;
  const handleDownload = async (url, idx) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `match-${idx + 1}.jpg`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch { window.open(url, '_blank'); }
  };

  return (
    <>
      {groupsToShow.map((group, gi) => (
        <div key={gi} className="face-group-section">
          <div className="face-group-header">
            {group.query_face_crop && (
              <img src={`data:image/jpeg;base64,${group.query_face_crop}`} className="face-group-thumb" alt="face" />
            )}
            <span className="face-group-label">Face {activeFace !== null ? activeFace + 1 : gi + 1}</span>
            <span className="count-badge">{group.matches.length} matches</span>
          </div>
          <div className="results-grid">
            {group.matches.filter(r => Math.round(r.score * 100) >= minScore).map((r, i) => (
              <div key={i} className="result-card">
                <img src={r.url} alt="Match" className="result-img" onClick={() => setSelectedImageUrl(r.url)} />
                <div className="result-overlay">
                  <span className="result-caption caption-face">👤 Identity Match</span>
                  <span className="result-score">{Math.round(r.score * 100)}%</span>
                </div>
                <button className="result-download-btn" onClick={(e) => { e.stopPropagation(); handleDownload(r.url, i); }} title="Download">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                  </svg>
                </button>
                <button className="result-zoom-btn" onClick={() => setSelectedImageUrl(r.url)} title="View full size">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M15 3h6m0 0v6m0-6l-7 7M9 21H3m0 0v-6m0 6l7-7"/>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}