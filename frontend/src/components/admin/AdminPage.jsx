// src/features/admin/AdminPage.jsx
import React from 'react';
import { useAdmin } from './hooks/useAdmin';
import { StatCard } from './components/SharedUI';
import AdminFilters from './components/AdminFilters';
import UsersPanel from './components/UsersPanel';
import LogsTable from './components/LogsTable';

// 👇 Your untouched CSS
import './AdminPage.css';

export default function AdminPage({ session }) {
  const { state, actions } = useAdmin({ session });

  if (state.isAdmin === null) return <div className="adm-loading-screen"><div className="adm-spinner" /><span>Checking access…</span></div>;

  if (!state.isAdmin) return (
    <div className="adm-denied"><div className="adm-denied-icon">🔒</div><h2>Access Denied</h2><p>This area is restricted to administrators.</p></div>
  );

  return (
    <div className="adm-page page-fade">
      <div className="adm-header">
        <div>
          <div className="adm-eyebrow">// system observability</div>
          <h1 className="adm-title">Admin <span>Dashboard</span></h1>
          <p className="adm-sub">All user activity across Enterprise Lens</p>
        </div>
        <div className="adm-header-actions">
          <button className={`adm-btn ${state.autoRefresh ? 'adm-btn-live' : ''}`} onClick={() => actions.setAutoRefresh(r => !r)}>
            <span className={state.autoRefresh ? 'adm-spin' : ''}>⟳</span>{state.autoRefresh ? ' Live' : ' Auto'}
          </button>
          <button className="adm-btn" onClick={() => { actions.fetchLogs(); actions.fetchStats(); actions.fetchUsers(); }}>🔄 Refresh</button>
        </div>
      </div>

      <div className="adm-stats">
        <StatCard icon="🔍" label="Searches (24h)"  value={state.stats.searches} color="var(--adm-green)" />
        <StatCard icon="☁️" label="Uploads (24h)"   value={state.stats.uploads}  color="var(--adm-blue)"  />
        <StatCard icon="👥" label="Active Users"    value={state.stats.users}    color="var(--adm-yellow)" />
        <StatCard icon="❌" label="Errors (24h)"    value={state.stats.errors}   color="var(--adm-red)"   />
        <StatCard icon="🚨" label="Danger Ops"      value={state.stats.dangers}  color="var(--adm-red)"   />
      </div>

      <div className="adm-view-toggle">
        <button className={`adm-view-btn ${state.view === 'logs'  ? 'active' : ''}`} onClick={() => actions.setView('logs')}>📋 All Logs</button>
        <button className={`adm-view-btn ${state.view === 'users' ? 'active' : ''}`} onClick={() => actions.setView('users')}>👥 By User</button>
      </div>

      <UsersPanel state={state} actions={actions} />
      <AdminFilters state={state} actions={actions} />
      
      {state.error && <div className="adm-error">❌ {state.error}<span> — Check that SQL migration ran and RLS policies allow service_role to SELECT.</span></div>}

      <div className="adm-table-card">
        <LogsTable state={state} actions={actions} />
      </div>
    </div>
  );
}