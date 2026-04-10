// src/components/home/components/ArchitecturePipeline.jsx
import React from 'react';
import useReveal from '../useReveal';
import snd from '../utils/sound';
import Arrow from '../utils/Arrow';
import { STEPS_LEFT, STEPS_BRANCH, STEPS_RIGHT } from '../data/pipelineSteps';

function ArchitecturePipeline() {
  const ref = useReveal(0.06);   // ← Added

  return (
    <div className="arch-pipeline reveal-pipeline" ref={ref}>
      {STEPS_LEFT.map((s, i) => (
        <React.Fragment key={s.name}>
          <div className="arch-step pipe-child" style={{ '--pi': i }}>
            <div className={`step-card ${s.color}`} onMouseEnter={() => snd.hover()}>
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
            <div className={`step-card ${s.color}`} onMouseEnter={() => snd.hover()}>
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
            <div className={`step-card ${s.color}`} onMouseEnter={() => snd.hover()}>
              <div className="step-icon">{s.icon}</div>
              <div className="step-name">{s.name}</div>
              <div className="step-sub">{s.sub}</div>
            </div>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

export default ArchitecturePipeline;