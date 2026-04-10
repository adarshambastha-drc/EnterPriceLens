// src/components/pages/Upload/FolderSelector.jsx
import React, { useState } from 'react';
import { openDrivePickerMulti } from '@/hooks/useDrivePicker';
import { DrivePipeline } from './DrivePipeline';

export function FolderSelector({
  categoryName, setCategoryName, categories, detectFaces, handleFaceToggle,
  isUploading, drivePipeline, setDrivePipeline, session, addFiles,
}) {
  const [driveLoading, setDriveLoading] = useState(false);

  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true);
    setDrivePipeline(null);
    try {
      const accessToken = session.provider_token;
      if (!accessToken) throw new Error('No token');
      await openDrivePickerMulti(
        accessToken,
        (validFiles) => { addFiles(validFiles); setDriveLoading(false); setDrivePipeline(null); },
        (progress) => { setDrivePipeline(progress); }
      );
    } catch (err) {
      alert('Could not open Google Drive. Please try again.');
      setDriveLoading(false);
      setDrivePipeline(null);
    }
  };

  return (
    <div className="upload-left-col">
      <label className="field-label">📁 Target Collection</label>
      <p className="upload-folder-hint">Name a new collection or pick an existing one from your Cloudinary library.</p>
      <input type="text" className="field-input" placeholder="e.g. wildlife-2025, product-shots…" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} style={{ marginBottom: '16px' }} />
      {categories.length > 0 && (
        <div>
          <label className="field-label" style={{ fontSize: '0.82rem', color: 'var(--ink-ghost)' }}>Or pick an existing collection:</label>
          <select className="field-select" value={categories.includes(categoryName) ? categoryName : ''} onChange={(e) => setCategoryName(e.target.value)}>
            <option value="" disabled>— Choose a collection —</option>
            {categories.map(c => <option key={c} value={c}>📁 {c}</option>)}
          </select>
        </div>
      )}
      <div className="toggle-row" style={{ marginTop: '20px', opacity: isUploading ? 0.5 : 1, pointerEvents: isUploading ? 'none' : 'auto' }}>
        <input type="checkbox" id="uploadFaceToggle" checked={detectFaces} onChange={handleFaceToggle} disabled={isUploading} />
        <label htmlFor="uploadFaceToggle">Enable Facial Recognition<span className="toggle-hint"> (slower)</span></label>
      </div>
      <DrivePipeline p={drivePipeline} />
      {session && (
        <button className="drive-pick-btn" onClick={handleDrivePick} disabled={driveLoading || isUploading} type="button" style={{ marginTop: '4px' }}>
          {driveLoading ? (
            <><span className="upload-spinner" /> {drivePipeline?.total > 0 ? `Downloading ${drivePipeline.downloaded} / ${drivePipeline.total} files…` : 'Opening Drive…'}</>
          ) : (
            <>📂 Import from Google Drive</>
          )}
        </button>
      )}
    </div>
  );
}