// src/assets/components/admin/StatCard.jsx
import React from 'react';

function StatCard({ icon, label, value, color, trend }) {
  return (
    <div className="adm-stat">
      <div className="adm-stat-icon">{icon}</div>
      <div className="adm-stat-body">
        <div className="adm-stat-value" style={{ color }}>{value ?? '—'}</div>
        <div className="adm-stat-label">{label}</div>
      </div>
      {trend != null && (
        <div className={`adm-stat-trend ${trend >= 0 ? 'up' : 'down'}`}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
        </div>
      )}
    </div>
  );
}

export default StatCard;