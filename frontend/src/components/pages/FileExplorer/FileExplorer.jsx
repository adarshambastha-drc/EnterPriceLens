// src/components/pages/FileExplorer/FileExplorer.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { FolderList } from './FolderList';
import { ImageGrid } from './ImageGrid';
import { DeleteImageModal, DeleteFolderModal } from './DeleteConfirmModal';
import { apiDeleteImage, apiDeleteFolder, apiGetCategories, apiGetFolderImages } from '@/utils/api';
import './FileExplorer.css';

export default function FileExplorer({ session, API_BASE_URL, pineconeKey, cloudinarySecret, showToast }) {
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [images, setImages] = useState([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [deleteImgTarget, setDeleteImgTarget] = useState(null);
  const [isDeletingImg, setIsDeletingImg] = useState(false);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState(null);
  const [folderImageCount, setFolderImageCount] = useState(0);
  const [isDeletingFolder, setIsDeletingFolder] = useState(false);
  const hasKeys = !!(pineconeKey && cloudinarySecret);

  const toast = showToast || ((msg, type) => alert(msg));

  const loadFolders = useCallback(async () => {
    if (!session || !hasKeys) { setLoadingFolders(false); return; }
    setLoadingFolders(true);
    try {
      const cats = await apiGetCategories(cloudinarySecret);
      const cloudinaryFolders = cats.map(name => ({ folder_name: name, from_cloudinary: true }));
      setFolders(cloudinaryFolders);
    } catch {
      const { data } = await supabase.from('user_folders').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false });
      setFolders(data || []);
    }
    setLoadingFolders(false);
  }, [session, hasKeys, cloudinarySecret]);

  const loadImages = async (folderName, cursor = '', append = false) => {
    if (!hasKeys) return;
    if (append) setLoadingMore(true);
    else { setLoadingImages(true); setImages([]); }
    try {
      const { images: imgs, nextCursor: nc } = await apiGetFolderImages(cloudinarySecret, folderName, cursor, 60);
      setImages(prev => append ? [...prev, ...imgs] : imgs);
      setNextCursor(nc);
      setHasMore(!!nc);
    } catch (err) { toast('❌ ' + err.message, 'error'); }
    if (append) setLoadingMore(false);
    else setLoadingImages(false);
  };

  useEffect(() => { loadFolders(); }, [loadFolders]);

  const handleSelectFolder = (folder) => {
    setSelectedFolder(folder);
    setNextCursor('');
    setHasMore(false);
    loadImages(folder.folder_name);
  };

  const confirmDeleteImage = async () => {
    if (!deleteImgTarget) return;
    setIsDeletingImg(true);
    try {
      await apiDeleteImage(pineconeKey, cloudinarySecret, deleteImgTarget.url, deleteImgTarget.public_id);
      setImages(prev => prev.filter(img => img.url !== deleteImgTarget.url));
      toast('🗑️ Image deleted successfully!');
    } catch (err) { toast('❌ ' + err.message, 'error'); }
    setIsDeletingImg(false);
    setDeleteImgTarget(null);
  };

  const requestDeleteFolder = async (folder, e) => {
    e.stopPropagation();
    try {
      const { images: imgs } = await apiGetFolderImages(cloudinarySecret, folder.folder_name, '', 1000);
      setFolderImageCount(imgs.length);
    } catch { setFolderImageCount(0); }
    setDeleteFolderTarget(folder);
  };

  const confirmDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setIsDeletingFolder(true);
    try {
      await apiDeleteFolder(pineconeKey, cloudinarySecret, deleteFolderTarget.folder_name);
      await supabase.from('user_folders').delete().eq('user_id', session.user.id).eq('folder_name', deleteFolderTarget.folder_name);
      setFolders(prev => prev.filter(f => f.folder_name !== deleteFolderTarget.folder_name));
      if (selectedFolder?.folder_name === deleteFolderTarget.folder_name) { setSelectedFolder(null); setImages([]); }
      toast('🗑️ Folder deleted successfully!');
    } catch (err) { toast('❌ ' + err.message, 'error'); }
    setIsDeletingFolder(false);
    setDeleteFolderTarget(null);
  };

  if (!session) return <div className="explorer-page page-fade"><div className="explorer-locked"><div className="explorer-lock-icon">🔒</div><h2>Sign in to access File Explorer</h2></div></div>;
  if (!hasKeys) return <div className="explorer-page page-fade"><div className="explorer-locked"><div className="explorer-lock-icon">⚙️</div><h2>Configure API Keys First</h2><p>Go to <strong>Settings → Configuration</strong> to add your Pinecone and Cloudinary keys.</p></div></div>;

  return (
    <div className="explorer-page page-fade">
      <DeleteImageModal image={deleteImgTarget} onConfirm={confirmDeleteImage} onCancel={() => setDeleteImgTarget(null)} isDeleting={isDeletingImg} />
      <DeleteFolderModal folder={deleteFolderTarget} imageCount={folderImageCount} onConfirm={confirmDeleteFolder} onCancel={() => setDeleteFolderTarget(null)} isDeleting={isDeletingFolder} />
      <div className="explorer-layout">
        <aside className="explorer-sidebar">
          <div className="explorer-sidebar-header"><span className="section-eyebrow">// collections</span><h3 className="explorer-sidebar-title">Your Folders</h3></div>
          <FolderList folders={folders} selectedFolder={selectedFolder} onSelectFolder={handleSelectFolder} onDeleteFolder={requestDeleteFolder} loading={loadingFolders} />
        </aside>
        <main className="explorer-main">
          {!selectedFolder ? (
            <div className="explorer-no-folder"><div className="explorer-no-folder-icon">👈</div><h2>Select a folder to view images</h2><p>Choose a collection from the sidebar.</p></div>
          ) : loadingImages ? (
            <div className="explorer-loading main-loading"><div className="explorer-spinner large" /><span>Loading images…</span></div>
          ) : images.length === 0 ? (
            <div className="explorer-no-folder"><div className="explorer-no-folder-icon">🏜️</div><h2>No images in "{selectedFolder.folder_name}"</h2><p>Upload images to this folder to see them here.</p></div>
          ) : (
            <>
              <div className="explorer-main-header"><h2 className="explorer-folder-title">📁 {selectedFolder.folder_name}</h2><span className="explorer-count-badge">{images.length}{hasMore ? '+' : ''} images</span></div>
              <ImageGrid images={images} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={() => loadImages(selectedFolder.folder_name, nextCursor, true)} onDeleteImage={setDeleteImgTarget} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}