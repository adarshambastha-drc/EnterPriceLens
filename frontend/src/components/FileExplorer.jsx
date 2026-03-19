// src/components/FileExplorer.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import './FileExplorer.css';

export default function FileExplorer({ session, API_BASE_URL, pineconeKey, cloudinarySecret }) {
  const [folders,          setFolders]          = useState([]);
  const [selectedFolder,   setSelectedFolder]   = useState(null);
  const [images,           setImages,           ] = useState([]);
  const [loadingFolders,   setLoadingFolders]   = useState(true);
  const [loadingImages,    setLoadingImages]    = useState(false);
  const [loadingMore,      setLoadingMore]      = useState(false);
  const [nextCursor,       setNextCursor]       = useState('');
  const [hasMore,          setHasMore]          = useState(false);
  const [toast,            setToast]            = useState(null);

  // Delete image state
  const [deleteImgTarget,  setDeleteImgTarget]  = useState(null);
  const [isDeletingImg,    setIsDeletingImg]    = useState(false);

  // Delete folder state
  const [deleteFolderTarget, setDeleteFolderTarget] = useState(null);
  const [folderImageCount,   setFolderImageCount]   = useState(0);
  const [isDeletingFolder,   setIsDeletingFolder]   = useState(false);

  const hasKeys = !!(pineconeKey && cloudinarySecret);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // FIX #6 & #7: Load folders from Cloudinary directly (source of truth)
  // This ensures shared credentials show the same folders as Upload tab
  const loadFolders = useCallback(async () => {
    if (!session || !hasKeys) { setLoadingFolders(false); return; }
    setLoadingFolders(true);
    try {
      const fd = new FormData();
      fd.append('user_cloudinary_url', cloudinarySecret);
      const res = await fetch(`${API_BASE_URL}/api/categories`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Failed to load folders');
      const data = await res.json();
      const cloudinaryFolders = (data.categories || []).map(name => ({ folder_name: name, from_cloudinary: true }));
      setFolders(cloudinaryFolders);
    } catch (err) {
      // Fallback to Supabase if Cloudinary fails
      const { data } = await supabase
        .from('user_folders')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });
      setFolders(data || []);
    }
    setLoadingFolders(false);
  }, [session, hasKeys, cloudinarySecret, API_BASE_URL]);

  useEffect(() => { loadFolders(); }, [loadFolders]);

  // Load images for a folder
  const loadImages = async (folderName, cursor = '', append = false) => {
    if (!hasKeys) return;
    if (append) setLoadingMore(true);
    else { setLoadingImages(true); setImages([]); }
    try {
      const fd = new FormData();
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('folder_name', folderName);
      fd.append('next_cursor', cursor);
      fd.append('page_size', '60');
      const res = await fetch(`${API_BASE_URL}/api/cloudinary/folder-images`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Failed to load images');
      const data = await res.json();
      setImages(prev => append ? [...prev, ...(data.images || [])] : (data.images || []));
      setNextCursor(data.next_cursor || '');
      setHasMore(!!data.next_cursor);
    } catch (err) { showToast('❌ ' + err.message, 'error'); }
    if (append) setLoadingMore(false);
    else setLoadingImages(false);
  };

  const handleSelectFolder = (folder) => {
    setSelectedFolder(folder);
    setNextCursor('');
    setHasMore(false);
    loadImages(folder.folder_name);
  };

  /* ── Delete single image ──────────────────────────────── */
  const confirmDeleteImage = async () => {
    if (!deleteImgTarget) return;
    setIsDeletingImg(true);
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('image_url',           deleteImgTarget.url);
      fd.append('public_id',           deleteImgTarget.public_id);
      const res = await fetch(`${API_BASE_URL}/api/delete-image`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Delete failed'); }
      setImages(prev => prev.filter(img => img.url !== deleteImgTarget.url));
      showToast('🗑️ Image deleted successfully!');
    } catch (err) { showToast('❌ ' + err.message, 'error'); }
    setIsDeletingImg(false);
    setDeleteImgTarget(null);
  };

  /* ── Delete entire folder ─────────────────────────────── */
  const requestDeleteFolder = async (folder, e) => {
    e.stopPropagation();
    // First count images in the folder
    try {
      const fd = new FormData();
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('folder_name', folder.folder_name);
      const res = await fetch(`${API_BASE_URL}/api/cloudinary/folder-images`, { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        setFolderImageCount((data.images || []).length);
      } else { setFolderImageCount(0); }
    } catch { setFolderImageCount(0); }
    setDeleteFolderTarget(folder);
  };

  const confirmDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setIsDeletingFolder(true);
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key',   pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('folder_name',         deleteFolderTarget.folder_name);
      const res = await fetch(`${API_BASE_URL}/api/delete-folder`, { method: 'POST', body: fd });
      if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Folder delete failed'); }
      // Remove from Supabase
      await supabase.from('user_folders').delete()
        .eq('user_id', session.user.id)
        .eq('folder_name', deleteFolderTarget.folder_name);
      setFolders(prev => prev.filter(f => f.folder_name !== deleteFolderTarget.folder_name));
      if (selectedFolder?.folder_name === deleteFolderTarget.folder_name) {
        setSelectedFolder(null); setImages([]);
      }
      showToast('🗑️ Folder deleted successfully!');
    } catch (err) { showToast('❌ ' + err.message, 'error'); }
    setIsDeletingFolder(false);
    setDeleteFolderTarget(null);
  };

  /* ── Locked state ─────────────────────────────────────── */
  if (!session) {
    return (
      <div className="explorer-page page-fade">
        <div className="explorer-locked">
          <div className="explorer-lock-icon">🔒</div>
          <h2>Sign in to access File Explorer</h2>
        </div>
      </div>
    );
  }

  if (!hasKeys) {
    return (
      <div className="explorer-page page-fade">
        <div className="explorer-locked">
          <div className="explorer-lock-icon">⚙️</div>
          <h2>Configure API Keys First</h2>
          <p>Go to <strong>Settings → Configuration</strong> to add your Pinecone and Cloudinary keys.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="explorer-page page-fade">
      {/* ── Toast ─────────────────────────────────────────── */}
      {toast && <div className={`explorer-toast ${toast.type}`}>{toast.msg}</div>}

      {/* ── Delete Image Confirm Modal ─────────────────────── */}
      {deleteImgTarget && (
        <div className="explorer-modal-overlay" onClick={() => !isDeletingImg && setDeleteImgTarget(null)}>
          <div className="explorer-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="ecm-preview">
              <img src={deleteImgTarget.url} alt="Delete target" />
            </div>
            <h3>Delete this image?</h3>
            <p>This will permanently remove the image from Cloudinary and delete its vector from Pinecone.</p>
            <div className="ecm-actions">
              <button className="ecm-cancel" onClick={() => setDeleteImgTarget(null)} disabled={isDeletingImg}>Cancel</button>
              <button className="ecm-confirm" onClick={confirmDeleteImage} disabled={isDeletingImg}>
                {isDeletingImg ? '⏳ Deleting…' : '🗑️ Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Folder Confirm Modal ────────────────────── */}
      {deleteFolderTarget && (
        <div className="explorer-modal-overlay" onClick={() => !isDeletingFolder && setDeleteFolderTarget(null)}>
          <div className="explorer-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="ecm-folder-icon">📁</div>
            <h3>Delete folder "{deleteFolderTarget.folder_name}"?</h3>
            <p>
              This will permanently delete{' '}
              <strong>{folderImageCount} image{folderImageCount !== 1 ? 's' : ''}</strong>{' '}
              from Cloudinary and all their vectors from Pinecone.
            </p>
            <p className="ecm-warning">⚠️ This cannot be undone.</p>
            <div className="ecm-actions">
              <button className="ecm-cancel" onClick={() => setDeleteFolderTarget(null)} disabled={isDeletingFolder}>Cancel</button>
              <button className="ecm-confirm" onClick={confirmDeleteFolder} disabled={isDeletingFolder}>
                {isDeletingFolder ? '⏳ Deleting…' : '🗑️ Delete Folder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Layout ───────────────────────────────────── */}
      <div className="explorer-layout">
        {/* Sidebar — Folder List */}
        <aside className="explorer-sidebar">
          <div className="explorer-sidebar-header">
            <span className="section-eyebrow">// collections</span>
            <h3 className="explorer-sidebar-title">Your Folders</h3>
          </div>

          {loadingFolders ? (
            <div className="explorer-loading">
              <div className="explorer-spinner" />
              <span>Loading folders…</span>
            </div>
          ) : folders.length === 0 ? (
            <div className="explorer-empty-folders">
              <p>📂 No folders yet.</p>
              <p>Upload images to create collections.</p>
            </div>
          ) : (
            <div className="explorer-folder-list">
              {folders.map(folder => (
                <div
                  key={folder.id}
                  className={`explorer-folder-item${selectedFolder?.id === folder.id ? ' active' : ''}`}
                  onClick={() => handleSelectFolder(folder)}
                >
                  <span className="folder-item-icon">📁</span>
                  <span className="folder-item-name">{folder.folder_name}</span>
                  <button
                    className="folder-delete-btn"
                    onClick={(e) => requestDeleteFolder(folder, e)}
                    title="Delete folder"
                  >🗑️</button>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Main — Image Grid */}
        <main className="explorer-main">
          {!selectedFolder ? (
            <div className="explorer-no-folder">
              <div className="explorer-no-folder-icon">👈</div>
              <h2>Select a folder to view images</h2>
              <p>Choose a collection from the sidebar.</p>
            </div>
          ) : loadingImages ? (
            <div className="explorer-loading main-loading">
              <div className="explorer-spinner large" />
              <span>Loading images…</span>
            </div>
          ) : images.length === 0 ? (
            <div className="explorer-no-folder">
              <div className="explorer-no-folder-icon">🏜️</div>
              <h2>No images in "{selectedFolder.folder_name}"</h2>
              <p>Upload images to this folder to see them here.</p>
            </div>
          ) : (
            <>
              <div className="explorer-main-header">
                <h2 className="explorer-folder-title">
                  📁 {selectedFolder.folder_name}
                </h2>
                <span className="explorer-count-badge">
                  {images.length}{hasMore ? '+' : ''} images
                </span>
              </div>
              <div className="explorer-image-grid">
                {images.map((img, i) => (
                  <div key={i} className="explorer-img-card">
                    <img
                      src={img.thumb_url || img.url}
                      alt={img.public_id}
                      className="explorer-img"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="explorer-img-overlay">
                      <button
                        className="explorer-img-delete"
                        onClick={() => setDeleteImgTarget(img)}
                        title="Delete image"
                      >🗑️</button>
                    </div>
                  </div>
                ))}
                {/* Load more */}
                {hasMore && (
                  <div style={{gridColumn:'1/-1', display:'flex', justifyContent:'center', padding:'16px 0'}}>
                    <button
                      className="explorer-load-more-btn"
                      onClick={() => loadImages(selectedFolder.folder_name, nextCursor, true)}
                      disabled={loadingMore}
                    >
                      {loadingMore
                        ? <span style={{display:'flex',alignItems:'center',gap:'8px'}}>
                            <span className="explorer-spinner" style={{width:'14px',height:'14px',borderWidth:'2px'}}/>
                            Loading…
                          </span>
                        : 'Load more images ↓'
                      }
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}