// src/assets/components/blog/BlogModal.jsx
import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';
import snd from './utils/sound';

function BlogModal({ post, onClose }) {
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
      className="blog-overlay open"
      onClick={(e) => { if (e.target === e.currentTarget) { snd.modalClose(); onClose(); } }}
    >
      <div className="blog-modal" onClick={e => e.stopPropagation()}>
        <div className="blog-modal-hero" style={{ background: post.thumbBg }}>
          <span className="blog-modal-emoji">{post.emoji}</span>
          <button
            className="blog-modal-close"
            onClick={() => { snd.modalClose(); onClose(); }}
          >
            ✕
          </button>
        </div>
        <div className="blog-modal-body">
          <span className="blog-modal-tag" style={post.tagStyle}>{post.tag}</span>
          <h2 className="blog-modal-title">{post.title}</h2>
          <div className="blog-modal-meta">
            <span>📅 {post.date}</span>
            <span>⏱ {post.read}</span>
          </div>
          <div
            className="blog-modal-content"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}

export default BlogModal;