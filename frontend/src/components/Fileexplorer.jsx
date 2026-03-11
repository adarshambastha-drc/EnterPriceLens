// src/components/FileExplorer.jsx
import React, { useState, useEffect, useCallback } from 'react';
import './FileExplorer.css';
import { supabase } from '../supabaseClient';

export default function FileExplorer({ session, API_BASE_URL, pineconeKey, cloudinarySecret }) {
  const [folders,       setFolders]       = useState([]);
  const [activeFolder,  setActiveFolder]  = useState(null);
  const [images,        setImages]        = useState([]);
  const [loadingFolders,setLoadingFolders]= useState(false);
  const [loadingImages, setLoadingImages] = useState(false);
  const [deletingUrl,   setDeletingUrl]   = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // url to confirm
  const [toast,         setToast]         = useState(null);
  const [searchTerm,    setSearchTerm]    = useState('');

  const showToast = (msg, type='success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Load user's folders from Supabase ────────────────────────
  const loadFolders = useCallback(async () => {
    if (!session) return;
    setLoadingFolders(true);
    const { data, error } = await supabase
      .from('user_folders')
      .select('folder_name, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setFolders(data.map(r => r.folder_name));
    }
    setLoadingFolders(false);
  }, [session]);

  useEffect(() => { loadFolders(); }, [loadFolders]);

  // ── Load images for a folder from Cloudinary via backend ─────
  const loadImages = useCallback(async (folderName) => {
    if (!pineconeKey || !cloudinarySecret) return;
    setActiveFolder(folderName);
    setImages([]);
    setLoadingImages(true);
    try {
      const fd = new FormData();
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('folder_name', folderName);
      const res = await fetch(`${API_BASE_URL}/api/cloudinary/folder-images`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Failed to load images');
      const data = await res.json();
      setImages(data.images || []);
    } catch (err) {
      showToast('❌ ' + err.message, 'error');
    }
    setLoadingImages(false);
  }, [API_BASE_URL, pineconeKey, cloudinarySecret]);

  // ── Delete a single image ─────────────────────────────────────
  const handleDelete = async (imageUrl) => {
    setConfirmDelete(null);
    setDeletingUrl(imageUrl);
    try {
      const fd = new FormData();
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('image_url', imageUrl);
      const res = await fetch(`${API_BASE_URL}/api/delete-image`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Delete failed'); }
      setImages(prev => prev.filter(img => img.url !== imageUrl));
      showToast('🗑️ Image deleted from Cloudinary and Pinecone!');
    } catch (err) {
      showToast('❌ ' + err.message, 'error');
    }
    setDeletingUrl(null);
  };

  const filtered = images.filter(img =>
    !searchTerm || img.public_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!session) {
    return (
      <div className="explorer-locked">
        <div className="explorer-locked-icon">🔒</div>
        <h2>Sign in to explore your files</h2>
        <p>The File Explorer is only available to logged-in users with personal API keys.</p>
      </div>
    );
  }

  if (!pineconeKey || !cloudinarySecret) {
    return (
      <div className="explorer-locked">
        <div className="explorer-locked-icon">⚙️</div>
        <h2>Configuration Required</h2>
        <p>Add your Pinecone and Cloudinary keys in <strong>Settings → Configuration</strong> to browse your files.</p>
      </div>
    );
  }

  return (
    <div className="explorer-page page-fade">

      {/* Toast */}
      {toast && (
        <div className={`explorer-toast${toast.type === 'error' ? ' error' : ''}`}>
          {toast.msg}
        </div>
      )}

      {/* Confirm delete modal */}
      {confirmDelete && (
        <div className="explorer-confirm-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="explorer-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="ecm-icon">🗑️</div>
            <h3 className="ecm-title">Delete this image?</h3>
            <p className="ecm-sub">This will remove the image from <strong>Cloudinary</strong> and delete its vector from <strong>Pinecone</strong>. This cannot be undone.</p>
            <img src={confirmDelete} alt="To delete" className="ecm-preview" />
            <div className="ecm-actions">
              <button className="ecm-cancel" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="ecm-confirm" onClick={() => handleDelete(confirmDelete)}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      <div className="explorer-header">
        <div>
          <span className="section-eyebrow">// file manager</span>
          <h2 className="section-h2">Your <span>Collections</span></h2>
          <p className="section-sub">Browse, manage, and delete images from your personal Cloudinary library.</p>
        </div>
      </div>

      <div className="explorer-layout">

        {/* ── Sidebar: folders ─────────────────────────────── */}
        <aside className="explorer-sidebar">
          <div className="explorer-sidebar-head">
            <span className="exs-label">// folders</span>
            <button className="exs-refresh" onClick={loadFolders} title="Refresh folders">
              🔄
            </button>
          </div>

          {loadingFolders ? (
            <div className="explorer-loading-row">
              <span className="explorer-spinner" /> Loading…
            </div>
          ) : folders.length === 0 ? (
            <div className="explorer-empty-folders">
              <p>No collections yet.</p>
              <p>Upload images to create your first collection.</p>
            </div>
          ) : (
            <div className="explorer-folder-list">
              {folders.map(f => (
                <button
                  key={f}
                  className={`explorer-folder-btn${activeFolder === f ? ' active' : ''}`}
                  onClick={() => loadImages(f)}
                >
                  <span className="efb-icon">📁</span>
                  <span className="efb-name">{f}</span>
                  {activeFolder === f && images.length > 0 && (
                    <span className="efb-count">{images.length}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* ── Main: images ─────────────────────────────────── */}
        <main className="explorer-main">
          {!activeFolder ? (
            <div className="explorer-no-folder">
              <div className="enf-icon">👈</div>
              <h3>Select a collection</h3>
              <p>Choose a folder from the left to browse its images.</p>
            </div>
          ) : loadingImages ? (
            <div className="explorer-loading-center">
              <span className="explorer-spinner large" />
              <p>Loading images from Cloudinary…</p>
            </div>
          ) : (
            <>
              <div className="explorer-main-head">
                <div>
                  <h3 className="explorer-folder-title">📁 {activeFolder}</h3>
                  <span className="explorer-image-count">{images.length} image{images.length !== 1 ? 's' : ''}</span>
                </div>
                {images.length > 0 && (
                  <input
                    type="text"
                    className="explorer-search"
                    placeholder="🔍 Filter images…"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                )}
              </div>

              {images.length === 0 ? (
                <div className="explorer-no-images">
                  <div className="eni-icon">🏜️</div>
                  <p>This collection is empty.</p>
                </div>
              ) : (
                <div className="explorer-image-grid">
                  {filtered.map((img, i) => (
                    <div
                      key={img.url || i}
                      className={`explorer-img-card${deletingUrl === img.url ? ' deleting' : ''}`}
                    >
                      <img
                        src={img.url}
                        alt={img.public_id || `image-${i}`}
                        className="explorer-img"
                        loading="lazy"
                      />
                      {deletingUrl === img.url && (
                        <div className="explorer-deleting-overlay">
                          <span className="explorer-spinner" />
                        </div>
                      )}
                      <div className="explorer-img-overlay">
                        <button
                          className="explorer-delete-btn"
                          onClick={() => setConfirmDelete(img.url)}
                          disabled={deletingUrl !== null}
                          title="Delete image"
                        >
                          🗑️
                        </button>
                      </div>
                      {img.public_id && (
                        <div className="explorer-img-name" title={img.public_id}>
                          {img.public_id.split('/').pop()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}