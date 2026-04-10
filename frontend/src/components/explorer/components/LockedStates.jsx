// src/features/explorer/components/LockedStates.jsx
import React from 'react';

export default function LockedStates({ session, hasKeys }) {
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

  return null;
}