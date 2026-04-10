// src/features/admin/utils/formatters.js
export const LEVEL_COLORS = { INFO: '#22c55e', WARNING: '#f59e0b', ERROR: '#ef4444' };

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

export function getEventIcon(e) {
  for (const [k, v] of Object.entries(EVENT_ICONS)) {
    if (e?.startsWith(k)) return v;
  }
  return '📌';
}

export function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60)   return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return new Date(d).toLocaleDateString();
}

export function shortId(id) {
  if (!id || id === 'anonymous') return null;
  return id.slice(0, 8);
}