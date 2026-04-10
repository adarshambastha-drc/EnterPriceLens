// src/components/pages/AdminPage/AdminPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { AdminStats } from './AdminStats';
import { AdminUserSelector } from './AdminUserSelector';
import { AdminFilters } from './AdminFilters';
import { AdminLogTable } from './AdminLogTable';
import './AdminPage.css';

const PAGE_SIZE = 50;

export default function AdminPage({ session }) {
  const [isAdmin, setIsAdmin] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [userProfiles, setUserProfiles] = useState({});
  const [activeUser, setActiveUser] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [filter, setFilter] = useState({ level: 'ALL', event: '', mode: 'ALL', uuid: '' });
  const [expandedId, setExpandedId] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [page, setPage] = useState(0);
  const [view, setView] = useState('logs');

  useEffect(() => {
    if (!session?.user?.id) { setIsAdmin(false); return; }
    supabase.from('user_settings').select('is_admin').eq('user_id', session.user.id).single().then(({ data }) => setIsAdmin(!!data?.is_admin));
  }, [session]);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    const { data } = await supabase.from('app_logs').select('user_id').order('created_at', { ascending: false });
    if (data) {
      const seen = new Set();
      const unique = [];
      for (const row of data) if (!seen.has(row.user_id)) { seen.add(row.user_id); unique.push(row.user_id); }
      setUsers(unique);
    }
  }, [isAdmin]);

  const fetchUserProfiles = useCallback(async () => {
    if (!isAdmin) return;
    const { data: logUsers } = await supabase.from('app_logs').select('user_id').neq('user_id', 'anonymous');
    const uniqueIds = [...new Set((logUsers || []).map(r => r.user_id))];
    if (!uniqueIds.length) return;
    const { data: settings } = await supabase.from('user_settings').select('user_id, display_name, avatar_url').in('user_id', uniqueIds);
    const settingsMap = {};
    for (const row of (settings || [])) settingsMap[row.user_id] = { name: row.display_name || null, avatar: row.avatar_url || null };
    const profiles = {};
    for (const uid of uniqueIds) {
      const saved = settingsMap[uid];
      if (saved?.name) profiles[uid] = saved;
      else {
        const { data: recentLog } = await supabase.from('app_logs').select('data').eq('user_id', uid).eq('event', 'page.visit').not('data', 'is', null).order('created_at', { ascending: false }).limit(1).single();
        const logName = recentLog?.data?.display_name || recentLog?.data?.name || null;
        const logAvatar = recentLog?.data?.avatar_url || recentLog?.data?.picture || null;
        profiles[uid] = { name: logName || `User ${uid.slice(0,6)}`, avatar: logAvatar || null };
      }
    }
    setUserProfiles(profiles);
  }, [isAdmin]);

  const fetchLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true); setError('');
    try {
      let q = supabase.from('app_logs').select('*').order('created_at', { ascending: false }).range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (activeUser !== 'ALL') q = q.eq('user_id', activeUser);
      if (filter.level !== 'ALL') q = q.eq('level', filter.level);
      if (filter.mode !== 'ALL') q = q.eq('mode', filter.mode);
      if (filter.event) q = q.ilike('event', `%${filter.event}%`);
      if (filter.uuid) q = q.ilike('user_id', `%${filter.uuid}%`);
      const { data, error: err } = await q;
      if (err) throw err;
      setLogs(data || []);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }, [isAdmin, filter, page, activeUser]);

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
    setStats({ searches: searches.count || 0, uploads: uploads.count || 0, errors: errors.count || 0, users: new Set((allUsers.data || []).map(r => r.user_id)).size, dangers: dangers.count || 0 });
  }, [isAdmin]);

  useEffect(() => { if (isAdmin) { fetchLogs(); fetchStats(); fetchUsers(); fetchUserProfiles(); } }, [isAdmin, fetchLogs, fetchStats, fetchUsers, fetchUserProfiles]);
  useEffect(() => { if (!autoRefresh) return; const t = setInterval(() => { fetchLogs(); fetchStats(); }, 10000); return () => clearInterval(t); }, [autoRefresh, fetchLogs, fetchStats]);

  if (isAdmin === null) return <div className="adm-loading-screen"><div className="adm-spinner" /><span>Checking access…</span></div>;
  if (!isAdmin) return <div className="adm-denied"><div className="adm-denied-icon">🔒</div><h2>Access Denied</h2><p>This area is restricted to administrators.</p></div>;

  const clearFilters = () => { setFilter({ level: 'ALL', event: '', mode: 'ALL', uuid: '' }); setActiveUser('ALL'); setPage(0); };

  return (
    <div className="adm-page page-fade">
      <div className="adm-header"><div><div className="adm-eyebrow">// system observability</div><h1 className="adm-title">Admin <span>Dashboard</span></h1><p className="adm-sub">All user activity across Enterprise Lens</p></div><div className="adm-header-actions"><button className={`adm-btn ${autoRefresh ? 'adm-btn-live' : ''}`} onClick={() => setAutoRefresh(r => !r)}><span className={autoRefresh ? 'adm-spin' : ''}>⟳</span>{autoRefresh ? ' Live' : ' Auto'}</button><button className="adm-btn" onClick={() => { fetchLogs(); fetchStats(); fetchUsers(); }}>🔄 Refresh</button></div></div>
      <AdminStats stats={stats} />
      <div className="adm-view-toggle"><button className={`adm-view-btn ${view === 'logs' ? 'active' : ''}`} onClick={() => setView('logs')}>📋 All Logs</button><button className={`adm-view-btn ${view === 'users' ? 'active' : ''}`} onClick={() => setView('users')}>👥 By User</button></div>
      {view === 'users' && <AdminUserSelector users={users} userProfiles={userProfiles} activeUser={activeUser} onSelectUser={(uid) => { setActiveUser(uid); setPage(0); setView('logs'); }} userSearch={userSearch} setUserSearch={setUserSearch} />}
      <AdminFilters filter={filter} setFilter={setFilter} activeUser={activeUser} userProfiles={userProfiles} onClearFilters={clearFilters} onSetActiveUser={setActiveUser} />
      {error && <div className="adm-error">❌ {error}</div>}
      <div className="adm-table-card">
        {loading ? <div className="adm-loading"><div className="adm-spinner" /><span>Loading logs…</span></div> : logs.length === 0 ? <div className="adm-empty"><div className="adm-empty-icon">📭</div><div className="adm-empty-title">No logs found</div><div className="adm-empty-sub">Try clearing filters or doing a search/upload on your app first!</div></div> : <AdminLogTable logs={logs} userProfiles={userProfiles} expandedId={expandedId} setExpandedId={setExpandedId} />}
      </div>
      {!loading && logs.length > 0 && <div className="adm-pager"><button className="adm-btn" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button><span className="adm-page-num">Page {page + 1}</span><button className="adm-btn" disabled={logs.length < PAGE_SIZE} onClick={() => setPage(p => p + 1)}>Next →</button></div>}
    </div>
  );
}