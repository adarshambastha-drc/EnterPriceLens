// src/components/common/OnboardingModal.jsx
import React, { useState } from 'react';
import { supabase } from '@/supabaseClient';
import { useGlobalDB } from '@/context/GlobalDBContext';
import { apiVerifyKeys } from '@/utils/api';

export function OnboardingModal({ session, setPineconeKey, setCloudinarySecret, onSignOut }) {
  const { refreshPersonalKeys } = useGlobalDB();
  const [pine, setPine] = useState('');
  const [cld, setCld] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showCld, setShowCld] = useState(false);

  const handleSave = async () => {
    if (!pine.trim() || !cld.trim()) { setMsg('❌ Both fields are required.'); return; }
    if (!cld.startsWith('cloudinary://')) { setMsg('❌ Cloudinary URL must start with cloudinary://'); return; }
    setSaving(true); setMsg('');
    try {
      await apiVerifyKeys(pine.trim(), cld.trim());
      const { error } = await supabase.from('user_settings').upsert({
        user_id: session.user.id,
        pinecone_key: pine.trim(),
        cloudinary_secret: cld.trim(),
        updated_at: new Date(),
      });
      if (error) throw error;
      setPineconeKey(pine.trim());
      setCloudinarySecret(cld.trim());
      await refreshPersonalKeys();
      setMsg('✅ Setup complete! You can now use your private database.');
    } catch (err) {
      setMsg('❌ ' + err.message);
    }
    setSaving(false);
  };

  return (
    <div style={{ position:'fixed', inset:0, zIndex:9999, background:'rgba(0,0,0,0.82)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' }}>
      <div style={{ background:'var(--surface)', borderRadius:'var(--radius-lg)', padding:'40px', maxWidth:'520px', width:'100%', border:'2px solid var(--border-strong)', boxShadow:'0 32px 80px rgba(0,0,0,0.4), 6px 6px 0 var(--shadow-hard)' }}>
        <div style={{textAlign:'center', marginBottom:'32px'}}>
          <div style={{fontSize:'48px', marginBottom:'12px'}}>🔑</div>
          <h2 style={{fontSize:'22px', fontWeight:'500', color:'var(--ink)', marginBottom:'8px'}}>
            Welcome, {session?.user?.user_metadata?.full_name?.split(' ')[0] || 'there'}!
          </h2>
          <p style={{fontSize:'14px', color:'var(--ink-dim)', lineHeight:'1.6'}}>
            To use Enterprise Lens you need your own Pinecone and Cloudinary accounts.
            This takes 2 minutes to set up — free tiers work perfectly.
          </p>
        </div>
        <div style={{display:'flex', gap:'12px', marginBottom:'28px'}}>
          <a href="https://app.pinecone.io/" target="_blank" rel="noreferrer" style={{flex:1, padding:'10px', borderRadius:'10px', textAlign:'center', fontSize:'13px', background:'var(--surface-2)', color:'var(--ink)', textDecoration:'none', border:'1.5px solid var(--border)', fontWeight:'600'}}>Get Pinecone Key ↗</a>
          <a href="https://cloudinary.com/console" target="_blank" rel="noreferrer" style={{flex:1, padding:'10px', borderRadius:'10px', textAlign:'center', fontSize:'13px', background:'var(--surface-2)', color:'var(--ink)', textDecoration:'none', border:'1.5px solid var(--border)', fontWeight:'600'}}>Get Cloudinary URL ↗</a>
        </div>
        <div style={{marginBottom:'16px'}}>
          <label style={{display:'block', fontSize:'13px', fontWeight:'500', color:'var(--ink-dim)', marginBottom:'6px'}}>Pinecone API Key</label>
          <div style={{position:'relative'}}>
            <input type={showPin ? 'text' : 'password'} placeholder="pc-xxxxxxxx..." value={pine} onChange={e => setPine(e.target.value)} style={{width:'100%', padding:'10px 44px 10px 14px', borderRadius:'10px', border:'1.5px solid var(--border)', background:'var(--bg)', color:'var(--ink)', fontSize:'14px'}} />
            <button onClick={() => setShowPin(s=>!s)} style={{position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:'16px'}}>{showPin ? '👁️' : '🙈'}</button>
          </div>
        </div>
        <div style={{marginBottom:'24px'}}>
          <label style={{display:'block', fontSize:'13px', fontWeight:'500', color:'var(--ink-dim)', marginBottom:'6px'}}>Cloudinary Environment URL</label>
          <div style={{position:'relative'}}>
            <input type={showCld ? 'text' : 'password'} placeholder="cloudinary://key:secret@cloudname" value={cld} onChange={e => setCld(e.target.value)} style={{width:'100%', padding:'10px 44px 10px 14px', borderRadius:'10px', border:'1.5px solid var(--border)', background:'var(--bg)', color:'var(--ink)', fontSize:'14px'}} />
            <button onClick={() => setShowCld(s=>!s)} style={{position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:'16px'}}>{showCld ? '👁️' : '🙈'}</button>
          </div>
        </div>
        {msg && <div style={{padding:'10px 14px', borderRadius:'8px', marginBottom:'16px', fontSize:'13px', background: msg.startsWith('✅') ? 'rgba(40,232,158,0.12)' : 'rgba(255,85,51,0.12)', color: msg.startsWith('✅') ? 'var(--mint)' : 'var(--coral)', border: '1.5px solid', borderColor: msg.startsWith('✅') ? 'rgba(40,232,158,0.3)' : 'rgba(255,85,51,0.3)' }}>{msg}</div>}
        <button onClick={handleSave} disabled={saving || !pine.trim() || !cld.trim()} style={{width:'100%', padding:'14px', borderRadius:'12px', background: (saving || !pine.trim() || !cld.trim()) ? 'var(--color-border-secondary)' : '#c9f63c', color: '#18110a', fontWeight:'500', fontSize:'15px', border:'none', cursor: saving ? 'wait' : 'pointer', transition:'all .2s'}}>{saving ? '⏳ Verifying & Setting Up…' : '🚀 Setup My Account'}</button>
        <button onClick={onSignOut} style={{width:'100%', marginTop:'12px', padding:'10px', borderRadius:'12px', background:'transparent', color:'var(--ink-ghost)', fontSize:'0.85rem', border:'1.5px solid var(--border)', cursor:'pointer'}}>Sign out instead</button>
      </div>
    </div>
  );
}