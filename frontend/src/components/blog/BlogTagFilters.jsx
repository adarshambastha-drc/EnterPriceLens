// src/assets/components/blog/BlogTagFilters.jsx
import React from 'react';
import { TAGS } from './data/blogPosts';
import snd from './utils/sound';

function BlogTagFilters({ activeTag, onTagChange }) {
  return (
    <div className="blog-tag-filters">
      {TAGS.map(t => (
        <button
          key={t}
          className={`blog-filter-btn${activeTag === t ? ' active' : ''}`}
          onClick={() => { snd.click(); onTagChange(t); }}
          onMouseEnter={() => snd.hover()}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export default BlogTagFilters;