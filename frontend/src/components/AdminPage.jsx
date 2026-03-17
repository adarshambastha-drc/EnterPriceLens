// src/components/AdminPage.jsx
// Enterprise Lens — Admin Log Viewer
// Only visible to: adarsh.ambastha@gmail.com (hardcoded admin check)

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import './AdminPage.css';

// Admin check via Supabase — no env vars needed

const LEVEL_COLORS = {
  INFO:    '#3ecf8e',
  WARNING: '#f59e0b',
  ERROR:   '#ef4444',
};

const EVENT_ICONS = {
  'upload':   '☁️',
  'search':   '🔍',
  'settings': '⚙️',
  'danger':   '⚠️',
  'frontend': '🌐',
  'server':   '🖥️',
  'explorer': '📂',
  'categories':'📋',
};

function getEventIcon(event) {
  for (const [key, icon] of Object.entries(EVENT_ICONS)) {
    if (event?.startsWith(key)) return icon;
  }
  return '📌';
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

function StatCard({ label, value, color, sub }) {
  return (
    <div className="admin-stat-card">
      <div className="admin-stat-value" style={{ color }}>{value}</div>
      <div className="admin-stat-label">{label}</div>
      {sub && <div className="admin-stat-sub">{sub}</div>}
    </div>
  );
}

export default function AdminPage({ session }) {
  const [logs,        setLogs]        = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [filter,      setFilter]      = useState({ level: 'ALL', event: '', user_id: '', mode: 'ALL' });
  const [expanded,    setExpanded]    = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [stats,       setStats]       = useState({});
  const [page,        setPage]        = useState(0);
  const PAGE_SIZE = 50;

  // Admin guard
  const [isAdmin, setIsAdmin] = useState(false);

  // Check admin status from Supabase user_settings table
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('user_settings')
      .select('is_admin')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data }) => {
        if (data?.is_admin) setIsAdmin(true);
      });
  }, [session]);

  const fetchLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      let query = supabase
        .from('app_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (filter.level !== 'ALL') query = query.eq('level', filter.level);
      if (filter.mode  !== 'ALL') query = query.eq('mode',  filter.mode);
      if (filter.event)           query = query.ilike('event', `%${filter.event}%`);
      if (filter.user_id)         query = query.ilike('user_id', `%${filter.user_id}%`);

      const { data, error: err } = await query;
      if (err) throw err;
      setLogs(data || []);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [isAdmin, filter, page]);

  const fetchStats = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const since24h = new Date(Date.now() - 86400000).toISOString();
      const [searches, uploads, errors, users] = await Promise.all([
        supabase.from('app_logs').select('id', { count: 'exact', head: true })
          .eq('event', 'search.complete').gte('created_at', since24h),
        supabase.from('app_logs').select('id', { count: 'exact', head: true })
          .eq('event', 'upload.complete').gte('created_at', since24h),
        supabase.from('app_logs').select('id', { count: 'exact', head: true })
          .eq('level', 'ERROR').gte('created_at', since24h),
        supabase.from('app_logs').select('user_id')
          .neq('user_id', 'anonymous').gte('created_at', since24h),
      ]);
      const uniqueUsers = new Set((users.data || []).map(r => r.user_id)).size;
      setStats({
        searches: searches.count || 0,
        uploads:  uploads.count  || 0,
        errors:   errors.count   || 0,
        users:    uniqueUsers,
      });
    } catch (e) {
      console.warn('Stats fetch failed:', e.message);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [fetchLogs, fetchStats]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => { fetchLogs(); fetchStats(); }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchLogs, fetchStats]);

  if (!isAdmin) {
    return (
      <div className="admin-denied">
        <div className="admin-denied-icon">🔒</div>
        <h2>Access Denied</h2>
        <p>This page is restricted to administrators only.</p>
      </div>
    );
  }

  return (
    <div className="admin-page page-fade">
      <div className="admin-bg-grid" aria-hidden="true" />

      {/* Header */}
      <div className="admin-header">
        <div className="admin-header-left">
          <span className="admin-eyebrow">// system observability</span>
          <h1 className="admin-title">Log <span>Viewer</span></h1>
          <p className="admin-subtitle">Real-time activity across Enterprise Lens</p>
        </div>
        <div className="admin-header-right">
          <button
            className={`admin-refresh-btn ${autoRefresh ? 'active' : ''}`}
            onClick={() => setAutoRefresh(r => !r)}
          >
            <span className={autoRefresh ? 'spin' : ''}>⟳</span>
            {autoRefresh ? 'Live' : 'Auto Refresh'}
          </button>
          <button className="admin-refresh-btn" onClick={() => { fetchLogs(); fetchStats(); }}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="admin-stats-row">
        <StatCard label="Searches (24h)"  value={stats.searches ?? '—'} color="#3ecf8e" />
        <StatCard label="Uploads (24h)"   value={stats.uploads  ?? '—'} color="#60a5fa" />
        <StatCard label="Errors (24h)"    value={stats.errors   ?? '—'} color="#ef4444" />
        <StatCard label="Unique Users"    value={stats.users    ?? '—'} color="#f59e0b" sub="last 24h" />
      </div>

      {/* Filters */}
      <div className="admin-filters">
        <select className="admin-select"
          value={filter.level}
          onChange={e => { setFilter(f => ({...f, level: e.target.value})); setPage(0); }}>
          <option value="ALL">All Levels</option>
          <option value="INFO">INFO</option>
          <option value="WARNING">WARNING</option>
          <option value="ERROR">ERROR</option>
        </select>

        <select className="admin-select"
          value={filter.mode}
          onChange={e => { setFilter(f => ({...f, mode: e.target.value})); setPage(0); }}>
          <option value="ALL">All Modes</option>
          <option value="personal">Personal</option>
          <option value="guest">Guest</option>
        </select>

        <input className="admin-input" placeholder="🔍 Filter by event..." value={filter.event}
          onChange={e => { setFilter(f => ({...f, event: e.target.value})); setPage(0); }} />

        <input className="admin-input" placeholder="👤 Filter by user ID..." value={filter.user_id}
          onChange={e => { setFilter(f => ({...f, user_id: e.target.value})); setPage(0); }} />

        <button className="admin-clear-btn"
          onClick={() => { setFilter({ level: 'ALL', event: '', user_id: '', mode: 'ALL' }); setPage(0); }}>
          ✕ Clear
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="admin-error">
          ❌ {error} — Make sure you ran the SQL migration and SUPABASE_SERVICE_KEY is set in HF secrets.
        </div>
      )}

      {/* Log Table */}
      <div className="admin-table-wrap">
        {loading ? (
          <div className="admin-loading">
            <div className="admin-spinner" />
            <span>Loading logs...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="admin-empty">
            <div className="admin-empty-icon">📭</div>
            <p>No logs found for this filter.</p>
            <p className="admin-empty-sub">Try doing a search or upload on your app first!</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Level</th>
                <th>Event</th>
                <th>User</th>
                <th>IP</th>
                <th>Mode</th>
                <th>Duration</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <React.Fragment key={log.id}>
                  <tr
                    className={`admin-row ${expanded === log.id ? 'expanded' : ''} level-${log.level?.toLowerCase()}`}
                    onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                  >
                    <td className="admin-td-time" title={log.created_at}>
                      {timeAgo(log.created_at)}
                    </td>
                    <td>
                      <span className="admin-level-badge"
                        style={{ color: LEVEL_COLORS[log.level] || '#aaa',
                                 borderColor: LEVEL_COLORS[log.level] || '#aaa' }}>
                        {log.level}
                      </span>
                    </td>
                    <td className="admin-td-event">
                      <span className="admin-event-icon">{getEventIcon(log.event)}</span>
                      {log.event}
                    </td>
                    <td className="admin-td-user" title={log.user_id}>
                      {log.user_id === 'anonymous'
                        ? <span className="admin-anon">anon</span>
                        : <span className="admin-uid">{log.user_id?.slice(0, 8)}…</span>}
                    </td>
                    <td className="admin-td-ip">{log.ip || '—'}</td>
                    <td>
                      {log.mode && (
                        <span className={`admin-mode-badge ${log.mode}`}>{log.mode}</span>
                      )}
                    </td>
                    <td className="admin-td-duration">
                      {log.duration_ms != null
                        ? <span className={log.duration_ms > 5000 ? 'slow' : ''}>{log.duration_ms}ms</span>
                        : '—'}
                    </td>
                    <td className="admin-td-expand">
                      {expanded === log.id ? '▲' : '▼'}
                    </td>
                  </tr>

                  {/* Expanded detail row */}
                  {expanded === log.id && (
                    <tr className="admin-detail-row">
                      <td colSpan={8}>
                        <div className="admin-detail-wrap">
                          {log.error && (
                            <div className="admin-detail-error">
                              <span className="admin-detail-label">Error:</span> {log.error}
                            </div>
                          )}
                          <pre className="admin-detail-json">
                            {JSON.stringify(log.data, null, 2)}
                          </pre>
                          <div className="admin-detail-meta">
                            <span>ID: {log.id}</span>
                            <span>Full timestamp: {new Date(log.created_at).toLocaleString()}</span>
                            {log.user_id !== 'anonymous' && <span>Full user_id: {log.user_id}</span>}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!loading && logs.length > 0 && (
        <div className="admin-pagination">
          <button className="admin-page-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
            ← Prev
          </button>
          <span className="admin-page-info">Page {page + 1}</span>
          <button className="admin-page-btn" disabled={logs.length < PAGE_SIZE} onClick={() => setPage(p => p + 1)}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}