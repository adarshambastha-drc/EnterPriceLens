// src/components/pages/Blog.jsx
import React, { useState, useEffect } from 'react';
import { BlogModal } from './Blog/BlogModal';
import { BlogCard } from './Blog/BlogCard';
import { ALL_BLOGS } from '@/utils/constants';
import './Blog.css';

const TAGS = ['All', 'Architecture', 'Deep Dive', 'Infrastructure', 'Performance', 'ML Research', 'Vision & Roadmap'];

export default function Blog({ highlightId, onHighlightConsumed }) {
  const [activeTag, setActiveTag] = useState('All');
  const [activeBlog, setActiveBlog] = useState(null);

  useEffect(() => {
    if (highlightId) {
      const post = ALL_BLOGS.find(b => b.id === highlightId);
      if (post) setActiveBlog(post);
      onHighlightConsumed?.();
    }
  }, [highlightId]);

  const filtered = activeTag === 'All' ? ALL_BLOGS : ALL_BLOGS.filter(b => b.tag === activeTag);

  return (
    <div className="blog-page page-fade">
      <div className="blog-page-header">
        <span className="blog-page-eyebrow">// from the lab</span>
        <h1 className="blog-page-title">The <em>Blog</em></h1>
        <p className="blog-page-desc">Deep dives into the architecture, research, and infrastructure behind Enterprise Lens.</p>
      </div>
      <div className="blog-tag-filters">
        {TAGS.map(t => (
          <button key={t} className={`blog-filter-btn${activeTag===t?' active':''}`} onClick={() => setActiveTag(t)}>{t}</button>
        ))}
      </div>
      <div className="blog-page-grid">
        {filtered.map((b, i) => (
          <BlogCard key={b.id} post={b} isFeatured={i===0 && activeTag==='All'} onClick={() => setActiveBlog(b)} />
        ))}
      </div>
      <BlogModal post={activeBlog} onClose={() => setActiveBlog(null)} />
    </div>
  );
}