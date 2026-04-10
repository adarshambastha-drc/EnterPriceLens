// src/features/search/components/ObjectResults.jsx
import React from 'react';

export default function ObjectResults({ displayed, handleResultView, handleDownload }) {
  if (displayed.length === 0) return null;

  return (
    <div className="results-section">
      <div className="results-head">
        <h2 className="results-title">Matches Found</h2>
        <span className="count-badge">{displayed.length} Results</span>
      </div>
      <div className="results-grid">
        {displayed.map((r, i) => (
          <div key={i} className="result-card">
            <img src={r.url} alt="Match" className="result-img" onClick={() => handleResultView(r.url, i + 1)} />
            <div className="result-overlay">
              <span className="result-caption">{r.caption || 'Visual Match'}</span>
              <span className="result-score">{Math.round(r.score * 100)}%</span>
            </div>
            <button className="result-download-btn" onClick={(e) => { e.stopPropagation(); handleDownload(r.url, i); }}>⬇</button>
            <button className="result-zoom-btn" onClick={() => handleResultView(r.url, i + 1)}>🔍</button>
          </div>
        ))}
      </div>
    </div>
  );
}