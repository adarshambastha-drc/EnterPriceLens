// src/utils/helpers.js

export function timeAgo(date) {
  const d = new Date(date);
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60)   return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return d.toLocaleDateString();
}

export function shortId(id) {
  if (!id || id === 'anonymous') return null;
  return id.slice(0, 8);
}

export function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return { text: 'Good Morning',   emoji: '🌅' };
  if (h >= 12 && h < 17) return { text: 'Good Afternoon', emoji: '☀️'  };
  if (h >= 17 && h < 21) return { text: 'Good Evening',   emoji: '🌆' };
  return { text: 'Good Night',    emoji: '🌙' };
}

export function getEventIcon(event) {
  const icons = {
    'upload':    '☁️',
    'search':    '🔍',
    'settings':  '⚙️',
    'danger':    '🚨',
    'frontend':  '🌐',
    'server':    '🖥️',
    'explorer':  '📂',
    'categories':'📋',
  };
  for (const [k, v] of Object.entries(icons)) {
    if (event?.startsWith(k)) return v;
  }
  return '📌';
}

export function getUserName(profiles, userId) {
  if (!userId || userId === 'anonymous') return null;
  return profiles[userId]?.name || null;
}

export function getUserAvatar(profiles, userId) {
  if (!userId || userId === 'anonymous') return null;
  return profiles[userId]?.avatar || null;
}