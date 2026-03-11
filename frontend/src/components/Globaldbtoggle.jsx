// src/context/GlobalDBContext.jsx
// Manages the Personal ↔ Guest (Default) DB mode toggle.
// Provides useGlobalDB() hook to all children.
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useGlobalDB } from '../context/GlobalDBContext';
const GlobalDBContext = createContext(null);

export function GlobalDBProvider({ children, session, pineconeKey, cloudinarySecret, setPineconeKey, setCloudinarySecret }) {
  // isPersonalMode = true → use user's own keys
  // isPersonalMode = false → use server default (guest) keys
  const [isPersonalMode, setIsPersonalMode] = useState(false);
  const [hasPersonalKeys, setHasPersonalKeys] = useState(false);
  const [personalPinecone, setPersonalPinecone] = useState('');
  const [personalCloudinary, setPersonalCloudinary] = useState('');

  // Load user's saved keys whenever session changes
  useEffect(() => {
    if (!session) {
      setIsPersonalMode(false);
      setHasPersonalKeys(false);
      setPersonalPinecone('');
      setPersonalCloudinary('');
      setPineconeKey('');
      setCloudinarySecret('');
      return;
    }
    supabase
      .from('user_settings')
      .select('pinecone_key, cloudinary_secret')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data }) => {
        const pc  = data?.pinecone_key      || '';
        const cld = data?.cloudinary_secret || '';
        setPersonalPinecone(pc);
        setPersonalCloudinary(cld);
        const hasKeys = !!(pc && cld);
        setHasPersonalKeys(hasKeys);
        // Auto-switch to personal mode if keys exist
        if (hasKeys) {
          setIsPersonalMode(true);
          setPineconeKey(pc);
          setCloudinarySecret(cld);
        } else {
          setIsPersonalMode(false);
          setPineconeKey('');
          setCloudinarySecret('');
        }
      });
  }, [session]);

  const toggleMode = (wantPersonal) => {
    if (wantPersonal && !hasPersonalKeys) return; // Guard — caller should check first
    setIsPersonalMode(wantPersonal);
    if (wantPersonal) {
      setPineconeKey(personalPinecone);
      setCloudinarySecret(personalCloudinary);
    } else {
      // Guest mode — empty strings → backend uses DEFAULT_* env vars
      setPineconeKey('');
      setCloudinarySecret('');
    }
  };

  // Called by Settings after saving new keys, to keep context in sync
  const refreshPersonalKeys = async () => {
    if (!session) return;
    const { data } = await supabase
      .from('user_settings')
      .select('pinecone_key, cloudinary_secret')
      .eq('user_id', session.user.id)
      .single();
    const pc  = data?.pinecone_key      || '';
    const cld = data?.cloudinary_secret || '';
    setPersonalPinecone(pc);
    setPersonalCloudinary(cld);
    const hasKeys = !!(pc && cld);
    setHasPersonalKeys(hasKeys);
    if (hasKeys && isPersonalMode) {
      setPineconeKey(pc);
      setCloudinarySecret(cld);
    }
  };

  return (
    <GlobalDBContext.Provider value={{
      isPersonalMode,
      hasPersonalKeys,
      toggleMode,
      refreshPersonalKeys,
      personalPinecone,
      personalCloudinary,
    }}>
      {children}
    </GlobalDBContext.Provider>
  );
}

export function useGlobalDB() {
  const ctx = useContext(GlobalDBContext);
  if (!ctx) throw new Error('useGlobalDB must be used inside GlobalDBProvider');
  return ctx;
}