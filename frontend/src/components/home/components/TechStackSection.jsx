// src/components/home/components/TechStackSection.jsx
import React from 'react';
import useReveal from '../useReveal';
import snd from '../utils/sound';

function TechStackSection() {
  const ref = useReveal(0.08);   // ← Added

  const techItems = [
    {
      logos: [
        <img key="r" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" />,
        <img key="f" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" alt="FastAPI" />,
      ],
      name: 'FastAPI & React',
      desc: 'Async Python backend paired with a snappy React SPA frontend.',
    },
    {
      logos: [<img key="p" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg" alt="PyTorch" />],
      name: 'PyTorch + InsightFace',
      desc: 'ArcFace-R100 + AdaFace IR-50 fused 1024-D face vectors. SigLIP + DINOv2 1536-D object vectors.',
    },
    {
      logos: [<span key="c" style={{ fontSize: '1.8rem' }}>☁️</span>],
      name: 'Cloudinary',
      desc: 'Blazing-fast image CDN, auto-format transformations, and storage at scale.',
    },
    {
      logos: [<span key="pc" className="text-logo">🌲 PC</span>],
      name: 'Pinecone',
      desc: 'Managed vector DB — separate indexes for face (1024-D) and object (1536-D) vectors.',
    },
  ];

  return (
    <section className="tech-stack-section" id="section-tech">
      <div className="reveal-section-wrap" ref={ref}>
        <span className="section-tag">// the stack</span>
        <h2 className="section-title">Powered <span>By</span></h2>
        <div className="tech-grid">
          {techItems.map((c, i) => (
            <div className="tech-card reveal-popcard" style={{ '--ci': i }} key={c.name} onMouseEnter={() => snd.hover()}>
              <div className="tech-logos">{c.logos}</div>
              <h3>{c.name}</h3>
              <p>{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TechStackSection;