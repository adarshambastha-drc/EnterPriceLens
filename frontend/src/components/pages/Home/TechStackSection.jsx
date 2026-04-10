// src/components/pages/Home/TechStackSection.jsx
import React from 'react';
import { TECH_STACK } from '@/utils/constants';
import { useSound } from '@/hooks/useSound';

export function TechStackSection({ techRef }) {
  const { snd } = useSound();
  const logoMap = {
    react: <img key="r" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" />,
    fastapi: <img key="f" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" alt="FastAPI" />,
    pytorch: <img key="p" src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg" alt="PyTorch" />,
    cloudinary: <span key="c" style={{ fontSize: '1.8rem' }}>☁️</span>,
    pinecone: <span key="pc" className="text-logo">🌲 PC</span>,
  };
  const getLogos = (logos) => logos.map(l => logoMap[l] || l);

  return (
    <div className="reveal-section-wrap" ref={techRef}>
      <span className="section-tag">// the stack</span>
      <h2 className="section-title">Powered <span>By</span></h2>
      <div className="tech-grid">
        {TECH_STACK.map((c, i) => (
          <div className="tech-card reveal-popcard" style={{ '--ci': i }} key={c.name} onMouseEnter={() => snd('hover')}>
            <div className="tech-logos">{getLogos(c.logos)}</div>
            <h3>{c.name}</h3>
            <p>{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}