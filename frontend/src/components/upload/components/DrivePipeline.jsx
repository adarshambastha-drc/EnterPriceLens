// src/features/upload/components/DrivePipeline.jsx
import React from 'react';

export default function DrivePipeline({ p }) {
  if (!p || !p.total) return null;
  const pct = Math.round((p.downloaded / p.total) * 100);
  const stages = [
    { label: 'Drive', color: '#2a84ff', val: p.total },
    { label: 'Download', color: '#2a84ff', val: p.downloaded },
    { label: 'Size check', color: '#c9f63c', val: p.valid + p.skipped },
    { label: 'Valid', color: '#28e89e', val: p.valid },
  ];

  return (
    <div style={{ margin:'12px 0', padding:'16px', background:'var(--surface)', border:'1.5px solid var(--border)', borderRadius:'var(--radius-lg)', boxShadow:'3px 3px 0 var(--shadow-soft)' }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'10px' }}>
        <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.68rem', color:'var(--ink-ghost)', letterSpacing:'1px', textTransform:'uppercase' }}>// importing from drive</span>
        <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.72rem', color:'var(--lime-dim)', fontWeight:700 }}>
          {p.downloaded}/{p.total} · {p.skipped > 0 ? p.skipped + ' skipped' : 'checking sizes'}
        </span>
      </div>
      <div style={{ height:'4px', background:'var(--border)', borderRadius:'2px', overflow:'hidden', marginBottom:'12px' }}>
        <div style={{ height:'100%', borderRadius:'2px', background:'var(--lime)', width: pct + '%', transition:'width 0.3s ease' }} />
      </div>
      <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
        {stages.map((s, i) => (
          <div key={i} style={{ padding:'3px 10px', borderRadius:'20px', background:'var(--surface-2)', border:'1.5px solid ' + (s.val > 0 ? s.color : 'var(--border)'), fontFamily:'var(--font-mono)', fontSize:'0.68rem', color: s.val > 0 ? s.color : 'var(--ink-ghost)', fontWeight: s.val > 0 ? 700 : 400, transition:'all 0.3s' }}>
            {s.label}: {s.val}
          </div>
        ))}
        {p.skipped > 0 && (
          <div style={{ padding:'3px 10px', borderRadius:'20px', background:'rgba(255,85,51,0.08)', border:'1.5px solid var(--coral)', fontFamily:'var(--font-mono)', fontSize:'0.68rem', color:'var(--coral)', fontWeight:700 }}>
            skipped: {p.skipped}
          </div>
        )}
      </div>
    </div>
  );
}