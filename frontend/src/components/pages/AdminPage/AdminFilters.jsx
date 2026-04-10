// src/components/pages/AdminPage/AdminFilters.jsx
import React from 'react';
import { CustomSelect } from './CustomSelect';
import { shortId } from '@/utils/helpers';

export function AdminFilters({ filter, setFilter, activeUser, userProfiles, onClearFilters, onSetActiveUser }) {
  return (
    <div className="adm-filters">
      {activeUser !== 'ALL' && (
        <div className="adm-active-user-pill">
          👤 {userProfiles[activeUser]?.name || shortId(activeUser) || 'Anonymous'}
          <span className="adm-pill-uuid"> ({shortId(activeUser)}…)</span>
          <button onClick={() => onSetActiveUser('ALL')}>✕</button>
        </div>
      )}
      <CustomSelect value={filter.level} onChange={v => setFilter(f => ({...f, level: v}))} options={[{ value: 'ALL', label: 'All Levels' }, { value: 'INFO', label: '✅ INFO' }, { value: 'WARNING', label: '⚠️ WARNING' }, { value: 'ERROR', label: '❌ ERROR' }]} />
      <CustomSelect value={filter.mode} onChange={v => setFilter(f => ({...f, mode: v}))} options={[{ value: 'ALL', label: 'All Modes' }, { value: 'personal', label: '🔑 Personal' }, { value: 'guest', label: '👤 Guest' }]} />
      <input className="adm-input" placeholder="🔍 Filter by event…" value={filter.event} onChange={e => setFilter(f => ({...f, event: e.target.value}))} />
      <input className="adm-input" placeholder="🔑 Search by UUID…" value={filter.uuid} onChange={e => setFilter(f => ({...f, uuid: e.target.value}))} style={{fontFamily:'monospace', fontSize:'12px'}} />
      <button className="adm-clear" onClick={onClearFilters}>✕ Clear</button>
    </div>
  );
}