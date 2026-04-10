// src/assets/components/blog/Blog.jsx
import React, { useState, useEffect } from 'react';
import './Blog.css';

import { ALL_BLOGS, TAGS } from './data/blogPosts';
import snd from './utils/sound';

import BlogHeader from './BlogHeader';
import BlogTagFilters from './BlogTagFilters';
import BlogCard from './BlogCard';
import BlogModal from './BlogModal';

export default function Blog({ highlightId, onHighlightConsumed }) {
  const [activeTag, setActiveTag] = useState('All');
  const [activeBlog, setActiveBlog] = useState(null);

  // Open highlighted post from navbar dropdown
  useEffect(() => {
    if (highlightId) {
      const post = ALL_BLOGS.find(b => b.id === highlightId);
      if (post) {
        setActiveBlog(post);
        snd.modalOpen();
      }
      onHighlightConsumed?.();
    }
  }, [highlightId, onHighlightConsumed]);

  const filtered = activeTag === 'All'
    ? ALL_BLOGS
    : ALL_BLOGS.filter(b => b.tag === activeTag);

  return (
    <div className="blog-page page-fade">
      <BlogHeader />

      <BlogTagFilters
        activeTag={activeTag}
        onTagChange={setActiveTag}
      />

      <div className="blog-page-grid">
        {filtered.map((b, i) => (
          <BlogCard
            key={b.id}
            post={b}
            onClick={() => { snd.click(); setActiveBlog(b); }}
            isFeatured={i === 0 && activeTag === 'All'}
          />
        ))}
      </div>

      <BlogModal
        post={activeBlog}
        onClose={() => setActiveBlog(null)}
      />
    </div>
  );
}