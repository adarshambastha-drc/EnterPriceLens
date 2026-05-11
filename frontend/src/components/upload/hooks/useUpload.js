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

  // Resize images client-side before upload. Images wider/taller than
  // MAX_UPLOAD_PX are scaled down while preserving aspect ratio, then
  // re-encoded as JPEG at UPLOAD_QUALITY. A 4032×3024 shot (~4 MB) shrinks
  // to 1600×1200 (~350 KB) — ~10× smaller payload. The backend and
  // Cloudinary resize further anyway, so face/object AI accuracy is
  // unaffected. Falls back to the original file on any canvas error.
  const MAX_UPLOAD_PX = 1600;
  const UPLOAD_QUALITY = 0.78;

  const resizeImage = (file) => new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const { naturalWidth: w, naturalHeight: h } = img;
      if (Math.max(w, h) <= MAX_UPLOAD_PX) { resolve(file); return; }
      const ratio = MAX_UPLOAD_PX / Math.max(w, h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => resolve(blob ? new File([blob], file.name, { type: 'image/jpeg' }) : file),
        'image/jpeg',
        UPLOAD_QUALITY
      );
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(file); };
    img.src = objectUrl;
  });

  // Send files in chunks of CHUNK_SIZE per request, with up to MAX_PARALLEL
  // chunks in flight at once. Each request hits /api/upload with multiple
  // files in the FormData — the backend already processes that list in
  // parallel (one Cloudinary upload per file + AI inference fan-out gated
  // by the server-side semaphore). This is dramatically faster than firing
  // one HTTP request per file: a 10-photo upload that took ~2 min serial
  // drops to ~25–35 s because (a) the per-file network/handshake/Pinecone
  // overhead happens once per chunk instead of once per file, and (b) the
  // backend can schedule AI work across the whole chunk instead of seeing
  // each photo as an isolated request.
  const CHUNK_SIZE = 8;
  const MAX_PARALLEL_CHUNKS = 2;

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return toast('Select images and enter a collection name.', 'error');
    setIsUploading(true); setUploadProgress(0);
    const _t0 = Date.now();
    const skipped = [];
    const total = uploadFiles.length;
    logEvent('upload.initiated', { folder: categoryName, file_count: total, detect_faces: detectFaces });

    // Filter out oversize files up front so they don't poison the chunk.
    const accepted = [];
    for (const f of uploadFiles) {
      if (f.size > 10 * 1024 * 1024) skipped.push({ name: f.name, reason: 'Max 10 MB' });
      else accepted.push(f);
    }

    // Resize all accepted files concurrently in the browser before any
    // network I/O starts. Canvas ops are CPU-bound but fast (~20–50 ms
    // per image), and running them in parallel via Promise.all overlaps
    // the decode/draw work across all files at once.
    const resized = await Promise.all(accepted.map(resizeImage));

    // Build chunks
    const chunks = [];
    for (let i = 0; i < resized.length; i += CHUNK_SIZE) {
      chunks.push(resized.slice(i, i + CHUNK_SIZE));
    }

    let done = 0;
    let aborted = false;
    let abortReason = '';

    // XHR gives us upload.onprogress events every ~50 ms as bytes transmit.
    // We track bytes per chunk index so parallel in-flight chunks both
    // contribute to the bar rather than only updating at completion.
    const totalBytes = resized.reduce((sum, f) => sum + f.size, 0) || 1;
    const bytesConfirmed = { value: 0 };  // bytes from fully completed chunks
    const bytesInFlight  = {};            // chunkIdx → bytes sent so far in XHR

    const refreshProgress = () => {
      const inFlight = Object.values(bytesInFlight).reduce((s, b) => s + b, 0);
      setUploadProgress(Math.min(95, Math.round(((bytesConfirmed.value + inFlight) / totalBytes) * 95)));
    };

    const sendChunk = (chunk, chunkIdx) => new Promise((resolve, reject) => {
      const fd = new FormData();
      for (const file of chunk) fd.append('files', file);
      fd.append('folder_name', categoryName);
      fd.append('detect_faces', detectFaces);
      fd.append('user_pinecone_key', pineconeKey || '');
      fd.append('user_cloudinary_url', cloudinarySecret || '');
      fd.append('user_id', session?.user?.id || '');

      bytesInFlight[chunkIdx] = 0;
      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) { bytesInFlight[chunkIdx] = e.loaded; refreshProgress(); }
      };
      xhr.onload = () => {
        delete bytesInFlight[chunkIdx];
        if (xhr.status >= 200 && xhr.status < 300) {
          bytesConfirmed.value += chunk.reduce((s, f) => s + f.size, 0);
          done += chunk.length;
          refreshProgress();
          resolve();
        } else {
          let errMsg = 'Upload failed.';
          try { const e = JSON.parse(xhr.responseText); errMsg = e.detail || errMsg; } catch { /* ignore */ }
          if (xhr.status === 413 || errMsg.toLowerCase().includes('large')) {
            for (const f of chunk) skipped.push({ name: f.name, reason: 'Too large' });
            resolve();
          } else {
            reject(new Error(errMsg));
          }
        }
      };
      xhr.onerror = () => { delete bytesInFlight[chunkIdx]; reject(new Error('Network error')); };
      xhr.open('POST', `${API_BASE_URL}/api/upload`);
      xhr.send(fd);
    });

    // Run up to MAX_PARALLEL_CHUNKS chunks in parallel, queuing the rest.
    const runChunkPool = async () => {
      let next = 0;
      const workers = [];
      const launch = async () => {
        while (next < chunks.length && !aborted) {
          const idx = next++;
          try {
            await sendChunk(chunks[idx], idx);
          } catch (err) {
            aborted = true;
            abortReason = err.message;
            break;
          }
        }
      };
      for (let i = 0; i < Math.min(MAX_PARALLEL_CHUNKS, chunks.length); i++) workers.push(launch());
      await Promise.all(workers);
    };

    try {
      await runChunkPool();
      if (aborted) throw new Error(abortReason);

      if (session) await supabase.from('user_folders').upsert({ user_id: session.user.id, folder_name: categoryName }, { onConflict: 'user_id,folder_name' });
      setUploadProgress(100); await new Promise(r => setTimeout(r, 500)); beep.upload();
      const elapsed = Math.round((Date.now() - _t0) / 1000);
      toast(`✅ Uploaded ${done} images to "${categoryName}" in ${elapsed}s${skipped.length ? ` (${skipped.length} skipped)` : ''}`, 'success');
      setUploadFiles([]); setCategoryName(''); fetchCategories();
    } catch (err) {
      beep.error(); toast(`Upload failed: ${err.message}`, 'error');
    }
    setIsUploading(false); setUploadProgress(0);
  };

  return { state: { uploadFiles, categoryName, isUploading, uploadProgress, uploadPreviews, detectFaces, driveLoading, drivePipeline }, actions: { setCategoryName, setDetectFaces, addFiles, getFilesFromEntry, handleDrivePick, handleUpload, setUploadFiles } };
}