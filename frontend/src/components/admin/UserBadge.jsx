// src/assets/components/admin/UserBadge.jsx
import React from 'react';

function UserBadge({ userId, profile, onClick, active }) {
  const isAnon = !userId || userId === 'anonymous';
  const name = profile?.name || (userId ? userId.slice(0, 8) : 'Anonymous');
  const avatar = profile?.avatar;

  return (
    <button
      className={`adm-user-badge ${active ? 'active' : ''} ${isAnon ? 'anon' : ''}`}
      onClick={onClick}
      title={userId}
    >
      {avatar ? (
        <img src={avatar} className="adm-user-avatar-img" alt={name} />
      ) : (
        <span className="adm-user-avatar">
          {isAnon ? '👤' : name.slice(0, 2).toUpperCase()}
        </span>
      )}
      <div className="adm-user-badge-info">
        <span className="adm-user-name">{isAnon ? 'All Users' : name}</span>
        {!isAnon && <span className="adm-user-uuid">{userId?.slice(0, 8)}…</span>}
      </div>
    </button>
  );
}

export default UserBadge;