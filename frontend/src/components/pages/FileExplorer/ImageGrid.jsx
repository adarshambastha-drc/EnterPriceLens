// src/components/pages/FileExplorer/ImageGrid.jsx
import React from 'react';

export function ImageGrid({ images, hasMore, loadingMore, onLoadMore, onDeleteImage }) {
  return (
    <>
      <div className="explorer-image-grid">
        {images.map((img, i) => (
          <div key={i} className="explorer-img-card">
            <img src={img.thumb_url || img.url} alt={img.public_id} className="explorer-img" loading="lazy" decoding="async" />
            <div className="explorer-img-overlay"><button className="explorer-img-delete" onClick={() => onDeleteImage(img)} title="Delete image">🗑️</button></div>
          </div>
        ))}
        {hasMore && (
          <div style={{gridColumn:'1/-1', display:'flex', justifyContent:'center', padding:'16px 0'}}>
            <button className="explorer-load-more-btn" onClick={onLoadMore} disabled={loadingMore}>
              {loadingMore ? <span style={{display:'flex',alignItems:'center',gap:'8px'}}><span className="explorer-spinner" style={{width:'14px',height:'14px',borderWidth:'2px'}}/> Loading…</span> : 'Load more images ↓'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}