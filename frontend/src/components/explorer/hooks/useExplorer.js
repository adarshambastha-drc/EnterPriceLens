// src/features/explorer/hooks/useExplorer.js
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';

export function useExplorer({ session, API_BASE_URL, pineconeKey, cloudinarySecret }) {
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [images, setImages] = useState([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [toast, setToast] = useState(null);

  const [deleteImgTarget, setDeleteImgTarget] = useState(null);
  const [isDeletingImg, setIsDeletingImg] = useState(false);

  const [deleteFolderTarget, setDeleteFolderTarget] = useState(null);
  const [folderImageCount, setFolderImageCount] = useState(0);
  const [isDeletingFolder, setIsDeletingFolder] = useState(false);

  // Multi-select
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedUrls, setSelectedUrls] = useState(new Set());
  const [anchorUrl, setAnchorUrl] = useState(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const hasKeys = !!(pineconeKey && cloudinarySecret);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadFolders = useCallback(async () => {
    if (!session || !hasKeys) { setLoadingFolders(false); return; }
    setLoadingFolders(true);
    try {
      const fd = new FormData(); fd.append('user_cloudinary_url', cloudinarySecret);
      const res = await fetch(`${API_BASE_URL}/api/categories`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Failed to load folders');
      const data = await res.json();
      setFolders((data.categories || []).map(name => ({ folder_name: name, from_cloudinary: true })));
    } catch (err) {
      const { data } = await supabase.from('user_folders').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false });
      setFolders(data || []);
    }
    setLoadingFolders(false);
  }, [session, hasKeys, cloudinarySecret, API_BASE_URL]);

  useEffect(() => { loadFolders(); }, [loadFolders]);

  const loadImages = async (folderName, cursor = '', append = false) => {
    if (!hasKeys) return;
    append ? setLoadingMore(true) : (() => { setLoadingImages(true); setImages([]); })();
    try {
      const fd = new FormData(); fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('folder_name', folderName); fd.append('next_cursor', cursor); fd.append('page_size', '60');
      const res = await fetch(`${API_BASE_URL}/api/cloudinary/folder-images`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Failed to load images');
      const data = await res.json();
      setImages(prev => append ? [...prev, ...(data.images || [])] : (data.images || []));
      setNextCursor(data.next_cursor || ''); setHasMore(!!data.next_cursor);
    } catch (err) { showToast('❌ ' + err.message, 'error'); }
    append ? setLoadingMore(false) : setLoadingImages(false);
  };

  const handleSelectFolder = (folder) => {
    setSelectedFolder(folder); setNextCursor(''); setHasMore(false); loadImages(folder.folder_name);
    setSelectionMode(false); setSelectedUrls(new Set()); setAnchorUrl(null); setBulkDeleteConfirm(false);
  };

  const toggleSelectionMode = () => {
    setSelectionMode(prev => !prev);
    setSelectedUrls(new Set());
    setAnchorUrl(null);
    setBulkDeleteConfirm(false);
  };

  const toggleImageSelect = (img) => {
    setSelectedUrls(prev => {
      const next = new Set(prev);
      if (next.has(img.url)) { next.delete(img.url); } else { next.add(img.url); }
      return next;
    });
    setAnchorUrl(img.url);
    setBulkDeleteConfirm(false);
  };

  // Shift+click extends selection between the previous anchor and the
  // currently-clicked image (inclusive). Works regardless of whether the
  // explicit selection-mode toggle is on, so a user can build a selection
  // straight from the gallery without entering a special mode first.
  const rangeSelect = (img) => {
    setBulkDeleteConfirm(false);
    if (!anchorUrl) {
      setSelectedUrls(prev => new Set(prev).add(img.url));
      setAnchorUrl(img.url);
      return;
    }
    const anchorIdx = images.findIndex(it => it.url === anchorUrl);
    const targetIdx = images.findIndex(it => it.url === img.url);
    if (anchorIdx === -1 || targetIdx === -1) {
      setSelectedUrls(prev => new Set(prev).add(img.url));
      return;
    }
    const lo = Math.min(anchorIdx, targetIdx);
    const hi = Math.max(anchorIdx, targetIdx);
    setSelectedUrls(prev => {
      const next = new Set(prev);
      for (let k = lo; k <= hi; k++) next.add(images[k].url);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedUrls(new Set(images.map(img => img.url)));
    setAnchorUrl(images[0]?.url || null);
    setBulkDeleteConfirm(false);
  };

  const clearSelection = () => {
    setSelectedUrls(new Set());
    setAnchorUrl(null);
    setBulkDeleteConfirm(false);
  };

  const bulkDelete = async () => {
    const toDelete = images.filter(img => selectedUrls.has(img.url));
    if (!toDelete.length) return;
    setIsBulkDeleting(true);
    let deleted = 0;
    for (const img of toDelete) {
      try {
        const fd = new FormData();
        fd.append('user_pinecone_key', pineconeKey);
        fd.append('user_cloudinary_url', cloudinarySecret);
        fd.append('image_url', img.url);
        fd.append('public_id', img.public_id);
        const res = await fetch(`${API_BASE_URL}/api/delete-image`, { method: 'POST', body: fd });
        if (res.ok) {
          deleted++;
          setImages(prev => prev.filter(i => i.url !== img.url));
        }
      } catch { /* continue on individual failure */ }
    }
    setSelectedUrls(new Set());
    setAnchorUrl(null);
    setSelectionMode(false);
    setIsBulkDeleting(false);
    setBulkDeleteConfirm(false);
    showToast(`🗑️ Deleted ${deleted} image${deleted !== 1 ? 's' : ''}`);
  };

  const bulkDownload = async () => {
    const toDownload = images.filter(img => selectedUrls.has(img.url));
    if (!toDownload.length) return;
    showToast(`⬇️ Downloading ${toDownload.length} image${toDownload.length !== 1 ? 's' : ''}…`);
    for (const img of toDownload) {
      const filename = (img.public_id || img.url).split('/').pop() || `image-${Date.now()}.jpg`;
      try {
        const res = await fetch(img.url, { mode: 'cors', credentials: 'omit' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      } catch {
        // CORS blocked the fetch — fall back to Cloudinary's `fl_attachment`
        // flag, which forces a Content-Disposition: attachment response so
        // the browser saves the file instead of opening a new tab.
        const fallback = img.url.includes('/upload/')
          ? img.url.replace('/upload/', '/upload/fl_attachment/')
          : img.url;
        const a = document.createElement('a');
        a.href = fallback;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      await new Promise(r => setTimeout(r, 120));
    }
  };

  const confirmDeleteImage = async () => {
    if (!deleteImgTarget) return;
    setIsDeletingImg(true);
    try {
      const fd = new FormData(); fd.append('user_pinecone_key', pineconeKey); fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('image_url', deleteImgTarget.url); fd.append('public_id', deleteImgTarget.public_id);
      const res = await fetch(`${API_BASE_URL}/api/delete-image`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error((await res.json()).detail || 'Delete failed');
      setImages(prev => prev.filter(img => img.url !== deleteImgTarget.url));
      showToast('🗑️ Image deleted successfully!');
    } catch (err) { showToast('❌ ' + err.message, 'error'); }
    setIsDeletingImg(false); setDeleteImgTarget(null);
  };

  const requestDeleteFolder = async (folder, e) => {
    e.stopPropagation();
    try {
      const fd = new FormData(); fd.append('user_cloudinary_url', cloudinarySecret); fd.append('folder_name', folder.folder_name);
      const res = await fetch(`${API_BASE_URL}/api/cloudinary/folder-images`, { method: 'POST', body: fd });
      setFolderImageCount(res.ok ? (await res.json()).images?.length || 0 : 0);
    } catch { setFolderImageCount(0); }
    setDeleteFolderTarget(folder);
  };

  const confirmDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setIsDeletingFolder(true);
    try {
      const fd = new FormData(); fd.append('user_pinecone_key', pineconeKey); fd.append('user_cloudinary_url', cloudinarySecret); fd.append('folder_name', deleteFolderTarget.folder_name);
      const res = await fetch(`${API_BASE_URL}/api/delete-folder`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error((await res.json()).detail || 'Folder delete failed');
      await supabase.from('user_folders').delete().eq('user_id', session.user.id).eq('folder_name', deleteFolderTarget.folder_name);
      setFolders(prev => prev.filter(f => f.folder_name !== deleteFolderTarget.folder_name));
      if (selectedFolder?.folder_name === deleteFolderTarget.folder_name) { setSelectedFolder(null); setImages([]); }
      showToast('🗑️ Folder deleted successfully!');
    } catch (err) { showToast('❌ ' + err.message, 'error'); }
    setIsDeletingFolder(false); setDeleteFolderTarget(null);
  };

  return {
    state: {
      folders, selectedFolder, images, loadingFolders, loadingImages, loadingMore, nextCursor, hasMore, toast,
      deleteImgTarget, isDeletingImg, deleteFolderTarget, folderImageCount, isDeletingFolder, hasKeys,
      selectionMode, selectedUrls, isBulkDeleting, bulkDeleteConfirm,
    },
    actions: {
      loadImages, handleSelectFolder, confirmDeleteImage, requestDeleteFolder, confirmDeleteFolder,
      setDeleteImgTarget, setDeleteFolderTarget,
      toggleSelectionMode, toggleImageSelect, rangeSelect, selectAll, clearSelection,
      bulkDelete, bulkDownload, setBulkDeleteConfirm,
    }
  };
}