// src/components/pages/FileExplorer/DeleteConfirmModal.jsx
import React from 'react';

export function DeleteImageModal({ image, onConfirm, onCancel, isDeleting }) {
  if (!image) return null;
  return (
    <div className="explorer-modal-overlay" onClick={!isDeleting && onCancel}>
      <div className="explorer-confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="ecm-preview"><img src={image.url} alt="Delete target" /></div>
        <h3>Delete this image?</h3>
        <p>This will permanently remove the image from Cloudinary and delete its vector from Pinecone.</p>
        <div className="ecm-actions"><button className="ecm-cancel" onClick={onCancel} disabled={isDeleting}>Cancel</button><button className="ecm-confirm" onClick={onConfirm} disabled={isDeleting}>{isDeleting ? '⏳ Deleting…' : '🗑️ Delete'}</button></div>
      </div>
    </div>
  );
}

export function DeleteFolderModal({ folder, imageCount, onConfirm, onCancel, isDeleting }) {
  if (!folder) return null;
  return (
    <div className="explorer-modal-overlay" onClick={!isDeleting && onCancel}>
      <div className="explorer-confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="ecm-folder-icon">📁</div>
        <h3>Delete folder "{folder.folder_name}"?</h3>
        <p>This will permanently delete <strong>{imageCount} image{imageCount !== 1 ? 's' : ''}</strong> from Cloudinary and all their vectors from Pinecone.</p>
        <p className="ecm-warning">⚠️ This cannot be undone.</p>
        <div className="ecm-actions"><button className="ecm-cancel" onClick={onCancel} disabled={isDeleting}>Cancel</button><button className="ecm-confirm" onClick={onConfirm} disabled={isDeleting}>{isDeleting ? '⏳ Deleting…' : '🗑️ Delete Folder'}</button></div>
      </div>
    </div>
  );
}