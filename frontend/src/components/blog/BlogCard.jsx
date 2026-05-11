// src/assets/components/blog/BlogCard.jsx
import React from 'react';
import snd from './utils/sound';

function BlogCard({ post, onClick, isFeatured = false }) {
  return (
    <div
      className={`blog-page-card${isFeatured ? ' featured' : ''}`}
      onClick={onClick}
      onMouseEnter={() => snd.hover()}
    >
      <div className="bpc-thumb" style={{ background: post.thumbBg }}>
        <span className="bpc-emoji">{post.emoji}</span>
      </div>
      <div className="bpc-body">
        <span className="bpc-tag" style={post.tagStyle}>{post.tag}</span>
        <h3 className="bpc-title">{post.title}</h3>
        <p className="bpc-excerpt">{post.excerpt}</p>
        <div className="bpc-meta">
          <span className="bpc-date">{post.date}</span>
          <span className="bpc-read">{post.read}</span>
          <span className="bpc-cta">Read →</span>
        </div>
      </div>
    </div>
  );
}

export default BlogCard;