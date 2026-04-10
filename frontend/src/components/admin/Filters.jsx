// src/assets/components/admin/Filters.jsx
import React from 'react';
import CustomSelect from './CustomSelect';
import { shortId } from './utils/helpers';

function Filters({
  filter,
  setFilter,
  activeUser,
  setActiveUser,
  userProfiles,
  onClear,
  setPage
}) {
  return (
    <div className="adm-filters">
      {activeUser !== 'ALL' && (
        <div className="adm-active-user-pill">
          👤 {userProfiles[activeUser]?.name || shortId(activeUser) || 'Anonymous'}
          <span className="adm-pill-uuid"> ({shortId(activeUser)}…)</span>
          <button onClick={() => { setActiveUser('ALL'); setPage(0); }}>✕</button>
        </div>
      )}

      <CustomSelect
        value={filter.level}
        onChange={v => { setFilter(f => ({ ...f, level: v })); setPage(0); }}
        options={[
          { value: 'ALL', label: 'All Levels' },
          { value: 'INFO', label: '✅ INFO' },
          { value: 'WARNING', label: '⚠️ WARNING' },
          { value: 'ERROR', label: '❌ ERROR' },
        ]}
      />

      <CustomSelect
        value={filter.mode}
        onChange={v => { setFilter(f => ({ ...f, mode: v })); setPage(0); }}
        options={[
          { value: 'ALL', label: 'All Modes' },
          { value: 'personal', label: '🔑 Personal' },
          { value: 'guest', label: '👤 Guest' },
        ]}
      />

      <input
        className="adm-input"
        placeholder="🔍 Filter by event…"
        value={filter.event}
        onChange={e => { setFilter(f => ({ ...f, event: e.target.value })); setPage(0); }}
      />

      <input
        className="adm-input"
        placeholder="🔑 Search by UUID…"
        value={filter.uuid}
        onChange={e => { setFilter(f => ({ ...f, uuid: e.target.value })); setPage(0); }}
        style={{ fontFamily: 'monospace', fontSize: '12px' }}
      />

      <button className="adm-clear" onClick={onClear}>✕ Clear</button>
    </div>
  );
}

export default Filters;