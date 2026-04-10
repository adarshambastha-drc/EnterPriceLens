// src/components/pages/Home/Home.jsx
import React, { useState } from 'react';
import { HeroSection } from './HeroSection';
import { ArchitecturePipeline } from './ArchitecturePipeline';
import { CapabilitiesSection } from './CapabilitiesSection';
import { TechStackSection } from './TechStackSection';
import { FeaturedBlogs } from './FeaturedBlogs';
import { SocialSection } from './SocialSection';
import { Footer } from './Footer';
import { HomeBlogModal } from './HomeBlogModal';
import { useReveal } from '@/hooks/useReveal';
import { ALL_BLOGS } from '@/utils/constants';
import './Home.css';

export default function Home({ onNavigate, session, savedAvatarUrl }) {
  const [activeBlog, setActiveBlog] = useState(null);
  const archTitleRef = useReveal(0.1);
  const pipelineRef = useReveal(0.06);
  const capRef = useReveal(0.08);
  const techRef = useReveal(0.08);
  const blogTitleRef = useReveal(0.1);
  const blogGridRef = useReveal(0.06);
  const socialRef = useReveal(0.08);
  const footerRef = useReveal(0.04);

  return (
    <div className="home-view animate-fade-in">
      <HeroSection session={session} savedAvatarUrl={savedAvatarUrl} onNavigate={onNavigate} />
      <div className="wave-divider"><hr /></div>
      <ArchitecturePipeline titleRef={archTitleRef} pipelineRef={pipelineRef} />
      <div className="wave-divider"><hr /></div>
      <CapabilitiesSection capRef={capRef} />
      <div className="wave-divider"><hr /></div>
      <TechStackSection techRef={techRef} />
      <div className="wave-divider"><hr /></div>
      <FeaturedBlogs titleRef={blogTitleRef} gridRef={blogGridRef} onBlogClick={(post) => setActiveBlog(post)} onNavigate={onNavigate} />
      <div className="wave-divider"><hr /></div>
      <SocialSection socialRef={socialRef} />
      <Footer footerRef={footerRef} />
      <HomeBlogModal post={activeBlog} onClose={() => setActiveBlog(null)} />
    </div>
  );
}