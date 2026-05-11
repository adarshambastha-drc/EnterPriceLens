// src/hooks/useLogger.js
//
// Central frontend logging utility for Enterprise Lens.
// Sends structured events to /api/log → Grafana Loki via the backend.
//
// Usage:
//   const { logEvent } = useLogger(session, isPersonalMode);
//   logEvent('search.initiated', { detect_faces: true, filename: 'photo.jpg' });
//
// Every call is fire-and-forget — never throws, never blocks the UI.

import { useCallback, useRef } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || 'https://adarshdrc-visual-search-api.hf.space';

/**
 * Maps page names to human-readable labels for Grafana filtering.
 */
export const PAGE_LABELS = {
  home:       'Home',
  search:     'Search',
  upload:     'Upload',
  explorer:   'File Explorer',
  settings:   'Settings',
  docs:       'Documentation',
  blog:       'Blog',
};

/**
 * Core fire-and-forget log sender.
 * Never awaited in the UI — sends in background.
 */
async function _sendLog(event, userId, page, metadata = {}) {
  try {
    const fd = new FormData();
    fd.append('event',    event);
    fd.append('user_id',  userId  || 'anonymous');
    fd.append('page',     page    || '');
    fd.append('metadata', JSON.stringify(metadata));

    // Non-blocking: don't await, don't catch in caller
    fetch(`${API_BASE_URL}/api/log`, { method: 'POST', body: fd })
      .catch(() => {});  // silently swallow network errors
  } catch {
    // Never crash the UI for logging
  }
}

/**
 * useLogger — React hook.
 *
 * @param {object} session      — Supabase session (or null for guests)
 * @param {boolean} isPersonalMode — from GlobalDBContext
 * @param {string}  currentPage  — current active page/tab string
 */
export function useLogger(session, isPersonalMode, currentPage) {
  const userId = session?.user?.id || 'anonymous';
  const mode   = isPersonalMode ? 'personal' : 'guest';

  // Dedupe identical events within 500ms to avoid double-log on StrictMode
  const lastEvent = useRef({ key: '', ts: 0 });

  const logEvent = useCallback((event, metadata = {}) => {
    const key = event + JSON.stringify(metadata);
    const now = Date.now();
    if (lastEvent.current.key === key && now - lastEvent.current.ts < 500) return;
    lastEvent.current = { key, ts: now };

    _sendLog(event, userId, currentPage || '', {
      mode,
      ...metadata,
    });
  }, [userId, mode, currentPage]);

  return { logEvent };
}

/**
 * logPageVisit — standalone helper (no hook needed).
 * Call on component mount to record page visits.
 */
export function logPageVisit(page, userId, isPersonalMode, extra = {}, session = null) {
  const meta = {
    mode:  isPersonalMode ? 'personal' : 'guest',
    label: PAGE_LABELS[page] || page,
    ...extra,
  };
  // Include Google display name + avatar so Admin page can show real names
  if (session?.user) {
    meta.display_name = session.user.user_metadata?.full_name
                     || session.user.user_metadata?.name
                     || null;
    meta.avatar_url   = session.user.user_metadata?.avatar_url
                     || session.user.user_metadata?.picture
                     || null;
  }
  _sendLog('page.visit', userId || 'anonymous', page, meta);
}