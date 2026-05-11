// src/components/layouts/AppShell.jsx
import React from 'react';
import { Navbar } from '@/components/common/Navbar';
import { MobileDrawer } from '@/components/common/MobileDrawer';
import { Lightbox } from '@/components/common/Lightbox';
import { Toast } from '@/components/common/Toast';
import { MuteButton } from '@/components/common/MuteButton';
import { LoginModal } from '@/components/common/LoginModal';
import { OnboardingModal } from '@/components/common/OnboardingModal';
import { useSound } from '@/hooks/useSound';
import Home from '@/components/pages/Home/Home';
import Search from '@/components/pages/Search/Search';
import Upload from '@/components/pages/Upload/Upload';
import Blog from '@/components/pages/Blog';
import Docs from '@/components/pages/Docs';
import FileExplorer from '@/components/pages/FileExplorer';
import Settings from '@/components/pages/Settings/Settings';
import AdminPage from '@/components/pages/AdminPage';

export function AppShell({
  session, pineconeKey, setPineconeKey, cloudinarySecret, setCloudinarySecret,
  savedAvatarUrl, setSavedAvatarUrl, isAdmin, categories, activeTab, setActiveTab,
  selectedImageUrl, setSelectedImageUrl, showLogin, setShowLogin, mobileMenuOpen, setMobileMenuOpen,
  toast, showToast, isMuted, toggleMute, toggleTheme, isDark,
  hasPersonalKeys, keysLoaded, personalPinecone, personalCloudinary, refreshPersonalKeys,
  fetchCategories, onNavigate, onSignOut, onAccountDeleted,
}) {
  const { snd } = useSound();

  const effectivePinecone = !session ? '' : (hasPersonalKeys ? personalPinecone : '__blocked__');
  const effectiveCloudinary = !session ? '' : (hasPersonalKeys ? personalCloudinary : '__blocked__');
  const showOnboarding = !!(session && keysLoaded && !hasPersonalKeys);
  const showFiles = !!(session && hasPersonalKeys);

  const nav = (tab, blogId) => {
    snd('click');
    setActiveTab(tab);
    if (blogId !== undefined) window.dispatchEvent(new CustomEvent('blog-highlight', { detail: blogId }));
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-root">
      {showOnboarding && (
        <OnboardingModal
          session={session}
          setPineconeKey={setPineconeKey}
          setCloudinarySecret={setCloudinarySecret}
          onSignOut={onSignOut}
        />
      )}
      <Navbar
        session={session}
        savedAvatarUrl={savedAvatarUrl}
        activeTab={activeTab}
        onNavigate={nav}
        onToggleTheme={toggleTheme}
        isDark={isDark}
        onSignOut={onSignOut}
        onShowLogin={() => setShowLogin(true)}
        hasPersonalKeys={hasPersonalKeys}
        isAdmin={isAdmin}
      />
      <MobileDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        session={session}
        savedAvatarUrl={savedAvatarUrl}
        activeTab={activeTab}
        onNavigate={nav}
        onSignOut={onSignOut}
        onShowLogin={() => setShowLogin(true)}
        hasPersonalKeys={hasPersonalKeys}
        isAdmin={isAdmin}
      />
      <main className="app-main">
        {activeTab === 'home' && <Home onNavigate={nav} session={session} savedAvatarUrl={savedAvatarUrl} />}
        {activeTab === 'search' && <Search API_BASE_URL={import.meta.env.VITE_API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} setSelectedImageUrl={setSelectedImageUrl} session={session} showToast={showToast} snd={snd} />}
        {activeTab === 'upload' && <Upload API_BASE_URL={import.meta.env.VITE_API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} categories={categories} fetchCategories={() => fetchCategories(effectiveCloudinary)} session={session} showToast={showToast} snd={snd} />}
        {activeTab === 'blog' && <Blog onNavigate={nav} />}
        {activeTab === 'docs' && <Docs onNavigate={nav} />}
        {activeTab === 'explorer' && session && <FileExplorer session={session} API_BASE_URL={import.meta.env.VITE_API_BASE_URL} pineconeKey={effectivePinecone} cloudinarySecret={effectiveCloudinary} showToast={showToast} />}
        {activeTab === 'settings' && session && <Settings session={session} API_BASE_URL={import.meta.env.VITE_API_BASE_URL} pineconeKey={pineconeKey} setPineconeKey={setPineconeKey} cloudinarySecret={cloudinarySecret} setCloudinarySecret={setCloudinarySecret} onNavigate={nav} onAvatarUpdate={(url) => setSavedAvatarUrl(url)} onAccountDeleted={onAccountDeleted} showToast={showToast} snd={snd} />}
        {activeTab === 'admin' && session && isAdmin && <AdminPage session={session} />}
      </main>
      <Lightbox imageUrl={selectedImageUrl} onClose={() => setSelectedImageUrl(null)} />
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
      <Toast toast={toast} />
      <MuteButton isMuted={isMuted} onToggle={toggleMute} />
    </div>
  );
}