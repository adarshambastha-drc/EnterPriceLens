// src/components/home/components/Footer.jsx
import React from 'react';
import useReveal from '../useReveal';

function Footer() {
  const ref = useReveal(0.04);   // ← Added

  return (
    <footer className="app-footer reveal-slideup" ref={ref}>
      <div className="footer-left">
        <span className="footer-mascot">🦦</span>
        <p className="footer-text">
          With the Grace of <span className="author-name">Guru, Gopal &amp; Gauranga</span>
          <br />Designed &amp; Engineered by <span className="author-name">Adarsh</span>
        </p>
      </div>
      <span className="footer-right">Enterprise Lens · v2.0 · 2026</span>
    </footer>
  );
}

export default Footer;