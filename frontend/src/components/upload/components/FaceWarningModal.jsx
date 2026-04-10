// src/features/upload/components/FaceWarningModal.jsx
import React from 'react';

export default function FaceWarningModal({ cancelFaceOn, confirmFaceOn }) {
  return (
    <div className="face-warn-overlay" onClick={cancelFaceOn}>
      <div className="face-warn-modal" onClick={e => e.stopPropagation()}>
        <div className="face-warn-icon">⚠️</div>
        <h3 className="face-warn-title">Enable Facial Recognition?</h3>
        <p className="face-warn-body">Each image goes through a <strong>second AI pipeline</strong> (RetinaFace + GhostFaceNet) alongside standard object embeddings.</p>
        <p className="face-warn-body" style={{ marginTop: '10px' }}>On a <strong>low-power machine</strong>, this increases upload time by <strong>3–8× per image</strong>.</p>
        <p className="face-warn-body" style={{ marginTop: '10px' }}>✅ <strong>Only enable</strong> if your collection contains <strong>human faces</strong> you want to search by identity.</p>
        <div className="face-warn-actions">
          <button className="face-warn-cancel" onClick={cancelFaceOn}>Keep it Off</button>
          <button className="face-warn-confirm" onClick={confirmFaceOn}>Enable Anyway</button>
        </div>
      </div>
    </div>
  );
}