// src/components/pages/AdminPage/AdminUserSelector.jsx
import React from 'react';
import { shortId } from '@/utils/helpers';

function UserBadge({ userId, profile, active, onClick }) {
  const isAnon = !userId || userId === 'anonymous';
  const name = profile?.name || shortId(userId) || 'Anonymous';
  const avatar = profile?.avatar;
  return (
    <button className={`adm-user-badge ${active ? 'active' : ''} ${isAnon ? 'anon' : ''}`} onClick={onClick} title={userId}>
      {avatar ? <img src={avatar} className="adm-user-avatar-img" alt={name} /> : <span className="adm-user-avatar">{isAnon ? '👤' : name.slice(0,2).toUpperCase()}</span>}
      <div className="adm-user-badge-info"><span className="adm-user-name">{isAnon ? 'All Users' : name}</span>{!isAnon && <span className="adm-user-uuid">{shortId(userId)}…</span>}</div>
    </button>
  );
}

export function AdminUserSelector({ users, userProfiles, activeUser, onSelectUser, userSearch, setUserSearch }) {
  return (
    <div className="adm-users-panel">
      <div className="adm-users-panel-header">
        <div className="adm-users-title">Select a user to see their activity:</div>
        <input className="adm-input adm-user-search" placeholder="🔍 Search by name…" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
      </div>
      <div className="adm-users-list">
        <UserBadge userId="ALL" profile={null} active={activeUser === 'ALL'} onClick={() => onSelectUser('ALL')} />
        {users.filter(uid => {
          const name = userProfiles[uid]?.name || '';
          const search = userSearch.toLowerCase();
          return !search || name.toLowerCase().includes(search) || uid.includes(search);
        }).map(uid => (
          <UserBadge key={uid} userId={uid} profile={userProfiles[uid]} active={activeUser === uid} onClick={() => onSelectUser(uid)} />
        ))}
      </div>
    </div>
  );
}