// src/features/explorer/components/ExplorerSidebar.jsx
import React from 'react';

export default function ExplorerSidebar({ folders, selectedFolder, loadingFolders, onSelect, onDeleteRequest }) {
  return (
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
              key={folder.id || folder.folder_name}
              className={`explorer-folder-item ${selectedFolder?.folder_name === folder.folder_name ? 'active' : ''}`}
              onClick={() => onSelect(folder)}
            >
              <span className="folder-item-icon">📁</span>
              <span className="folder-item-name">{folder.folder_name}</span>
              <button
                className="folder-delete-btn"
                onClick={(e) => onDeleteRequest(folder, e)}
                title="Delete folder"
              >🗑️</button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}