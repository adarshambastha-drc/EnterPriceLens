// src/features/upload/components/UploadForm.jsx
import React from 'react';
import DrivePipeline from './DrivePipeline';

export default function UploadForm({ state, actions, categories, session, setShowFaceWarn }) {
  return (
    <div className="upload-left-col">
      <label className="field-label">📁 Target Collection</label>
      <p className="upload-folder-hint">Name a new collection or pick an existing one from your Cloudinary library.</p>
      
      <input type="text" className="field-input" placeholder="e.g. wildlife-2025, product-shots…" 
             value={state.categoryName} onChange={(e) => actions.setCategoryName(e.target.value)} style={{ marginBottom: '16px' }} />
      
      {categories.length > 0 && (
        <div>
          <label className="field-label" style={{ fontSize: '0.82rem', color: 'var(--ink-ghost)' }}>Or pick an existing collection:</label>
          <select className="field-select" value={categories.includes(state.categoryName) ? state.categoryName : ''} 
                  onChange={(e) => actions.setCategoryName(e.target.value)}>
            <option value="" disabled>— Choose a collection —</option>
            {categories.map(c => <option key={c} value={c}>📁 {c}</option>)}
          </select>
        </div>
      )}

      <div className="toggle-row" style={{ marginTop: '20px', opacity: state.isUploading ? 0.5 : 1, pointerEvents: state.isUploading ? 'none' : 'auto' }}>
        <input type="checkbox" id="uploadFaceToggle" checked={state.detectFaces} 
               onChange={(e) => e.target.checked ? setShowFaceWarn(true) : actions.setDetectFaces(false)} disabled={state.isUploading} />
        <label htmlFor="uploadFaceToggle">Enable Facial Recognition<span className="toggle-hint"> (slower)</span></label>
      </div>

      <DrivePipeline p={state.drivePipeline} />

      {session && (
        <button className="drive-pick-btn" onClick={actions.handleDrivePick} disabled={state.driveLoading || state.isUploading} type="button" style={{ marginTop: '4px' }}>
          {state.driveLoading ? (
            <><span className="upload-spinner" /> {state.drivePipeline?.total > 0 ? `Downloading ${state.drivePipeline.downloaded} / ${state.drivePipeline.total} files…` : 'Opening Drive…'}</>
          ) : (
            <>Import from Google Drive</>
          )}
        </button>
      )}
    </div>
  );
}