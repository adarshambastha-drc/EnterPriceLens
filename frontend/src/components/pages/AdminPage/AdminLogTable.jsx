// src/components/pages/AdminPage/AdminLogTable.jsx
import React from 'react';
import { timeAgo, shortId, getEventIcon } from '@/utils/helpers';

const LEVEL_COLORS = { INFO: '#22c55e', WARNING: '#f59e0b', ERROR: '#ef4444' };

function LogRow({ log, userProfiles, isExpanded, onToggleExpand }) {
  return (
    <React.Fragment>
      <tr className={`adm-row lv-${log.level?.toLowerCase()} ${isExpanded ? 'adm-row-open' : ''}`} onClick={onToggleExpand}>
        <td className="adm-col-time" title={new Date(log.created_at).toLocaleString()}>{timeAgo(log.created_at)}</td>
        <td><span className="adm-level" style={{ color: LEVEL_COLORS[log.level] || '#888', borderColor: LEVEL_COLORS[log.level] || '#888' }}>{log.level}</span></td>
        <td className="adm-col-event"><span className="adm-event-icon">{getEventIcon(log.event)}</span><span className="adm-event-name">{log.event}</span></td>
        <td className="adm-col-user">
          {log.user_id === 'anonymous' ? <span className="adm-anon">anon</span> : (
            <div className="adm-user-cell" title={log.user_id}>
              {userProfiles[log.user_id]?.avatar ? <img src={userProfiles[log.user_id].avatar} className="adm-cell-avatar" alt="" /> : <span className="adm-cell-initials">{(userProfiles[log.user_id]?.name || 'U').slice(0,2).toUpperCase()}</span>}
              <div className="adm-cell-info"><span className="adm-cell-name">{userProfiles[log.user_id]?.name || shortId(log.user_id)}</span><span className="adm-cell-uuid">{shortId(log.user_id)}…</span></div>
            </div>
          )}
        </td>
        <td className="adm-col-ip">{log.ip || '—'}</td>
        <td>{log.mode ? <span className={`adm-mode adm-mode-${log.mode}`}>{log.mode}</span> : '—'}</td>
        <td className="adm-col-ms">{log.duration_ms != null ? <span className={log.duration_ms > 5000 ? 'adm-slow' : ''}>{log.duration_ms}</span> : '—'}</td>
        <td className="adm-col-arrow">{isExpanded ? '▲' : '▼'}</td>
      </tr>
    </React.Fragment>
  );
}

export function AdminLogTable({ logs, userProfiles, expandedId, setExpandedId }) {
  return (
    <table className="adm-table">
      <thead><tr><th>Time</th><th>Level</th><th>Event</th><th>User</th><th>IP</th><th>Mode</th><th>ms</th><th></th></tr></thead>
      <tbody>
        {logs.map(log => (
          <React.Fragment key={log.id}>
            <LogRow log={log} userProfiles={userProfiles} isExpanded={expandedId === log.id} onToggleExpand={() => setExpandedId(expandedId === log.id ? null : log.id)} />
            {expandedId === log.id && (
              <tr className="adm-detail-tr"><td colSpan={8}><div className="adm-detail">{log.error && <div className="adm-detail-error"><strong>Error:</strong> {log.error}</div>}<div className="adm-detail-grid"><div className="adm-detail-meta"><div><span>ID</span><strong>{log.id}</strong></div><div><span>Time</span><strong>{new Date(log.created_at).toLocaleString()}</strong></div><div><span>User</span><strong>{log.user_id}</strong></div><div><span>IP</span><strong>{log.ip || '—'}</strong></div><div><span>Mode</span><strong>{log.mode || '—'}</strong></div><div><span>Page</span><strong>{log.page || '—'}</strong></div>{log.duration_ms != null && <div><span>Duration</span><strong>{log.duration_ms}ms</strong></div>}</div><pre className="adm-detail-json">{JSON.stringify(log.data, null, 2)}</pre></div></div></td></tr>
            )}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  );
}