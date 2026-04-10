// src/features/admin/components/UsersPanel.jsx
import React from 'react';
import { UserBadge } from './SharedUI';

export default function UsersPanel({ state, actions }) {
  if (state.view !== 'users') return null;

  return (
    <div className="adm-users-panel">
      <div className="adm-users-panel-header">
        <div className="adm-users-title">Select a user to see their activity:</div>
        <input className="adm-input adm-user-search" placeholder="🔍 Search by name…"
          value={state.userSearch} onChange={e => actions.setUserSearch(e.target.value)} />
      </div>
      <div className="adm-users-list">
        <UserBadge userId="ALL" profile={null} active={state.activeUser === 'ALL'}
          onClick={() => { actions.setActiveUser('ALL'); actions.setPage(0); }} />
        {state.users
          .filter(uid => {
            const name = state.userProfiles[uid]?.name || '';
            const search = state.userSearch.toLowerCase();
            return !search || name.toLowerCase().includes(search) || uid.includes(search);
          })
          .map(uid => (
            <UserBadge key={uid} userId={uid} profile={state.userProfiles[uid]}
              active={state.activeUser === uid}
              onClick={() => { actions.setActiveUser(uid); actions.setPage(0); actions.setView('logs'); }} />
          ))
        }
      </div>
    </div>
  );
}