// src/features/admin/hooks/useAdmin.js
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';

const PAGE_SIZE = 50;

export function useAdmin({ session }) {
  const [isAdmin,      setIsAdmin]      = useState(null);
  const [logs,         setLogs]         = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [stats,        setStats]        = useState({});
  const [users,        setUsers]        = useState([]);
  const [userProfiles, setUserProfiles] = useState({});
  const [activeUser,   setActiveUser]   = useState('ALL');
  const [userSearch,   setUserSearch]   = useState('');
  const [filter,       setFilter]       = useState({ level: 'ALL', event: '', mode: 'ALL', uuid: '' });
  const [expanded,     setExpanded]     = useState(null);
  const [autoRefresh,  setAutoRefresh]  = useState(false);
  const [page,         setPage]         = useState(0);
  const [view,         setView]         = useState('logs');

  useEffect(() => {
    if (!session?.user?.id) { setIsAdmin(false); return; }
    supabase.from('user_settings').select('is_admin').eq('user_id', session.user.id).single()
      .then(({ data }) => setIsAdmin(!!data?.is_admin));
  }, [session]);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    const { data } = await supabase.from('app_logs').select('user_id').order('created_at', { ascending: false });
    if (data) setUsers([...new Set(data.map(r => r.user_id))]);
  }, [isAdmin]);

  const fetchUserProfiles = useCallback(async () => {
    if (!isAdmin) return;
    const { data: logUsers } = await supabase.from('app_logs').select('user_id').neq('user_id', 'anonymous');
    const uniqueIds = [...new Set((logUsers || []).map(r => r.user_id))];
    if (!uniqueIds.length) return;

    const { data: settings } = await supabase.from('user_settings').select('user_id, display_name, avatar_url').in('user_id', uniqueIds);
    const settingsMap = (settings || []).reduce((acc, row) => ({ ...acc, [row.user_id]: { name: row.display_name, avatar: row.avatar_url } }), {});

    const profiles = {};
    for (const uid of uniqueIds) {
      const saved = settingsMap[uid];
      if (!saved?.name) {
        const { data: recentLog } = await supabase.from('app_logs').select('data').eq('user_id', uid).eq('event', 'page.visit').not('data', 'is', null).order('created_at', { ascending: false }).limit(1).single();
        const logName = recentLog?.data?.display_name || recentLog?.data?.name || null;
        const logAvatar = recentLog?.data?.avatar_url || recentLog?.data?.picture || null;
        profiles[uid] = { name: logName || `User ${uid.slice(0,6)}`, avatar: saved?.avatar || logAvatar || null };
      } else profiles[uid] = { name: saved.name, avatar: saved.avatar };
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
      if (filter.mode  !== 'ALL') q = q.eq('mode',  filter.mode);
      if (filter.event)           q = q.ilike('event', `%${filter.event}%`);
      if (filter.uuid)            q = q.ilike('user_id', `%${filter.uuid}%`);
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
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => { fetchLogs(); fetchStats(); }, 10000);
    return () => clearInterval(t);
  }, [autoRefresh, fetchLogs, fetchStats]);

  const clearFilters = () => { setFilter({ level: 'ALL', event: '', mode: 'ALL', uuid: '' }); setActiveUser('ALL'); setPage(0); };

  return {
    state: { isAdmin, logs, loading, error, stats, users, userProfiles, activeUser, userSearch, filter, expanded, autoRefresh, page, view, PAGE_SIZE },
    actions: { setView, setAutoRefresh, setActiveUser, setUserSearch, setFilter, setExpanded, setPage, clearFilters, fetchLogs, fetchStats, fetchUsers }
  };
}