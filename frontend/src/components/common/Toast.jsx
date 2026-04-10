// src/components/common/Toast.jsx
import React from 'react';

export function Toast({ toast }) {
  if (!toast) return null;
  const typeClass = toast.type === 'bye' ? ' bye' : toast.type === 'welcome' ? ' welcome' : '';
  return <div className={`app-toast visible${typeClass}`}>{toast.msg}</div>;
}