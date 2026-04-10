// src/components/pages/Home/FeaturedBlogs.jsx
import React from 'react';
import { FEATURED_BLOGS, ALL_BLOGS } from '@/utils/constants';
import { useSound } from '@/hooks/useSound';

export function FeaturedBlogs({ titleRef, gridRef, onBlogClick, onNavigate }) {
  const { snd } = useSound();
  return (
    <>
      <div className="reveal-slideup" ref={titleRef}>
        <div className="blog-header">
          <div><span className="section-tag">// from the lab</span><h2 className="section-title" style={{ marginBottom: 0 }}>Featured <span>Posts</span></h2></div>
          <button className="blog-see-all" onClick={() => { snd('click'); onNavigate?.('blog'); }}>All posts →</button>
        </div>
      </div>
      <div className="blog-grid reveal-blogcards" ref={gridRef}>
        {FEATURED_BLOGS.map((b, i) => {
          const fullPost = ALL_BLOGS.find(p => p.id === b.id);
          return (
            <div key={b.id} className="blog-card reveal-blogcard" style={{ '--bi': i }} onClick={() => { snd('click'); onBlogClick(fullPost); }} onMouseEnter={() => snd('blogHov')}>
              <div className="blog-thumb" style={{ background: b.thumbBg }}>{b.emoji}</div>
              <div className="blog-body">
                <span className="blog-tag" style={{ color: b.tagColor }}>{b.tag}</span>
                <h3 className="blog-title">{b.title}</h3>
                <p className="blog-excerpt">{b.excerpt}</p>
                <div className="blog-meta"><span className="blog-date">{b.date}</span><span className="blog-read">{b.read}</span></div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}