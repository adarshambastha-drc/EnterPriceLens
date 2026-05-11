// src/components/home/Home.jsx
import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';   // ← Corrected path

import './Home.css';

// Data
import { ALL_BLOGS } from "../blog/data/blogPosts"; // or .jsx / .ts  // ← Corrected path

// Utils & Hooks
import useReveal from './useReveal';
import snd from './utils/sound';
import { getGreeting } from './utils/greeting';

// Components
import HeroSection from './components/HeroSection';
import ArchitecturePipeline from './components/ArchitecturePipeline';
import CapabilitiesSection from './components/CapabilitiesSection';
import TechStackSection from './components/TechStackSection';
import FeaturedBlogsSection from './components/FeaturedBlogsSection';
import SocialSection from './components/SocialSection';
import Footer from './components/Footer';
import HomeBlogModal from './components/HomeBlogModal';

export default function Home({ onNavigate, session, savedAvatarUrl, savedDisplayName }) {
  const [activeBlog, setActiveBlog] = useState(null);
  const [isNewUser, setIsNewUser] = useState(false);

  // Reveal hooks
  const archTitleRef = useReveal(0.1);
  const pipelineRef  = useReveal(0.06);
  const capRef       = useReveal(0.08);
  const techRef      = useReveal(0.08);
  const blogTitleRef = useReveal(0.1);
  const blogGridRef  = useReveal(0.06);
  const socialRef    = useReveal(0.08);
  const footerRef    = useReveal(0.04);

  // New user check
  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('user_settings')
      .select('user_id')
      .eq('user_id', session.user.id)
      .single()
      .then(({ data, error }) => {
        setIsNewUser(!data || !!error);
      });
  }, [session?.user?.id]);

  const greeting = getGreeting();
  const displayName = savedDisplayName
    || session?.user?.user_metadata?.full_name?.split(' ')[0]
    || session?.user?.email?.split('@')[0]
    || null;

  const avatarUrl = savedAvatarUrl
    || session?.user?.user_metadata?.avatar_url
    || (session ? `https://ui-avatars.com/api/?name=${encodeURIComponent(session.user.email)}&background=c9f63c&color=18110a&bold=true&size=64` : null);

  return (
    <div className="home-view animate-fade-in">
      <HeroSection
        session={session}
        isNewUser={isNewUser}
        greeting={greeting}
        displayName={displayName}
        avatarUrl={avatarUrl}
        onNavigate={onNavigate}
      />

      <div className="wave-divider"><hr /></div>

      <section className="arch-section" id="section-arch">
        <div className="reveal-slideup" ref={archTitleRef}>
          <span className="section-tag">// how it works</span>
          <h2 className="section-title">The Pipeline, <span>Visualised</span></h2>
        </div>
        <ArchitecturePipeline />
      </section>

      <div className="wave-divider"><hr /></div>

      <CapabilitiesSection />

      <div className="wave-divider"><hr /></div>

      <TechStackSection />

      <div className="wave-divider"><hr /></div>

      <FeaturedBlogsSection
        onNavigate={onNavigate}
        setActiveBlog={setActiveBlog}
        ALL_BLOGS={ALL_BLOGS}
      />

      <div className="wave-divider"><hr /></div>

      <SocialSection />

      <Footer />

      <HomeBlogModal post={activeBlog} onClose={() => setActiveBlog(null)} />
    </div>
  );
}