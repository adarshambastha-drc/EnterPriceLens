// src/features/explorer/components/ExplorerMain.jsx
import React from 'react';

export default function ExplorerMain({ state, actions, setSelectedImageUrl }) {
  const { selectedFolder, images, loadingImages, loadingMore, hasMore, nextCursor,
          selectionMode, selectedUrls, isBulkDeleting, bulkDeleteConfirm } = state;
  const { loadImages, setDeleteImgTarget, toggleSelectionMode, toggleImageSelect,
          selectAll, clearSelection, bulkDelete, bulkDownload, setBulkDeleteConfirm } = actions;

  if (!selectedFolder) {
    return (
      <div className="explorer-no-folder">
        <div className="explorer-no-folder-icon">👈</div>
        <h2>Select a folder to view images</h2>
        <p>Choose a collection from the sidebar.</p>
      </div>
    );
  }

  if (loadingImages) {
    return (
      <div className="explorer-loading main-loading">
        <div className="explorer-spinner large" />
        <span>Loading images…</span>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="explorer-no-folder">
        <div className="explorer-no-folder-icon">🏜️</div>
        <h2>No images in "{selectedFolder.folder_name}"</h2>
        <p>Upload images to this folder to see them here.</p>
      </div>
    );
  }

  const selectedCount = selectedUrls.size;

  const handleCardClick = (img) => {
    if (selectionMode) {
      toggleImageSelect(img);
    } else {
      setSelectedImageUrl?.(img.url);
    }
  };

  const handleDeleteClick = (e, img) => {
    e.stopPropagation();
    setDeleteImgTarget(img);
  };

  return (
    <>
      <div className="explorer-main-header">
        <h2 className="explorer-folder-title">📁 {selectedFolder.folder_name}</h2>
        <span className="explorer-count-badge">{images.length}{hasMore ? '+' : ''} images</span>
        <div className="explorer-header-actions">
          <button
            className={`explorer-select-btn ${selectionMode ? 'active' : ''}`}
            onClick={toggleSelectionMode}
            title={selectionMode ? 'Exit selection mode' : 'Select multiple images'}
          >
            {selectionMode ? '✕ Exit Select' : '☑ Select'}
          </button>
        </div>
      </div>

      {selectionMode && (
        <div className="explorer-selection-toolbar">
          <span className="sel-count">{selectedCount} selected</span>
          <button className="sel-btn" onClick={selectAll} disabled={isBulkDeleting}>
            Select All
          </button>
          <button className="sel-btn" onClick={clearSelection} disabled={isBulkDeleting || selectedCount === 0}>
            Clear
          </button>
          <button
            className="sel-btn download"
            onClick={bulkDownload}
            disabled={isBulkDeleting || selectedCount === 0}
            title="Download selected images"
          >
            ⬇ Download ({selectedCount})
          </button>
          {bulkDeleteConfirm ? (
            <button
              className="sel-btn delete confirm"
              onClick={bulkDelete}
              disabled={isBulkDeleting}
            >
              {isBulkDeleting ? '⏳ Deleting…' : `⚠️ Confirm Delete (${selectedCount})`}
            </button>
          ) : (
            <button
              className="sel-btn delete"
              onClick={() => setBulkDeleteConfirm(true)}
              disabled={isBulkDeleting || selectedCount === 0}
            >
              🗑 Delete ({selectedCount})
            </button>
          )}
        </div>
      )}

      <div className="explorer-image-grid">
        {images.map((img, i) => {
          const isSelected = selectedUrls.has(img.url);
          return (
            <div
              key={i}
              className={`explorer-img-card${isSelected ? ' selected' : ''}`}
              onClick={() => handleCardClick(img)}
              title={selectionMode ? (isSelected ? 'Deselect' : 'Select') : 'Click to preview'}
            >
              <img src={img.thumb_url || img.url} alt={img.public_id} className="explorer-img" loading="lazy" decoding="async" />
              {selectionMode ? (
                <div className="explorer-img-select-overlay">
                  <div className={`explorer-check ${isSelected ? 'checked' : ''}`}>
                    {isSelected && '✓'}
                  </div>
                </div>
              ) : (
                <div className="explorer-img-overlay">
                  <button className="explorer-img-zoom" onClick={e => { e.stopPropagation(); setSelectedImageUrl?.(img.url); }} title="Preview">🔍</button>
                  <button className="explorer-img-delete" onClick={e => handleDeleteClick(e, img)} title="Delete image">🗑️</button>
                </div>
              )}
            </div>
          );
        })}

        {hasMore && (
          <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
            <button
              className="explorer-load-more-btn"
              onClick={() => loadImages(selectedFolder.folder_name, nextCursor, true)}
              disabled={loadingMore}
            >
              {loadingMore
                ? <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><span className="explorer-spinner" style={{ width: '14px', height: '14px', borderWidth: '2px' }} />Loading…</span>
                : 'Load more images ↓'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
