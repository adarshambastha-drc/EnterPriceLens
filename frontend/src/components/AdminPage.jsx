// src/components/AdminPage.jsx
// Enterprise Lens — Admin Log Viewer
// Access controlled via Supabase user_settings.is_admin column

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import './AdminPage.css';

// Custom dropdown — works perfectly in both light and dark mode
function CustomSelect({ value, onChange, options }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  const selected = options.find(o => o.value === value) || options[0];

  React.useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="adm-custom-select" ref={ref}>
      <button className="adm-custom-select-btn" onClick={() => setOpen(o => !o)} type="button">
        <span>{selected.label}</span>
        <span className="adm-custom-select-arrow">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="adm-custom-select-dropdown">
          {options.map(opt => (
            <button key={opt.value}
              className={`adm-custom-select-option ${opt.value === value ? 'active' : ''}`}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              type="button">
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}



const LEVEL_COLORS = { INFO: '#22c55e', WARNING: '#f59e0b', ERROR: '#ef4444' };

const EVENT_ICONS = {
  'upload':    '☁️',
  'search':    '🔍',
  'settings':  '⚙️',
  'danger':    '🚨',
  'frontend':  '🌐',
  'server':    '🖥️',
  'explorer':  '📂',
  'categories':'📋',
};

function getEventIcon(e) {
  for (const [k, v] of Object.entries(EVENT_ICONS)) {
    if (e?.startsWith(k)) return v;
  }
  return '📌';
}

function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60)   return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return new Date(d).toLocaleDateString();
}

function getUserName(profiles, userId) {
  if (!userId || userId === 'anonymous') return null;
  return profiles[userId]?.name || null;
}

function getUserAvatar(profiles, userId) {
  if (!userId || userId === 'anonymous') return null;
  return profiles[userId]?.avatar || null;
}

function shortId(id) {
  if (!id || id === 'anonymous') return null;
  return id.slice(0, 8);
}

// ── Stat Card ──────────────────────────────────────────────────────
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

// ── User Badge ─────────────────────────────────────────────────────
function UserBadge({ userId, profile, onClick, active }) {
  const isAnon = !userId || userId === 'anonymous';
  const name   = profile?.name || shortId(userId) || 'Anonymous';
  const avatar = profile?.avatar;
  return (
    <button
      className={`adm-user-badge ${active ? 'active' : ''} ${isAnon ? 'anon' : ''}`}
      onClick={onClick}
      title={userId}
    >
      {avatar
        ? <img src={avatar} className="adm-user-avatar-img" alt={name} />
        : <span className="adm-user-avatar">{isAnon ? '👤' : name.slice(0,2).toUpperCase()}</span>
      }
      <div className="adm-user-badge-info">
        <span className="adm-user-name">{isAnon ? 'All Users' : name}</span>
        {!isAnon && <span className="adm-user-uuid">{shortId(userId)}…</span>}
      </div>
    </button>
  );
}

export default function AdminPage({ session }) {
  const [isAdmin,      setIsAdmin]      = useState(null); // null=loading
  const [logs,         setLogs]         = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [stats,        setStats]        = useState({});
  const [users,        setUsers]        = useState([]); // distinct user IDs
  const [userProfiles, setUserProfiles] = useState({}); // user_id → {name, avatar}
  const [activeUser,   setActiveUser]   = useState('ALL');
  const [userSearch,   setUserSearch]   = useState(''); // text search in user dropdown
  const [filter,       setFilter]       = useState({ level: 'ALL', event: '', mode: 'ALL', uuid: '' });
  const [expanded,     setExpanded]     = useState(null);
  const [autoRefresh,  setAutoRefresh]  = useState(false);
  const [page,         setPage]         = useState(0);
  const [view,         setView]         = useState('logs'); // 'logs' | 'users'
  const PAGE_SIZE = 50;

  // ── Admin guard via Supabase ─────────────────────────────────────
  useEffect(() => {
    if (!session?.user?.id) { setIsAdmin(false); return; }
    supabase.from('user_settings').select('is_admin')
      .eq('user_id', session.user.id).single()
      .then(({ data }) => setIsAdmin(!!data?.is_admin));
  }, [session]);

  // ── Fetch distinct users (for user panel) ────────────────────────
  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    const { data } = await supabase
      .from('app_logs')
      .select('user_id')
      .order('created_at', { ascending: false });
    if (data) {
      const seen = new Set();
      const unique = [];
      for (const row of data) {
        if (!seen.has(row.user_id)) { seen.add(row.user_id); unique.push(row.user_id); }
      }
      setUsers(unique);
    }
  }, [isAdmin]);

  // ── Fetch user profiles ─────────────────────────────────────────
  // Strategy: user_settings has display_name for users who saved profile
  // For others: fall back to Supabase auth identities (Google name/avatar)
  const fetchUserProfiles = useCallback(async () => {
    if (!isAdmin) return;

    // 1. Get all user_ids from logs
    const { data: logUsers } = await supabase
      .from('app_logs')
      .select('user_id')
      .neq('user_id', 'anonymous');

    const uniqueIds = [...new Set((logUsers || []).map(r => r.user_id))];
    if (!uniqueIds.length) return;

    // 2. Get saved profiles from user_settings
    const { data: settings } = await supabase
      .from('user_settings')
      .select('user_id, display_name, avatar_url')
      .in('user_id', uniqueIds);

    const settingsMap = {};
    for (const row of (settings || [])) {
      settingsMap[row.user_id] = {
        name:   row.display_name || null,
        avatar: row.avatar_url   || null,
      };
    }

    // 3. For users without saved profile — get from auth metadata
    // Supabase stores Google name/avatar in auth.users.raw_user_meta_data
    // We can access this via the identities using admin client
    // Workaround: fetch each user's metadata via auth API
    const profiles = {};
    for (const uid of uniqueIds) {
      const saved = settingsMap[uid];
      // Try to get Google metadata from Supabase auth
      // Note: supabase.auth.admin requires service role — not available on client
      // So we use a different approach: store google name in app_logs data field
      const name   = saved?.name   || null;
      const avatar = saved?.avatar || null;

      // Fallback: look in recent logs for this user's frontend.page.visit
      // which contains user_metadata from the session
      if (!name) {
        // Look for page.visit logs which carry display_name + avatar_url
        const { data: recentLog } = await supabase
          .from('app_logs')
          .select('data')
          .eq('user_id', uid)
          .eq('event', 'page.visit')
          .not('data', 'is', null)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        const logName   = recentLog?.data?.display_name
                       || recentLog?.data?.name
                       || null;
        // useLogger sends avatar_url (custom) or picture (Google OAuth)
        const logAvatar = recentLog?.data?.avatar_url
                       || recentLog?.data?.picture
                       || null;
        profiles[uid] = {
          name:   name   || logName   || `User ${uid.slice(0,6)}`,
          avatar: avatar || logAvatar || null,
        };
      } else {
        profiles[uid] = { name, avatar };
      }
    }
    setUserProfiles(profiles);
  }, [isAdmin]);

  // ── Fetch logs ───────────────────────────────────────────────────
  const fetchLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true); setError('');
    try {
      let q = supabase.from('app_logs').select('*')
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (activeUser !== 'ALL') q = q.eq('user_id', activeUser);
      if (filter.level !== 'ALL') q = q.eq('level', filter.level);
      if (filter.mode  !== 'ALL') q = q.eq('mode',  filter.mode);
      if (filter.event)           q = q.ilike('event', `%${filter.event}%`);
      if (filter.uuid)            q = q.ilike('user_id', `%${filter.uuid}%`);

      const { data, error: err } = await q;
      if (err) throw err;
      setLogs(data || []);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [isAdmin, filter, page, activeUser]);

  // ── Fetch stats ──────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    if (!isAdmin) return;
    const h24 = new Date(Date.now() - 86400000).toISOString();
    const [searches, uploads, errors, allUsers, dangers] = await Promise.all([
      supabase.from('app_logs').select('id', { count: 'exact', head: true }).eq('event', 'search.complete').gte('created_at', h24),
      supabase.from('app_logs').select('id', { count: 'exact', head: true }).eq('event', 'upload.complete').gte('created_at', h24),
      supabase.from('app_logs').select('id', { count: 'exact', head: true }).eq('level', 'ERROR').gte('created_at', h24),
      supabase.from('app_logs').select('user_id').neq('user_id', 'anonymous').gte('created_at', h24),
      supabase.from('app_logs').select('id', { count: 'exact', head: true }).ilike('event', 'danger%').gte('created_at', h24),
    ]);
    setStats({
      searches: searches.count || 0,
      uploads:  uploads.count  || 0,
      errors:   errors.count   || 0,
      users:    new Set((allUsers.data || []).map(r => r.user_id)).size,
      dangers:  dangers.count  || 0,
    });
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) { fetchLogs(); fetchStats(); fetchUsers(); fetchUserProfiles(); }
  }, [isAdmin, fetchLogs, fetchStats, fetchUsers, fetchUserProfiles]);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => { fetchLogs(); fetchStats(); }, 10000);
    return () => clearInterval(t);
  }, [autoRefresh, fetchLogs, fetchStats]);

  // ── Loading state ────────────────────────────────────────────────
  if (isAdmin === null) {
    return <div className="adm-loading-screen"><div className="adm-spinner" /><span>Checking access…</span></div>;
  }

  // ── Access denied ────────────────────────────────────────────────
  if (!isAdmin) {
    return (
      <div className="adm-denied">
        <div className="adm-denied-icon">🔒</div>
        <h2>Access Denied</h2>
        <p>This area is restricted to administrators.</p>
      </div>
    );
  }

  const clearFilters = () => {
    setFilter({ level: 'ALL', event: '', mode: 'ALL', uuid: '' });
    setActiveUser('ALL'); setPage(0);
  };

  return (
    <div className="adm-page page-fade">

      {/* ── HEADER ──────────────────────────────────────────────── */}
      <div className="adm-header">
        <div>
          <div className="adm-eyebrow">// system observability</div>
          <h1 className="adm-title">Admin <span>Dashboard</span></h1>
          <p className="adm-sub">All user activity across Enterprise Lens</p>
        </div>
        <div className="adm-header-actions">
          <button className={`adm-btn ${autoRefresh ? 'adm-btn-live' : ''}`}
            onClick={() => setAutoRefresh(r => !r)}>
            <span className={autoRefresh ? 'adm-spin' : ''}>⟳</span>
            {autoRefresh ? ' Live' : ' Auto'}
          </button>
          <button className="adm-btn" onClick={() => { fetchLogs(); fetchStats(); fetchUsers(); }}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* ── STATS ───────────────────────────────────────────────── */}
      <div className="adm-stats">
        <StatCard icon="🔍" label="Searches (24h)"  value={stats.searches} color="var(--adm-green)" />
        <StatCard icon="☁️" label="Uploads (24h)"   value={stats.uploads}  color="var(--adm-blue)"  />
        <StatCard icon="👥" label="Active Users"    value={stats.users}    color="var(--adm-yellow)" />
        <StatCard icon="❌" label="Errors (24h)"    value={stats.errors}   color="var(--adm-red)"   />
        <StatCard icon="🚨" label="Danger Ops"      value={stats.dangers}  color="var(--adm-red)"   />
      </div>

      {/* ── VIEW TOGGLE ─────────────────────────────────────────── */}
      <div className="adm-view-toggle">
        <button className={`adm-view-btn ${view === 'logs'  ? 'active' : ''}`} onClick={() => setView('logs')}>
          📋 All Logs
        </button>
        <button className={`adm-view-btn ${view === 'users' ? 'active' : ''}`} onClick={() => setView('users')}>
          👥 By User
        </button>
      </div>

      {/* ── USERS PANEL (when By User view) ─────────────────────── */}
      {view === 'users' && (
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
            <UserBadge userId="ALL" profile={null} active={activeUser === 'ALL'}
              onClick={() => { setActiveUser('ALL'); setPage(0); }} />
            {users
              .filter(uid => {
                const name = userProfiles[uid]?.name || '';
                const search = userSearch.toLowerCase();
                return !search || name.toLowerCase().includes(search) || uid.includes(search);
              })
              .map(uid => (
                <UserBadge key={uid} userId={uid} profile={userProfiles[uid]}
                  active={activeUser === uid}
                  onClick={() => { setActiveUser(uid); setPage(0); setView('logs'); }} />
              ))
            }
          </div>
        </div>
      )}

      {/* ── FILTERS ─────────────────────────────────────────────── */}
      <div className="adm-filters">
        {activeUser !== 'ALL' && (
          <div className="adm-active-user-pill">
            👤 {userProfiles[activeUser]?.name || shortId(activeUser) || 'Anonymous'}
            <span className="adm-pill-uuid"> ({shortId(activeUser)}…)</span>
            <button onClick={() => { setActiveUser('ALL'); setPage(0); }}>✕</button>
          </div>
        )}

        <CustomSelect
          value={filter.level}
          onChange={v => { setFilter(f => ({...f, level: v})); setPage(0); }}
          options={[
            { value: 'ALL',     label: 'All Levels' },
            { value: 'INFO',    label: '✅ INFO' },
            { value: 'WARNING', label: '⚠️ WARNING' },
            { value: 'ERROR',   label: '❌ ERROR' },
          ]}
        />
        <CustomSelect
          value={filter.mode}
          onChange={v => { setFilter(f => ({...f, mode: v})); setPage(0); }}
          options={[
            { value: 'ALL',      label: 'All Modes' },
            { value: 'personal', label: '🔑 Personal' },
            { value: 'guest',    label: '👤 Guest' },
          ]}
        />

        <input className="adm-input" placeholder="🔍 Filter by event…"
          value={filter.event}
          onChange={e => { setFilter(f => ({...f, event: e.target.value})); setPage(0); }} />

        <input className="adm-input" placeholder="🔑 Search by UUID…"
          value={filter.uuid}
          onChange={e => { setFilter(f => ({...f, uuid: e.target.value})); setPage(0); }}
          style={{fontFamily:'monospace', fontSize:'12px'}} />

        <button className="adm-clear" onClick={clearFilters}>✕ Clear</button>
      </div>

      {/* ── ERROR ───────────────────────────────────────────────── */}
      {error && (
        <div className="adm-error">
          ❌ {error}
          <span> — Check that SQL migration ran and RLS policies allow service_role to SELECT.</span>
        </div>
      )}

      {/* ── LOG TABLE ───────────────────────────────────────────── */}
      <div className="adm-table-card">
        {loading ? (
          <div className="adm-loading"><div className="adm-spinner" /><span>Loading logs…</span></div>
        ) : logs.length === 0 ? (
          <div className="adm-empty">
            <div className="adm-empty-icon">📭</div>
            <div className="adm-empty-title">No logs found</div>
            <div className="adm-empty-sub">Try clearing filters or doing a search/upload on your app first!</div>
          </div>
        ) : (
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
              {logs.map(log => (
                <React.Fragment key={log.id}>
                  <tr
                    className={`adm-row lv-${log.level?.toLowerCase()} ${expanded === log.id ? 'adm-row-open' : ''}`}
                    onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                  >
                    <td className="adm-col-time" title={new Date(log.created_at).toLocaleString()}>
                      {timeAgo(log.created_at)}
                    </td>
                    <td>
                      <span className="adm-level" style={{
                        color: LEVEL_COLORS[log.level] || '#888',
                        borderColor: LEVEL_COLORS[log.level] || '#888'
                      }}>{log.level}</span>
                    </td>
                    <td className="adm-col-event">
                      <span className="adm-event-icon">{getEventIcon(log.event)}</span>
                      <span className="adm-event-name">{log.event}</span>
                    </td>
                    <td className="adm-col-user">
                      {log.user_id === 'anonymous'
                        ? <span className="adm-anon">anon</span>
                        : <div className="adm-user-cell"
                            title={log.user_id}
                            onClick={e => { e.stopPropagation(); setActiveUser(log.user_id); setPage(0); }}>
                            {userProfiles[log.user_id]?.avatar
                              ? <img src={userProfiles[log.user_id].avatar} className="adm-cell-avatar" alt="" />
                              : <span className="adm-cell-initials">
                                  {(userProfiles[log.user_id]?.name || 'U').slice(0,2).toUpperCase()}
                                </span>
                            }
                            <div className="adm-cell-info">
                              <span className="adm-cell-name">
                                {userProfiles[log.user_id]?.name || shortId(log.user_id)}
                              </span>
                              <span className="adm-cell-uuid">{shortId(log.user_id)}…</span>
                            </div>
                          </div>
                      }
                    </td>
                    <td className="adm-col-ip">{log.ip || '—'}</td>
                    <td>
                      {log.mode
                        ? <span className={`adm-mode adm-mode-${log.mode}`}>{log.mode}</span>
                        : '—'}
                    </td>
                    <td className="adm-col-ms">
                      {log.duration_ms != null
                        ? <span className={log.duration_ms > 5000 ? 'adm-slow' : ''}>{log.duration_ms}</span>
                        : '—'}
                    </td>
                    <td className="adm-col-arrow">{expanded === log.id ? '▲' : '▼'}</td>
                  </tr>

                  {expanded === log.id && (
                    <tr className="adm-detail-tr">
                      <td colSpan={8}>
                        <div className="adm-detail">
                          {log.error && (
                            <div className="adm-detail-error">
                              <strong>Error:</strong> {log.error}
                            </div>
                          )}
                          <div className="adm-detail-grid">
                            <div className="adm-detail-meta">
                              <div><span>ID</span><strong>{log.id}</strong></div>
                              <div><span>Time</span><strong>{new Date(log.created_at).toLocaleString()}</strong></div>
                              <div><span>User</span><strong>{log.user_id}</strong></div>
                              <div><span>IP</span><strong>{log.ip || '—'}</strong></div>
                              <div><span>Mode</span><strong>{log.mode || '—'}</strong></div>
                              <div><span>Page</span><strong>{log.page || '—'}</strong></div>
                              {log.duration_ms != null && <div><span>Duration</span><strong>{log.duration_ms}ms</strong></div>}
                            </div>
                            <pre className="adm-detail-json">
                              {JSON.stringify(log.data, null, 2)}
                            </pre>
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

      {/* ── PAGINATION ──────────────────────────────────────────── */}
      {!loading && logs.length > 0 && (
        <div className="adm-pager">
          <button className="adm-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span className="adm-page-num">Page {page + 1}</span>
          <button className="adm-btn" disabled={logs.length < PAGE_SIZE} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}