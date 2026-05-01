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
  const [selectedImage, setSelectedImage] = React.useState(null);

  const IMAGES_PER_PAGE = 12;

  const classifiedImages = personImages.filter(img => img && img.url);
  const paginatedImages = classifiedImages.slice(0, galleryPage * IMAGES_PER_PAGE);
  const hasMore = paginatedImages.length < classifiedImages.length;

  const stripCloudinaryParams = (url) => {
    if (!url) return url;
    return url.split('?')[0].split('/c_')[0];
  };

  const getOptimizedImageUrl = (url) => {
    if (!url || url.startsWith('data:')) return url;

    const baseUrl = stripCloudinaryParams(url);
    const isCloudinary = baseUrl.includes('cloudinary');

    if (isCloudinary) {
      return `${baseUrl}?w=250&q=20&f=auto`;
    }
    return url;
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

  const downloadImage = async (imageUrl) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `photo-${Date.now()}.jpg`;
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('✓ Image downloaded', 'success');
    } catch (err) {
      showToast('Failed to download image', 'error');
    }
  };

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
                <div className="people-gallery-grid-small">
                  {paginatedImages.map((img, i) => (
                    <div
                      key={i}
                      className={`people-gallery-thumbnail ${selectedImage === i ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedImage(i);
                        setViewingImageIndex(i);
                      }}
                    >
                      <img
                        src={getOptimizedImageUrl(img.url)}
                        alt={`Photo ${i + 1}`}
                        className="people-gallery-thumb-img"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ))}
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

                {selectedImage !== null && classifiedImages[selectedImage] ? (
                  <div className="download-panel-content">
                    <img
                      src={getOptimizedImageUrl(classifiedImages[selectedImage].url)}
                      alt="Selected"
                      className="download-panel-preview"
                    />
                    <div className="download-panel-info">
                      <p className="download-panel-label">Photo #{selectedImage + 1}</p>
                      <button
                        onClick={() => downloadImage(classifiedImages[selectedImage].url)}
                        className="download-panel-btn"
                      >
                        ⬇️ Download Photo
                      </button>
                      <button
                        onClick={() => {
                          const links = paginatedImages.map(img => img.url);
                          links.forEach((url, idx) => {
                            setTimeout(() => downloadImage(url), idx * 200);
                          });
                          showToast(`✓ Downloading ${paginatedImages.length} photos`, 'success');
                        }}
                        className="download-panel-btn secondary"
                      >
                        📦 Download All
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="download-panel-empty">
                    <p>Select a photo to download</p>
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
