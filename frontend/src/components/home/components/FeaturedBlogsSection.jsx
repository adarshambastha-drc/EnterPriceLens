// src/components/home/components/FeaturedBlogsSection.jsx
import React from 'react';
import snd from '../utils/sound';
import { FEATURED_BLOGS } from '../data/featuredBlogs';
import useReveal from '../useReveal';
function FeaturedBlogsSection({ onNavigate, setActiveBlog, ALL_BLOGS }) {
   const ref = useReveal(0.06);
  return (
    <section className="blog-section" id="section-blog">
      <div className="reveal-slideup">
        <div className="blog-header">
          <div>
            <span className="section-tag">// from the lab</span>
            <h2 className="section-title" style={{ marginBottom: 0 }}>Featured <span>Posts</span></h2>
          </div>
          <button className="blog-see-all" onClick={() => { snd.click(); onNavigate?.('blog'); }}>
            All posts →
          </button>
        </div>
      </div>

      {/* Simplified grid - no reveal classes */}
      <div className="blog-grid" style={{ opacity: 1, transform: 'none' }}>
        {FEATURED_BLOGS.map((b, i) => (
          <div
            className="blog-card"
            key={b.id}
            onClick={() => { snd.click(); setActiveBlog(ALL_BLOGS.find(p => p.id === b.id)); }}
            onMouseEnter={() => snd.blogHov()}
            style={{
              opacity: 1,
              transform: 'none',
              boxShadow: '3px 3px 0 var(--shadow-soft)'
            }}
          >
            <div className="blog-thumb" style={{ background: b.thumbBg }}>{b.emoji}</div>
            <div className="blog-body">
              <span className="blog-tag" style={{ color: b.tagColor }}>{b.tag}</span>
              <h3 className="blog-title">{b.title}</h3>
              <p className="blog-excerpt">{b.excerpt}</p>
              <div className="blog-meta">
                <span className="blog-date">{b.date}</span>
                <span className="blog-read">{b.read}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default FeaturedBlogsSection;