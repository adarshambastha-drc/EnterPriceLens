// src/context/ToastContext.js
import React, { createContext, useContext } from 'react';
import { useToast } from '@/hooks/useToast';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const { toast, showToast } = useToast();
  return (
    <ToastContext.Provider value={{ toast, showToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToastContext must be used within ToastProvider');
  return ctx;
}