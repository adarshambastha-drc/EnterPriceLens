// src/components/pages/Search/SearchBackground.jsx
import React from 'react';

export function SearchBackground() {
  return (
    <>
      <div className="search-bg-grid" aria-hidden="true" />
      <div className="search-bg-orbs" aria-hidden="true">
        <div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" />
      </div>
    </>
  );
}