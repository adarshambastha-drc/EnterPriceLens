// src/components/pages/FileExplorer/FolderList.jsx
import React from 'react';

export function FolderList({ folders, loading, selectedFolder, onSelectFolder, onDeleteFolder }) {
  if (loading) return <div className="explorer-loading"><div className="explorer-spinner" /><span>Loading folders…</span></div>;
  if (folders.length === 0) return <div className="explorer-empty-folders"><p>📂 No folders yet.</p><p>Upload images to create collections.</p></div>;
  return (
    <div className="explorer-folder-list">
      {folders.map(folder => (
        <div key={folder.folder_name} className={`explorer-folder-item${selectedFolder?.folder_name === folder.folder_name ? ' active' : ''}`} onClick={() => onSelectFolder(folder)}>
          <span className="folder-item-icon">📁</span>
          <span className="folder-item-name">{folder.folder_name}</span>
          <button className="folder-delete-btn" onClick={(e) => onDeleteFolder(folder, e)} title="Delete folder">🗑️</button>
        </div>
      ))}
    </div>
  );
}