// src/components/pages/Home/ArchitecturePipeline.jsx
import React from 'react';
import { STEPS_LEFT, STEPS_BRANCH, STEPS_RIGHT } from '@/utils/constants';
import { useSound } from '@/hooks/useSound';

const Arrow = () => (
  <svg viewBox="0 0 28 18" fill="none">
    <path d="M0 9H24M24 9L17 2M24 9L17 16" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="arrow-path"/>
  </svg>
);

export function ArchitecturePipeline({ titleRef, pipelineRef }) {
  const { snd } = useSound();
  return (
    <>
      <div className="reveal-slideup" ref={titleRef}>
        <span className="section-tag">// how it works</span>
        <h2 className="section-title">The Pipeline, <span>Visualised</span></h2>
      </div>
      <div className="arch-pipeline reveal-pipeline" ref={pipelineRef}>
        {STEPS_LEFT.map((s, i) => (
          <React.Fragment key={s.name}>
            <div className="arch-step pipe-child" style={{ '--pi': i }}>
              <div className={`step-card ${s.color}`} onMouseEnter={() => snd('hover')}>
                <div className="step-icon">{s.icon}</div>
                <div className="step-name">{s.name}</div>
                <div className="step-sub">{s.sub}</div>
              </div>
            </div>
            <div className="arch-arrow pipe-child" style={{ '--pi': i + 0.6 }}><Arrow /></div>
          </React.Fragment>
        ))}
        <div className="arch-branches pipe-child" style={{ '--pi': 3 }}>
          {STEPS_BRANCH.map(s => (
            <div className="arch-branch" key={s.name}>
              <div className={`step-card ${s.color}`} onMouseEnter={() => snd('hover')}>
                <div className="step-icon">{s.icon}</div>
                <div className="step-name">{s.name}</div>
                <div className="step-sub">{s.sub}</div>
              </div>
              <div className="arch-arrow"><Arrow /></div>
            </div>
          ))}
        </div>
        <div className="arch-merge pipe-child" style={{ '--pi': 4 }}><div className="merge-dot" /></div>
        <div className="arch-arrow pipe-child" style={{ '--pi': 4.5 }}><Arrow /></div>
        {STEPS_RIGHT.map((s, i) => (
          <React.Fragment key={s.name}>
            {i > 0 && <div className="arch-arrow pipe-child" style={{ '--pi': 5 + i - 0.4 }}><Arrow /></div>}
            <div className="arch-step pipe-child" style={{ '--pi': 5 + i }}>
              <div className={`step-card ${s.color}`} onMouseEnter={() => snd('hover')}>
                <div className="step-icon">{s.icon}</div>
                <div className="step-name">{s.name}</div>
                <div className="step-sub">{s.sub}</div>
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
    </>
  );
}