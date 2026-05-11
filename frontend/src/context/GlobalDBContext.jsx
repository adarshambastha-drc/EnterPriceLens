// src/context/GlobalDBContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const GlobalDBContext = createContext(null);

export function GlobalDBProvider({ children, session, setPineconeKey, setCloudinarySecret }) {
  const [hasPersonalKeys,    setHasPersonalKeys]    = useState(false);
  const [personalPinecone,   setPersonalPinecone]   = useState('');
  const [personalCloudinary, setPersonalCloudinary] = useState('');
  const [keysLoaded,         setKeysLoaded]         = useState(false);

  useEffect(() => {
    if (!session) {
      setHasPersonalKeys(false);
      setPersonalPinecone('');
      setPersonalCloudinary('');
      setKeysLoaded(false);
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
        // Always inject keys into App state — no manual toggle needed
        if (hasKeys) {
          setPineconeKey(pc);
          setCloudinarySecret(cld);
        }
        setKeysLoaded(true);
      });
  }, [session?.user?.id]);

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
      setPineconeKey(pc);
      setCloudinarySecret(cld);
    }
  };

  const clearPersonalKeys = async () => {
    if (!session) return;
    await supabase
      .from('user_settings')
      .upsert({
        user_id:           session.user.id,
        pinecone_key:      '',
        cloudinary_secret: '',
        updated_at:        new Date(),
      });
    setPersonalPinecone('');
    setPersonalCloudinary('');
    setHasPersonalKeys(false);
    setPineconeKey('');
    setCloudinarySecret('');
  };

  return (
    <GlobalDBContext.Provider value={{
      hasPersonalKeys,
      keysLoaded,
      personalPinecone,
      personalCloudinary,
      refreshPersonalKeys,
      clearPersonalKeys,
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