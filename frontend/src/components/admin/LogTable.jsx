// src/assets/components/admin/LogTable.jsx
import React from 'react';
import LogRow from './LogRow';

function LogTable({ logs, loading, expanded, onToggleExpand, userProfiles }) {
  if (loading) {
    return (
      <div className="adm-table-card">
        <div className="adm-loading">
          <div className="adm-spinner" />
          <span>Loading logs…</span>
        </div>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="adm-table-card">
        <div className="adm-empty">
          <div className="adm-empty-icon">📭</div>
          <div className="adm-empty-title">No logs found</div>
          <div className="adm-empty-sub">
            Try clearing filters or doing a search/upload on your app first!
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-table-card">
      <table className="adm-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Level</th>
            <th>Event</th>
            <th>User</th>
            <th>IP</th>
            <th>Mode</th>
            <th>ms</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {logs.map(log => {
            const isExpanded = expanded === log.id;
            return (
              <LogRow
                key={log.id}
                log={log}
                isExpanded={isExpanded}
                onToggle={() => onToggleExpand(log.id)}
                userProfiles={userProfiles}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default LogTable;