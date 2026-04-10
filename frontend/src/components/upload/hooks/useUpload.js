// src/features/upload/hooks/useUpload.js
import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';
import { openDrivePickerMulti } from '../utils/drivePicker';

export function useUpload({ API_BASE_URL, pineconeKey, cloudinarySecret, session, fetchCategories, toast, beep, logEvent }) {
  const [uploadFiles, setUploadFiles] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [detectFaces, setDetectFaces] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);
  const [drivePipeline, setDrivePipeline] = useState(null);

  useEffect(() => {
    if (uploadFiles.length === 0) { setUploadPreviews([]); return; }
    const urls = uploadFiles.slice(-3).map(f => URL.createObjectURL(f));
    setUploadPreviews(urls);
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  }, [uploadFiles]);

  const addFiles = (newFiles) => {
    const imgs = newFiles.filter(f => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setUploadFiles(prev => {
      const existing = new Set(prev.map(f => f.name + f.size));
      return [...prev, ...imgs.filter(f => !existing.has(f.name + f.size))];
    });
  };

  const getFilesFromEntry = async (entry) => {
    if (entry.isFile) return new Promise(res => entry.file(res));
    if (entry.isDirectory) {
      const reader = entry.createReader();
      const entries = [];
      const read = async () => {
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (batch.length > 0) { entries.push(...batch); await read(); }
      };
      await read();
      return (await Promise.all(entries.map(getFilesFromEntry))).flat();
    }
    return [];
  };

  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true); setDrivePipeline(null);
    logEvent('upload.drive_picker_opened');
    try {
      const accessToken = session.provider_token;
      if (!accessToken) { toast('Google Drive access requires re-signing in.', 'error'); setDriveLoading(false); return; }
      await openDrivePickerMulti(accessToken, (validFiles, skippedFiles) => {
        addFiles(validFiles); setDriveLoading(false); setDrivePipeline(null);
        if (skippedFiles?.length > 0) toast(`⚠️ ${skippedFiles.length} file(s) skipped (too large)`, 'error');
        logEvent('upload.drive_files_imported', { count: validFiles.length, skipped: skippedFiles?.length || 0 });
      }, setDrivePipeline);
    } catch (err) {
      toast('Could not open Google Drive.', 'error'); setDriveLoading(false); setDrivePipeline(null);
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return toast('Select images and enter a collection name.', 'error');
    setIsUploading(true); setUploadProgress(0);
    const _t0 = Date.now(); let done = 0; const skipped = []; const total = uploadFiles.length;
    logEvent('upload.initiated', { folder: categoryName, file_count: total, detect_faces: detectFaces });

    try {
      for (const file of uploadFiles) {
        if (file.size > 10 * 1024 * 1024) {
          skipped.push({ name: file.name, reason: 'Max 10 MB' }); done++;
          setUploadProgress(Math.round((done / total) * 95)); continue;
        }
        const fd = new FormData();
        fd.append('files', file); fd.append('folder_name', categoryName); fd.append('detect_faces', detectFaces);
        fd.append('user_pinecone_key', pineconeKey || ''); fd.append('user_cloudinary_url', cloudinarySecret || '');
        fd.append('user_id', session?.user?.id || '');

        const res = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: fd });
        if (!res.ok) {
          let errMsg = 'Upload failed.';
          try { const e = await res.json(); errMsg = e.detail || errMsg; } catch { /* ignore */ }
          if (res.status === 413 || errMsg.toLowerCase().includes('large')) skipped.push({ name: file.name, reason: 'Too large' });
          else throw new Error(errMsg);
        } else done++;
        setUploadProgress(Math.round(((done + skipped.length) / total) * 95));
      }

      if (session) await supabase.from('user_folders').upsert({ user_id: session.user.id, folder_name: categoryName }, { onConflict: 'user_id,folder_name' });
      setUploadProgress(100); await new Promise(r => setTimeout(r, 500)); beep.upload();
      toast(`✅ Uploaded ${done} images to "${categoryName}"!`, 'success');
      setUploadFiles([]); setCategoryName(''); fetchCategories();
    } catch (err) {
      beep.error(); toast(`Upload failed: ${err.message}`, 'error');
    }
    setIsUploading(false); setUploadProgress(0);
  };

  return { state: { uploadFiles, categoryName, isUploading, uploadProgress, uploadPreviews, detectFaces, driveLoading, drivePipeline }, actions: { setCategoryName, setDetectFaces, addFiles, getFilesFromEntry, handleDrivePick, handleUpload, setUploadFiles } };
}