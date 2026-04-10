// src/features/admin/components/SharedUI.jsx
import React, { useState, useRef, useEffect } from 'react';
import { shortId } from '../utils/formatters';

export function CustomSelect({ value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find(o => o.value === value) || options[0];

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="adm-custom-select" ref={ref}>
      <button className="adm-custom-select-btn" onClick={() => setOpen(o => !o)} type="button">
        <span>{selected.label}</span><span className="adm-custom-select-arrow">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="adm-custom-select-dropdown">
          {options.map(opt => (
            <button key={opt.value} className={`adm-custom-select-option ${opt.value === value ? 'active' : ''}`}
              onClick={() => { onChange(opt.value); setOpen(false); }} type="button">
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function StatCard({ icon, label, value, color, trend }) {
  return (
    <div className="adm-stat">
      <div className="adm-stat-icon">{icon}</div>
      <div className="adm-stat-body">
        <div className="adm-stat-value" style={{ color }}>{value ?? '—'}</div>
        <div className="adm-stat-label">{label}</div>
      </div>
      {trend != null && <div className={`adm-stat-trend ${trend >= 0 ? 'up' : 'down'}`}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%</div>}
    </div>
  );
}

export function UserBadge({ userId, profile, onClick, active }) {
  const isAnon = !userId || userId === 'anonymous';
  const name   = profile?.name || shortId(userId) || 'Anonymous';
  const avatar = profile?.avatar;
  return (
    <button className={`adm-user-badge ${active ? 'active' : ''} ${isAnon ? 'anon' : ''}`} onClick={onClick} title={userId}>
      {avatar ? <img src={avatar} className="adm-user-avatar-img" alt={name} /> : <span className="adm-user-avatar">{isAnon ? '👤' : name.slice(0,2).toUpperCase()}</span>}
      <div className="adm-user-badge-info">
        <span className="adm-user-name">{isAnon ? 'All Users' : name}</span>
        {!isAnon && <span className="adm-user-uuid">{shortId(userId)}…</span>}
      </div>
    </button>
  );
}