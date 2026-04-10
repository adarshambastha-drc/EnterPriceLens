// src/components/pages/AdminPage/AdminStats.jsx
import React from 'react';

function StatCard({ icon, label, value, color }) {
  return (
    <div className="adm-stat">
      <div className="adm-stat-icon">{icon}</div>
      <div className="adm-stat-body">
        <div className="adm-stat-value" style={{ color }}>{value ?? '—'}</div>
        <div className="adm-stat-label">{label}</div>
      </div>
    </div>
  );
}

export function AdminStats({ stats }) {
  return (
    <div className="adm-stats">
      <StatCard icon="🔍" label="Searches (24h)" value={stats.searches} color="var(--adm-green)" />
      <StatCard icon="☁️" label="Uploads (24h)" value={stats.uploads} color="var(--adm-blue)" />
      <StatCard icon="👥" label="Active Users" value={stats.users} color="var(--adm-yellow)" />
      <StatCard icon="❌" label="Errors (24h)" value={stats.errors} color="var(--adm-red)" />
      <StatCard icon="🚨" label="Danger Ops" value={stats.dangers} color="var(--adm-red)" />
    </div>
  );
}