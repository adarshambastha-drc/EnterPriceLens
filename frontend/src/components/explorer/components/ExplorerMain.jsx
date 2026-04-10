// src/features/explorer/components/ExplorerMain.jsx
import React from 'react';

export default function ExplorerMain({ state, actions }) {
  if (!state.selectedFolder) {
    return (
      <div className="explorer-no-folder">
        <div className="explorer-no-folder-icon">👈</div>
        <h2>Select a folder to view images</h2>
        <p>Choose a collection from the sidebar.</p>
      </div>
    );
  }

  if (state.loadingImages) {
    return (
      <div className="explorer-loading main-loading">
        <div className="explorer-spinner large" />
        <span>Loading images…</span>
      </div>
    );
  }

  if (state.images.length === 0) {
    return (
      <div className="explorer-no-folder">
        <div className="explorer-no-folder-icon">🏜️</div>
        <h2>No images in "{state.selectedFolder.folder_name}"</h2>
        <p>Upload images to this folder to see them here.</p>
      </div>
    );
  }

  return (
    <>
      <div className="explorer-main-header">
        <h2 className="explorer-folder-title">📁 {state.selectedFolder.folder_name}</h2>
        <span className="explorer-count-badge">{state.images.length}{state.hasMore ? '+' : ''} images</span>
      </div>
      <div className="explorer-image-grid">
        {state.images.map((img, i) => (
          <div key={i} className="explorer-img-card">
            <img src={img.thumb_url || img.url} alt={img.public_id} className="explorer-img" loading="lazy" decoding="async" />
            <div className="explorer-img-overlay">
              <button className="explorer-img-delete" onClick={() => actions.setDeleteImgTarget(img)} title="Delete image">🗑️</button>
            </div>
          </div>
        ))}
        {state.hasMore && (
          <div style={{gridColumn:'1/-1', display:'flex', justifyContent:'center', padding:'16px 0'}}>
            <button className="explorer-load-more-btn" onClick={() => actions.loadImages(state.selectedFolder.folder_name, state.nextCursor, true)} disabled={state.loadingMore}>
              {state.loadingMore ? <span style={{display:'flex',alignItems:'center',gap:'8px'}}><span className="explorer-spinner" style={{width:'14px',height:'14px',borderWidth:'2px'}}/>Loading…</span> : 'Load more images ↓'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}