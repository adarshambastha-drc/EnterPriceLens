// src/assets/components/home/components/HomeBlogModal.jsx
import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';

function HomeBlogModal({ post, onClose }) {
  useEffect(() => {
    if (!post) return;
    const y = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${y}px`;
    document.body.style.width = '100%';
    document.body.style.overflowY = 'scroll';
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('keydown', esc);
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflowY = '';
      window.scrollTo(0, y);
    };
  }, [post, onClose]);

  if (!post) return null;

  return ReactDOM.createPortal(
    <div
      className="hbm-overlay open"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="hbm-modal" onClick={e => e.stopPropagation()}>
        <div className="hbm-hero" style={{ background: post.thumbBg }}>
          <span className="hbm-emoji">{post.emoji}</span>
          <button className="hbm-close" onClick={onClose}>✕</button>
        </div>
        <div className="hbm-body">
          <span className="hbm-tag" style={post.tagStyle}>{post.tag}</span>
          <h2 className="hbm-title">{post.title}</h2>
          <div className="hbm-meta">
            <span>📅 {post.date}</span>
            <span>⏱ {post.read}</span>
          </div>
          <div className="hbm-content" dangerouslySetInnerHTML={{ __html: post.content }} />
        </div>
      </div>
    </div>,
    document.body
  );
}

export default HomeBlogModal;