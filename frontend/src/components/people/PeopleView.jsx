import React from 'react';
import { usePeople } from './hooks/usePeople';
import GalleryViewer from './components/GalleryViewer';
import './PeopleView.css';

export default function PeopleView({ session, API_BASE_URL, pineconeKey, cloudinarySecret, setSelectedImageUrl, showToast }) {
  const {
    people,
    loading,
    error,
    clustering,
    clusterResult,
    triggerRecluster,
    selectedPerson,
    personImages,
    loadingImages,
    renaming,
    renameValue,
    selectPerson,
    renamePerson,
    goBack,
    setRenameValue,
  } = usePeople({ API_BASE_URL, pineconeKey, cloudinarySecret, session, showToast });

  const [editingId, setEditingId] = React.useState(null);
  const [galleryPage, setGalleryPage] = React.useState(1);
  const [viewingImageIndex, setViewingImageIndex] = React.useState(null);
  const [selectedIndices, setSelectedIndices] = React.useState(() => new Set());
  const [anchorIndex, setAnchorIndex] = React.useState(null);
  const [previewIndex, setPreviewIndex] = React.useState(null);

  const IMAGES_PER_PAGE = 12;

  const classifiedImages = personImages.filter(img => img && img.url);
  const paginatedImages = classifiedImages.slice(0, galleryPage * IMAGES_PER_PAGE);
  const hasMore = paginatedImages.length < classifiedImages.length;

  // Reset selection state when the active person changes — stale indices from
  // a previous cluster would point at the wrong photos.
  React.useEffect(() => {
    setSelectedIndices(new Set());
    setAnchorIndex(null);
    setPreviewIndex(null);
  }, [selectedPerson?.cluster_id]);

  // Esc clears the current selection — but stay out of the way when the
  // lightbox is open (its own listener closes it) or when the user is in
  // the middle of typing (rename input / any focused field).
  React.useEffect(() => {
    if (!selectedPerson) return;
    const handleKey = (e) => {
      if (e.key !== 'Escape') return;
      if (viewingImageIndex !== null) return;
      if (editingId !== null) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (selectedIndices.size > 0) {
        setSelectedIndices(new Set());
        setAnchorIndex(null);
        setPreviewIndex(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedPerson, viewingImageIndex, editingId, selectedIndices]);

  const getOptimizedImageUrl = (url, width = 200, quality = 20) => {
    if (!url || url.startsWith('data:')) return url;
    if (!url.includes('cloudinary.com')) return url;
    // Cloudinary needs transformations INSIDE the path after /upload/
    // e.g. /upload/w_200,q_20,f_auto/ NOT ?w=200&q=20
    return url.replace('/upload/', `/upload/w_${width},q_${quality},f_auto,c_fill/`);
  };

  if (!session || !pineconeKey || !cloudinarySecret) {
    return (
      <div className="people-page page-fade">
        <div className="people-content">
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--ink-dim)' }}>
            <p>Set your Pinecone & Cloudinary keys in Settings to use People View.</p>
          </div>
        </div>
      </div>
    );
  }

  // The browser ignores the `download` attribute on cross-origin <a> hrefs,
  // so a naive link click just opens the image in a new tab. Fetch the bytes
  // ourselves and trigger the download from a blob URL — this saves to disk
  // regardless of origin. If the fetch fails (e.g. CORS), fall back to
  // Cloudinary's `fl_attachment` flag which forces a Content-Disposition
  // attachment header server-side.
  const triggerBlobDownload = (blobUrl, filename) => {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const cloudinaryAttachmentUrl = (url) => {
    if (!url || !url.includes('/upload/')) return url;
    return url.replace('/upload/', '/upload/fl_attachment/');
  };

  const downloadImage = async (imageUrl, filename) => {
    if (!imageUrl) return;
    const name = filename || `photo-${Date.now()}.jpg`;
    try {
      const res = await fetch(imageUrl, { mode: 'cors', credentials: 'omit' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      triggerBlobDownload(blobUrl, name);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      showToast('✓ Image downloaded', 'success');
    } catch {
      const link = document.createElement('a');
      link.href = cloudinaryAttachmentUrl(imageUrl);
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('✓ Image download started', 'success');
    }
  };

  // Sequentially fetch each image and trigger one save per file. Using
  // fetch+blob (rather than naked anchor clicks) lets every photo actually
  // land on disk; the small await between iterations keeps the UI thread
  // responsive on large selections.
  const downloadSelected = async () => {
    const indices = Array.from(selectedIndices).sort((a, b) => a - b);
    if (indices.length === 0) return;
    showToast(`Downloading ${indices.length} photo${indices.length === 1 ? '' : 's'}…`, 'info');
    let successCount = 0;
    for (let i = 0; i < indices.length; i++) {
      const img = classifiedImages[indices[i]];
      if (!img?.url) continue;
      const filename = `photo-${Date.now()}-${i + 1}.jpg`;
      try {
        const res = await fetch(img.url, { mode: 'cors', credentials: 'omit' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerBlobDownload(blobUrl, filename);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        successCount++;
      } catch {
        const link = document.createElement('a');
        link.href = cloudinaryAttachmentUrl(img.url);
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        successCount++;
      }
      await new Promise(r => setTimeout(r, 80));
    }
    showToast(`✓ Saved ${successCount} photo${successCount === 1 ? '' : 's'}`, 'success');
  };

  const handleThumbClick = (e, i) => {
    if (e.shiftKey && anchorIndex !== null) {
      // Range select: add every index between anchor and i (inclusive).
      e.preventDefault();
      const lo = Math.min(anchorIndex, i);
      const hi = Math.max(anchorIndex, i);
      setSelectedIndices(prev => {
        const next = new Set(prev);
        for (let k = lo; k <= hi; k++) next.add(k);
        return next;
      });
      setPreviewIndex(i);
    } else if (e.ctrlKey || e.metaKey) {
      // Toggle this photo in the selection without opening the lightbox.
      e.preventDefault();
      setSelectedIndices(prev => {
        const next = new Set(prev);
        if (next.has(i)) next.delete(i); else next.add(i);
        return next;
      });
      setAnchorIndex(i);
      setPreviewIndex(i);
    } else {
      // Plain click opens the lightbox. Selection is unchanged so the user
      // can keep building one across multiple inspections.
      setViewingImageIndex(i);
    }
  };

  const selectAllVisible = () => {
    setSelectedIndices(prev => {
      const next = new Set(prev);
      for (let k = 0; k < paginatedImages.length; k++) next.add(k);
      return next;
    });
    if (paginatedImages.length > 0) {
      setAnchorIndex(0);
      setPreviewIndex(0);
    }
  };

  const clearSelection = () => {
    setSelectedIndices(new Set());
    setAnchorIndex(null);
    setPreviewIndex(null);
  };

  const selectionCount = selectedIndices.size;

  // Gallery View: Show photos of one person
  if (selectedPerson) {
    return (
      <div className="people-page page-fade">
        <div className="people-gallery-container">
          <div className="people-gallery-left">
            <div className="people-gallery">
            <div className="people-gallery-header">
              <button className="people-gallery-back" onClick={goBack} title="Back to people">← Back</button>

              <div className="people-gallery-name-wrap">
                {editingId === selectedPerson.cluster_id ? (
                  <input
                    type="text"
                    className="people-rename-input"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => {
                      if (renameValue.trim() && renameValue !== (selectedPerson.name || '')) {
                        renamePerson(selectedPerson.cluster_id, renameValue.trim());
                      }
                      setEditingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (renameValue.trim() && renameValue !== (selectedPerson.name || '')) {
                          renamePerson(selectedPerson.cluster_id, renameValue.trim());
                        }
                        setEditingId(null);
                      } else if (e.key === 'Escape') {
                        setEditingId(null);
                      }
                    }}
                    autoFocus
                    placeholder="Enter name"
                  />
                ) : (
                  <>
                    <span className="people-gallery-name">{selectedPerson.name || '👤 Unclustered'}</span>
                    <button
                      className="people-gallery-edit-btn"
                      onClick={() => setEditingId(selectedPerson.cluster_id)}
                      title="Edit name"
                    >
                      ✏️
                    </button>
                  </>
                )}
              </div>

              <span className="people-gallery-count">{classifiedImages.length} photos</span>
            </div>

            {error && <div className="people-status-msg error">{error}</div>}

            {loadingImages ? (
              <div className="people-gallery-loading">
                <div className="people-gallery-loading-spinner" />
                <p>Loading photos…</p>
              </div>
            ) : classifiedImages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--ink-dim)' }}>
                <p>No classified photos found for this person.</p>
              </div>
            ) : (
              <>
                <div className="people-gallery-toolbar">
                  <span className="people-gallery-selection-info">
                    {selectionCount > 0
                      ? `${selectionCount} selected`
                      : 'Click to view • Ctrl/⌘-click to select • Shift-click for range'}
                  </span>
                  <div className="people-gallery-toolbar-actions">
                    <button
                      type="button"
                      className="people-gallery-toolbar-btn"
                      onClick={selectAllVisible}
                      disabled={paginatedImages.length === 0}
                    >
                      Select Visible
                    </button>
                    <button
                      type="button"
                      className="people-gallery-toolbar-btn"
                      onClick={clearSelection}
                      disabled={selectionCount === 0}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="people-gallery-grid-small">
                  {paginatedImages.map((img, i) => {
                    const isSelected = selectedIndices.has(i);
                    return (
                      <div
                        key={i}
                        className={`people-gallery-thumbnail ${isSelected ? 'selected' : ''}`}
                        onClick={(e) => handleThumbClick(e, i)}
                        title="Click to view • Ctrl/⌘-click to select"
                      >
                        <img
                          src={img.thumb_url || getOptimizedImageUrl(img.url, 150, 15)}
                          alt={`Photo ${i + 1}`}
                          className="people-gallery-thumb-img"
                          loading="lazy"
                          decoding="async"
                        />
                        {isSelected && (
                          <span className="people-gallery-thumb-check on" aria-hidden>✓</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {hasMore && (
                  <button
                    onClick={() => setGalleryPage(p => p + 1)}
                    className="people-load-more-btn"
                  >
                    Load More ({paginatedImages.length} / {classifiedImages.length})
                  </button>
                )}
              </>
            )}
            </div>
          </div>

          <div className="people-gallery-right">
              <div className="people-download-panel">
                <h3 className="download-panel-title">📥 Downloads</h3>

                {selectionCount === 0 ? (
                  <div className="download-panel-empty">
                    <p>Click photos in the gallery to select them, then download.</p>
                  </div>
                ) : (
                  <div className="download-panel-content">
                    {previewIndex !== null && classifiedImages[previewIndex] && (
                      <img
                        src={classifiedImages[previewIndex].thumb_url || getOptimizedImageUrl(classifiedImages[previewIndex].url, 250, 30)}
                        alt="Selected preview"
                        className="download-panel-preview"
                      />
                    )}
                    <div className="download-panel-info">
                      <p className="download-panel-label">
                        {selectionCount === 1
                          ? `Photo #${(previewIndex ?? Array.from(selectedIndices)[0]) + 1}`
                          : `${selectionCount} photos selected`}
                      </p>
                      {selectionCount === 1 ? (
                        <button
                          onClick={() => {
                            const idx = previewIndex ?? Array.from(selectedIndices)[0];
                            downloadImage(classifiedImages[idx].url);
                          }}
                          className="download-panel-btn"
                        >
                          ⬇️ Download Photo
                        </button>
                      ) : (
                        <button
                          onClick={downloadSelected}
                          className="download-panel-btn"
                        >
                          ⬇️ Download {selectionCount} Selected
                        </button>
                      )}
                      <button
                        onClick={clearSelection}
                        className="download-panel-btn secondary"
                      >
                        Clear Selection
                      </button>
                    </div>
                  </div>
                )}

                <div className="download-panel-stats">
                  <div className="stat">
                    <span className="stat-label">Total Photos:</span>
                    <span className="stat-value">{classifiedImages.length}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Loaded:</span>
                    <span className="stat-value">{paginatedImages.length}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Selected:</span>
                    <span className="stat-value">{selectionCount}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {viewingImageIndex !== null && (
            <GalleryViewer
              images={classifiedImages}
              initialIndex={viewingImageIndex}
              personName={selectedPerson.name || '👤 Unclustered'}
              onClose={() => setViewingImageIndex(null)}
            />
          )}
        </div>
    );
  }

  // Grid View: Show all clusters
  return (
    <div className="people-page page-fade">
      <div className="people-content">
        <div className="people-header">
          <div className="people-title">
            👥 People
            {people.length > 0 && <span className="people-badge">{people.length} clusters</span>}
          </div>
          <div className="people-actions">
            <button
              className="people-recluster-btn"
              onClick={triggerRecluster}
              disabled={clustering}
              title="Run HDBSCAN clustering to group photos by person identity"
            >
              {clustering ? (
                <>
                  <span className="people-spinner" />
                  Clustering…
                </>
              ) : (
                <>🔄 Re-cluster</>
              )}
            </button>
          </div>
        </div>

        {error && <div className="people-status-msg error">{error}</div>}

        {clusterResult && (
          <div className="people-status-msg ok">
            ✓ Clustering complete: Found <strong>{clusterResult.clusters_found}</strong> people across {clusterResult.total_vectors} vectors ({clusterResult.noise_vectors} unassigned)
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--ink-dim)' }}>
            <div style={{ display: 'inline-block', width: '30px', height: '30px', border: '3px solid rgba(0,0,0,0.1)', borderTopColor: 'var(--lime)', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
            <p style={{ marginTop: '16px' }}>Loading people…</p>
          </div>
        ) : people.length === 0 ? (
          <div className="people-empty">
            <span className="people-empty-icon">👥</span>
            <h3 className="people-empty-title">No People Yet</h3>
            <p className="people-empty-desc">
              Run clustering on your face vectors to automatically group photos by person identity. This enables near-100% recall in face search.
            </p>
            <button
              className="people-empty-action"
              onClick={triggerRecluster}
              disabled={clustering}
            >
              {clustering ? 'Clustering…' : '🔄 Start Clustering'}
            </button>
          </div>
        ) : (
          <div className="people-grid">
            {people.map((person) => (
              <div key={person.cluster_id} className="person-card" onClick={() => selectPerson(person)}>
                <div className="person-card-image">
                  {person.representative_face_crop ? (
                    <img
                      src={`data:image/jpeg;base64,${person.representative_face_crop}`}
                      alt={person.name || 'Unknown person'}
                    />
                  ) : (
                    <div className="person-card-placeholder">👤</div>
                  )}
                </div>
                <div className="person-card-info">
                  <div className={`person-card-name ${!person.name ? 'unnamed' : ''}`}>
                    {person.name || 'Unclustered'}
                  </div>
                  <span className="person-card-count">{person.face_count} photos</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
