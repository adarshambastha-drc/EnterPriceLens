// src/components/pages/Upload/Upload.jsx
import React, { useState, useEffect, useRef } from 'react';
import { UploadDropZone } from './UploadDropZone';
import { FolderSelector } from './FolderSelector';
import { DrivePipeline } from './DrivePipeline';
import { UploadFaceWarningModal } from './UploadFaceWarningModal';
import { supabase } from '@/supabaseClient';
import { useLogger, logPageVisit } from '@/hooks/useLogger';
import { apiUpload } from '@/utils/api';
import './Upload.css';

export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories, session, showToast, snd }) {
  const [uploadFiles, setUploadFiles] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [detectFaces, setDetectFaces] = useState(false);
  const [showFaceWarn, setShowFaceWarn] = useState(false);
  const [drivePipeline, setDrivePipeline] = useState(null);
  const { logEvent } = useLogger(session, false, 'upload');
  const toast = showToast || ((msg) => alert(msg));
  const beep = snd || { success: () => {}, error: () => {}, upload: () => {} };

  useEffect(() => { logPageVisit('upload', session?.user?.id, false, {}, session); }, []);

  const addFiles = (newFiles) => {
    const imgs = newFiles.filter(f => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setUploadFiles(prev => {
      const existing = new Set(prev.map(f => f.name + f.size));
      return [...prev, ...imgs.filter(f => !existing.has(f.name + f.size))];
    });
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) {
      toast('Select images and enter a collection name.', 'error');
      return;
    }
    setIsUploading(true);
    setUploadProgress(0);
    const t0 = Date.now();
    let done = 0;
    const skipped = [];
    const total = uploadFiles.length;
    logEvent('upload.initiated', { folder: categoryName, file_count: total, detect_faces: detectFaces });
    try {
      for (const file of uploadFiles) {
        if (file.size > 10 * 1024 * 1024) {
          skipped.push({ name: file.name, reason: (file.size/1024/1024).toFixed(1) + ' MB — max 10 MB' });
          done++;
          setUploadProgress(Math.round((done / total) * 95));
          continue;
        }
        const fd = new FormData();
        fd.append('files', file);
        fd.append('folder_name', categoryName);
        fd.append('detect_faces', detectFaces);
        fd.append('user_pinecone_key', pineconeKey || '');
        fd.append('user_cloudinary_url', cloudinarySecret || '');
        fd.append('user_id', session?.user?.id || '');
        await apiUpload(fd);
        done++;
        setUploadProgress(Math.round((done / total) * 95));
      }
      if (session) {
        await supabase.from('user_folders').upsert(
          { user_id: session.user.id, folder_name: categoryName },
          { onConflict: 'user_id,folder_name' }
        );
      }
      setUploadProgress(100);
      await new Promise(r => setTimeout(r, 500));
      beep.upload();
      logEvent('upload.complete', { folder: categoryName, files_uploaded: done, duration_ms: Date.now() - t0 });
      if (skipped.length) toast(`✅ ${done} uploaded · ⚠️ ${skipped.length} skipped (too large)`, 'warning');
      else toast(`✅ Uploaded ${done} image${done > 1 ? 's' : ''} to "${categoryName}"!`, 'success');
      setUploadFiles([]);
      setCategoryName('');
      fetchCategories();
    } catch (err) {
      beep.error();
      logEvent('upload.error', { error: err.message });
      toast(`Upload failed: ${err.message}`, 'error');
    }
    setIsUploading(false);
    setUploadProgress(0);
  };

  const handleFaceToggle = (e) => {
    if (e.target.checked) setShowFaceWarn(true);
    else setDetectFaces(false);
  };
  const confirmFaceOn = () => { setDetectFaces(true); setShowFaceWarn(false); logEvent('upload.face_recognition_toggled', { enabled: true }); };
  const cancelFaceOn = () => { setDetectFaces(false); setShowFaceWarn(false); };

  return (
    <div className="center-wrap page-fade">
      <UploadFaceWarningModal show={showFaceWarn} onConfirm={confirmFaceOn} onCancel={cancelFaceOn} />
      <div className="center-card">
        <div className="glass-card upload-glass">
          <div style={{ marginBottom: '28px' }}>
            <span className="section-eyebrow">// data ingestion</span>
            <h2 className="section-h2">Upload <span>Collection</span></h2>
            <p className="section-sub">Vectorize images into your Pinecone index for AI-powered search.</p>
          </div>
          <div className="upload-form-grid">
            <FolderSelector
              categoryName={categoryName}
              setCategoryName={setCategoryName}
              categories={categories}
              detectFaces={detectFaces}
              handleFaceToggle={handleFaceToggle}
              isUploading={isUploading}
              drivePipeline={drivePipeline}
              session={session}
              setDrivePipeline={setDrivePipeline}
              addFiles={addFiles}
            />
            <UploadDropZone
              uploadFiles={uploadFiles}
              setUploadFiles={setUploadFiles}
              isUploading={isUploading}
            />
          </div>
          {isUploading ? (
            <div className="progress-wrap">
              <div className="progress-head"><span>Vectorizing &amp; Extracting Features…</span><span className="progress-pct">{uploadProgress}%</span></div>
              <div className="progress-bg"><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /></div>
              <p className="progress-sub">{uploadProgress < 100 ? `Processing image ${Math.min(Math.ceil((uploadProgress / 95) * uploadFiles.length), uploadFiles.length)} of ${uploadFiles.length}…` : '✅ Finalising upload…'}</p>
            </div>
          ) : (
            <button className="btn-primary" style={{ marginTop: '28px' }} onClick={handleUpload} disabled={uploadFiles.length === 0 || !categoryName}>
              ☁️&nbsp; Vectorize &amp; Upload {uploadFiles.length > 0 ? `${uploadFiles.length} Image${uploadFiles.length > 1 ? 's' : ''}` : 'Collection'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}