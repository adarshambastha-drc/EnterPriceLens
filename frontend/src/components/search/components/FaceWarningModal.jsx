// src/features/search/components/FaceWarningModal.jsx
import React from 'react';

export default function FaceWarningModal({ cancelFaceOn, confirmFaceOn }) {
  return (
    <div className="face-warn-overlay" onClick={cancelFaceOn}>
      <div className="face-warn-modal" onClick={e => e.stopPropagation()}>
        <div className="face-warn-icon">⚠️</div>
        <h3 className="face-warn-title">Enable Facial Recognition?</h3>
        <p className="face-warn-body">This runs a second AI pipeline. It can be 3–10× slower.</p>
        <div className="face-warn-actions">
          <button className="face-warn-cancel" onClick={cancelFaceOn}>Keep it Off</button>
          <button className="face-warn-confirm" onClick={confirmFaceOn}>Enable Anyway</button>
        </div>
      </div>
    </div>
  );
}