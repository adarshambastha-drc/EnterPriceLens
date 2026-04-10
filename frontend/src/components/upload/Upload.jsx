// src/features/upload/Upload.jsx
import React, { useEffect, useState, useRef } from 'react';
import { useLogger, logPageVisit } from '../../hooks/useLogger';
import { useUpload } from './hooks/useUpload';

import UploadForm from './components/UploadForm';
import UploadDropzone from './components/UploadDropzone';
import FaceWarningModal from './components/FaceWarningModal';

// 👇 Your EXACT original CSS file, moved into this folder
import './Upload.css';

export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories, session, isPersonalMode, showToast, snd }) {
  const [showFaceWarn, setShowFaceWarn] = useState(false);
  const inputRef = useRef(null);

  const toast = showToast || ((msg) => alert(msg));
  const beep  = snd || { success: () => {}, error: () => {}, upload: () => {} };
  const { logEvent } = useLogger(session, isPersonalMode, 'upload');

  const { state, actions } = useUpload({ 
    API_BASE_URL, pineconeKey, cloudinarySecret, session, fetchCategories, toast, beep, logEvent 
  });

  useEffect(() => { logPageVisit('upload', session?.user?.id, isPersonalMode, {}, session); }, []);

  return (
    <div className="center-wrap page-fade">
      {showFaceWarn && (
        <FaceWarningModal 
          cancelFaceOn={() => { actions.setDetectFaces(false); setShowFaceWarn(false); logEvent('upload.face_recognition_toggled', { enabled: false }); }} 
          confirmFaceOn={() => { actions.setDetectFaces(true); setShowFaceWarn(false); logEvent('upload.face_recognition_toggled', { enabled: true }); }} 
        />
      )}

      <div className="center-card">
        <div className="glass-card upload-glass">
          <div style={{ marginBottom: '28px' }}>
            <span className="section-eyebrow">// data ingestion</span>
            <h2 className="section-h2">Upload <span>Collection</span></h2>
            <p className="section-sub">Vectorize images into your Pinecone index for AI-powered search.</p>
          </div>

          <div className="upload-form-grid">
            <UploadForm state={state} actions={actions} categories={categories} session={session} setShowFaceWarn={setShowFaceWarn} />
            <UploadDropzone state={state} actions={actions} inputRef={inputRef} />
          </div>

          {state.isUploading ? (
            <div className="progress-wrap">
              <div className="progress-head"><span>Vectorizing &amp; Extracting Features…</span><span className="progress-pct">{state.uploadProgress}%</span></div>
              <div className="progress-bg"><div className="progress-fill" style={{ width: `${state.uploadProgress}%` }} /></div>
              <p className="progress-sub">
                {state.uploadProgress < 100 ? `Processing image ${Math.min(Math.ceil((state.uploadProgress / 95) * state.uploadFiles.length), state.uploadFiles.length)} of ${state.uploadFiles.length}…` : '✅ Finalising upload…'}
              </p>
            </div>
          ) : (
            <button className="btn-primary" style={{ marginTop: '28px' }} onClick={actions.handleUpload} disabled={state.uploadFiles.length === 0 || !state.categoryName}>
              ☁️&nbsp; Vectorize &amp; Upload {state.uploadFiles.length > 0 ? `${state.uploadFiles.length} Image${state.uploadFiles.length > 1 ? 's' : ''}` : 'Collection'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}