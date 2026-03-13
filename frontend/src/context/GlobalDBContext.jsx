// src/context/GlobalDBContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const GlobalDBContext = createContext(null);

export function GlobalDBProvider({ children, session, pineconeKey, cloudinarySecret, setPineconeKey, setCloudinarySecret }) {
  const [isPersonalMode,     setIsPersonalMode]     = useState(false);
  const [hasPersonalKeys,    setHasPersonalKeys]    = useState(false);
  const [personalPinecone,   setPersonalPinecone]   = useState('');
  const [personalCloudinary, setPersonalCloudinary] = useState('');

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
  }, [session?.user?.id]);  // key on user ID only — avoids cascade on token refresh

  const toggleMode = (wantPersonal) => {
    if (wantPersonal && !hasPersonalKeys) return;
    setIsPersonalMode(wantPersonal);
    if (wantPersonal) {
      setPineconeKey(personalPinecone);
      setCloudinarySecret(personalCloudinary);
    } else {
      setPineconeKey('');
      setCloudinarySecret('');
    }
  };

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
    if (hasKeys) {
      setIsPersonalMode(true);
      setPineconeKey(pc);
      setCloudinarySecret(cld);
    }
  };

  // FIX #3 & #4 — called after Reset or Delete Account
  // Clears keys from Supabase + switches to Guest mode instantly
  const clearPersonalKeys = async () => {
    if (!session) return;
    await supabase
      .from('user_settings')
      .upsert({
        user_id:          session.user.id,
        pinecone_key:     '',
        cloudinary_secret: '',
        updated_at:       new Date(),
      });
    setPersonalPinecone('');
    setPersonalCloudinary('');
    setHasPersonalKeys(false);
    setIsPersonalMode(false);
    setPineconeKey('');
    setCloudinarySecret('');
  };

  return (
    <GlobalDBContext.Provider value={{
      isPersonalMode,
      hasPersonalKeys,
      toggleMode,
      refreshPersonalKeys,
      clearPersonalKeys,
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