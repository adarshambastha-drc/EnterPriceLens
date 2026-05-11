import React from 'react';
import useReveal from '../useReveal';

function CapabilitiesSection() {
  const ref = useReveal(0.08);

  return (
    <section className="capabilities-section" id="section-cap">
      <div className="reveal-section-wrap" ref={ref}>
        <span className="section-tag">// capabilities</span>
        <h2 className="section-title">What It <span>Does</span></h2>
        <div className="capabilities-grid">
          <div className="cap-card current-cap reveal-fromleft">
            <span className="cap-tag">✅ Live Now</span>
            <div className="cap-icon">🦊</div>
            <h3>Currently Excels At</h3>
            <p>Highly accurate semantic retrieval for <strong>Animals, Scenery, Furniture, and general Objects</strong>. Sub-10ms Pinecone queries across million-scale vector datasets.</p>
          </div>
          <div className="cap-card future-cap reveal-fromright">
            <span className="cap-tag">✅ Live Now</span>
            <div className="cap-icon">🦾</div>
            <h3>Face Recognition</h3>
            <p>Production-grade identity search using <strong>SCRFD-10GF + ArcFace-R100 + AdaFace IR-50</strong>. 512-D per model stored in split Pinecone indexes, score-fused (0.6×ArcFace + 0.4×AdaFace) at query time — finds the same person across thousands of images.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CapabilitiesSection;