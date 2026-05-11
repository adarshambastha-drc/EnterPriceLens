// src/components/home/components/SocialSection.jsx
import React from 'react';
import useReveal from '../useReveal';
import snd from '../utils/sound';
import { SOCIALS } from '../data/socials';

function SocialSection() {
  const ref = useReveal(0.08);   // ← Added

  return (
    <section className="social-section" id="section-social">
      <div className="reveal-scale" ref={ref}>
        <div className="social-inner">
          <div className="social-left">
            <span className="social-eyebrow">// the builder</span>
            <h2 className="social-title">Building <em>AI</em><br />that actually<br />ships 🚀</h2>
            <p className="social-desc">
              AI Engineer with a foundation in <strong>Data Science</strong> (Masters) and
              <strong> Computer Science</strong> (Bachelors), focused on shipping
              production-ready machine learning systems.
            </p>
            <p className="social-desc" style={{ marginTop: '12px' }}>
              Currently building intelligent vision systems at <strong>DRC Systems</strong>.
              Passionate about <strong>practical AI</strong> — vector search, computer vision,
              and making complex models accessible to everyone. 🐧
            </p>
          </div>
          <div className="social-right">
            <div className="social-grid">
              {SOCIALS.map((s, i) => (
                <a
                  key={s.cls}
                  className={`social-card ${s.cls} reveal-socialcard`}
                  style={{ '--si': i }}
                  href={s.href}
                  onMouseEnter={() => snd.hover()}
                  onClick={() => snd.click()}
                >
                  <span className="social-icon">{s.icon}</span>
                  <div>
                    <span className="social-platform">{s.platform}</span>
                    <span className="social-handle">{s.handle}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SocialSection;