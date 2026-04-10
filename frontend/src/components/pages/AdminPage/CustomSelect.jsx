// src/components/pages/AdminPage/CustomSelect.jsx
import React, { useState, useRef, useEffect } from 'react';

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
            <button key={opt.value} className={`adm-custom-select-option ${opt.value === value ? 'active' : ''}`} onClick={() => { onChange(opt.value); setOpen(false); }} type="button">
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}