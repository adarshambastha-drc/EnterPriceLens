import React from 'react';
import { usePeople } from './hooks/usePeople';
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
  const [imageDimensions, setImageDimensions] = React.useState({});
  const [galleryPage, setGalleryPage] = React.useState(1);
  const IMAGES_PER_PAGE = 60;

  const getAspectRatio = (url) => {
    return imageDimensions[url] || 1;
  };

  const getAspectClass = (url) => {
    const ratio = getAspectRatio(url);
    if (ratio > 1.2) return 'wide';
    if (ratio < 0.8) return 'tall';
    return '';
  };

  const handleImageLoad = (url, event) => {
    const img = event.target;
    const ratio = img.naturalWidth / img.naturalHeight;
    setImageDimensions(prev => ({ ...prev, [url]: ratio }));
  };

  const paginatedImages = personImages.slice(0, galleryPage * IMAGES_PER_PAGE);
  const hasMore = paginatedImages.length < personImages.length;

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

  // Gallery View: Show photos of one person
  if (selectedPerson) {
    return (
      <div className="people-page page-fade">
        <div className="people-content">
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
                  />
                ) : (
                  <>
                    <span className="people-gallery-name">{selectedPerson.name || '👤 Unknown'}</span>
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

              <span className="people-gallery-count">{personImages.length} photos</span>
            </div>

            {error && <div className="people-status-msg error">{error}</div>}

            {loadingImages ? (
              <div className="people-gallery-loading">
                <div className="people-gallery-loading-spinner" />
                <p>Loading photos…</p>
              </div>
            ) : personImages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--ink-dim)' }}>
                <p>No photos found for this person.</p>
              </div>
            ) : (
              <>
                <div className="people-gallery-grid">
                  {paginatedImages.map((img, i) => {
                    const aspectClass = getAspectClass(img.url);
                    return (
                      <div key={i} className={`people-gallery-img-card ${aspectClass ? `data-aspect="${aspectClass}"` : ''}`} onClick={() => setSelectedImageUrl(img.url)}>
                        <img
                          src={img.url}
                          alt={`Photo of ${selectedPerson.name || 'person'}`}
                          className="people-gallery-img"
                          onLoad={(e) => handleImageLoad(img.url, e)}
                        />
                      </div>
                    );
                  })}
                </div>
                {hasMore && (
                  <div style={{ textAlign: 'center', marginTop: '24px' }}>
                    <button
                      onClick={() => setGalleryPage(p => p + 1)}
                      style={{
                        padding: '10px 20px',
                        background: 'var(--lime)',
                        color: '#18110a',
                        border: 'none',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      Load more ({paginatedImages.length} / {personImages.length})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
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
                    {person.name || 'Unknown'}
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
