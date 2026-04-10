// src/features/search/components/FaceResults.jsx
import React, { useState } from 'react';

export default function FaceResults({ faceGroups, minScore, handleResultView, handleDownload }) {
  const [activeFace, setActiveFace] = useState(null);
  
  if (faceGroups.length === 0) return null;

  return (
    <div className="results-section">
      <div className="results-head">
        <h2 className="results-title">👥 {faceGroups.length} Faces Detected</h2>
      </div>

      <div className="face-selector-row">
        {faceGroups.map((group, gi) => (
          <button key={gi} className={`face-selector-btn ${activeFace === gi ? 'active' : ''}`}
            onClick={() => setActiveFace(activeFace === gi ? null : gi)}>
            {group.query_face_crop ? <img src={`data:image/jpeg;base64,${group.query_face_crop}`} className="face-selector-img" alt="face"/> : '👤'}
            <span className="face-selector-count">{group.matches.length}</span>
          </button>
        ))}
        {activeFace !== null && <button className="face-selector-clear" onClick={() => setActiveFace(null)}>Show All</button>}
      </div>

      {(activeFace !== null ? [faceGroups[activeFace]] : faceGroups).map((group, gi) => (
        <div key={gi} className="face-group-section">
          <div className="face-group-header">
            {group.query_face_crop && <img src={`data:image/jpeg;base64,${group.query_face_crop}`} className="face-group-thumb" alt="face"/>}
            <span className="face-group-label">Face {activeFace !== null ? activeFace + 1 : gi + 1}</span>
          </div>
          <div className="results-grid">
            {group.matches.filter(r => Math.round(r.score * 100) >= minScore).map((r, i) => (
              <div key={i} className="result-card">
                <img src={r.url} alt="Match" className="result-img" onClick={() => handleResultView(r.url, i + 1)} />
                <div className="result-overlay">
                  <span className="result-score">{Math.round(r.score * 100)}%</span>
                </div>
                <button className="result-download-btn" onClick={(e) => { e.stopPropagation(); handleDownload(r.url, i); }}>⬇</button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}