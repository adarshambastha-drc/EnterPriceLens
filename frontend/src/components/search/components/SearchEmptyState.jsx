// src/features/search/components/SearchEmptyState.jsx
import React from 'react';

export default function SearchEmptyState({ hasSearched, minScore }) {
  if (hasSearched) {
    return (
      <div className="empty-state" style={{borderColor:'rgba(255,85,51,0.25)'}}>
        <div className="empty-icon">🏜️</div>
        <h2 className="empty-title">No Matches Found</h2>
        <p className="empty-desc">No images above <strong>{minScore}%</strong> threshold. Try lowering the slider.</p>
      </div>
    );
  }

  return (
    <div className="empty-state search-empty-state">
      <div className="search-empty-visual">
        <div className="search-pulse-ring" />
        <div className="search-pulse-ring delay-1" />
        <div className="search-pulse-ring delay-2" />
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
  );
}