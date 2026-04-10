// src/assets/components/admin/UsersPanel.jsx
import React from 'react';
import UserBadge from './UserBadge';

function UsersPanel({
  users,
  userProfiles,
  userSearch,
  setUserSearch,
  activeUser,
  setActiveUser,
  setPage,
  setView
}) {
  return (
    <div className="adm-users-panel">
      <div className="adm-users-panel-header">
        <div className="adm-users-title">Select a user to see their activity:</div>
        <input
          className="adm-input adm-user-search"
          placeholder="🔍 Search by name…"
          value={userSearch}
          onChange={e => setUserSearch(e.target.value)}
        />
      </div>
      <div className="adm-users-list">
        <UserBadge
          userId="ALL"
          profile={null}
          active={activeUser === 'ALL'}
          onClick={() => { setActiveUser('ALL'); setPage(0); }}
        />
        {users
          .filter(uid => {
            const name = userProfiles[uid]?.name || '';
            const search = userSearch.toLowerCase();
            return !search || name.toLowerCase().includes(search) || uid.includes(search);
          })
          .map(uid => (
            <UserBadge
              key={uid}
              userId={uid}
              profile={userProfiles[uid]}
              active={activeUser === uid}
              onClick={() => { setActiveUser(uid); setPage(0); setView('logs'); }}
            />
          ))}
      </div>
    </div>
  );
}

export default UsersPanel;