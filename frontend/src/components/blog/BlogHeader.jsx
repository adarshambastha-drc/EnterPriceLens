// src/assets/components/blog/BlogHeader.jsx
import React from 'react';

function BlogHeader() {
  return (
    <div className="blog-page-header">
      <span className="blog-page-eyebrow">// from the lab</span>
      <h1 className="blog-page-title">The <em>Blog</em></h1>
      <p className="blog-page-desc">
        Deep dives into the architecture, research, and infrastructure behind Enterprise Lens.
      </p>
    </div>
  );
}

export default BlogHeader;