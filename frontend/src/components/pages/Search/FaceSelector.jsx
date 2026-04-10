// src/components/pages/Search/FaceSelector.jsx
import React from 'react';

export function FaceSelector({ faceGroups, activeFace, setActiveFace }) {
  if (!faceGroups.length) return null;
  return (
    <div className="face-selector-row">
      {faceGroups.map((group, gi) => (
        <button
          key={gi}
          className={`face-selector-btn ${activeFace === gi ? 'active' : ''}`}
          onClick={() => setActiveFace(activeFace === gi ? null : gi)}
          title={`Face ${gi + 1} — ${group.matches.length} matches`}
        >
          {group.query_face_crop ? (
            <img src={`data:image/jpeg;base64,${group.query_face_crop}`} alt={`Face ${gi + 1}`} className="face-selector-img" />
          ) : (
            <span className="face-selector-placeholder">👤</span>
          )}
          <span className="face-selector-count">{group.matches.length}</span>
        </button>
      ))}
      {activeFace !== null && (
        <button className="face-selector-clear" onClick={() => setActiveFace(null)}>Show All</button>
      )}
    </div>
  );
}