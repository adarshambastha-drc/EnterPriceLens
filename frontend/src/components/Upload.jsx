import React, { useState, useRef, useEffect } from 'react';
import './Upload.css';
export default function Upload({ API_BASE_URL, pineconeKey, cloudinarySecret, categories, fetchCategories }) {
  const [uploadFiles, setUploadFiles] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [detectFaces, setDetectFaces] = useState(true);
  
  // Restored Drag State
  const [isDragUpload, setIsDragUpload] = useState(false);
  const uploadInputRef = useRef(null);

  useEffect(() => {
    if (uploadFiles.length === 0) { setUploadPreviews([]); return; }
    const filesToShow = uploadFiles.slice(-3);
    const urls = filesToShow.map(file => URL.createObjectURL(file));
    setUploadPreviews(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [uploadFiles]);

  const getFilesFromEntry = async (entry) => {
    if (entry.isFile) return new Promise((resolve) => entry.file(resolve));
    if (entry.isDirectory) {
      const dirReader = entry.createReader();
      const entries = [];
      const readAllEntries = async () => {
        const batch = await new Promise((resolve, reject) => dirReader.readEntries(resolve, reject));
        if (batch.length > 0) { entries.push(...batch); await readAllEntries(); }
      };
      await readAllEntries();
      const filesPromises = entries.map((e) => getFilesFromEntry(e));
      const filesArrays = await Promise.all(filesPromises);
      return filesArrays.flat();
    }
    return [];
  };

  const handleUploadDrop = async (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDragUpload(false);
    const items = e.dataTransfer.items;
    let newFiles = [];
    if (items) {
      const promises = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i].webkitGetAsEntry();
        if (item) promises.push(getFilesFromEntry(item));
      }
      const filesArrays = await Promise.all(promises);
      newFiles = filesArrays.flat().filter(f => f.type.startsWith('image/'));
    } else {
      newFiles = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    }
    if (newFiles.length > 0) {
      setUploadFiles(prev => {
         const existingNames = new Set(prev.map(f => f.name + f.size));
         const uniqueNew = newFiles.filter(f => !existingNames.has(f.name + f.size));
         return [...prev, ...uniqueNew];
      });
    }
  };

  const handleUploadChange = (e) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).filter(f => f.type.startsWith('image/'));
      setUploadFiles(prev => {
         const existingNames = new Set(prev.map(f => f.name + f.size));
         const uniqueNew = newFiles.filter(f => !existingNames.has(f.name + f.size));
         return [...prev, ...uniqueNew];
      });
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return alert("Select files and a category name.");
    setIsUploading(true); setUploadProgress(0);
    
    const totalFiles = uploadFiles.length;
    let processedCount = 0;

    try {
      for (let i = 0; i < totalFiles; i++) {
        const formData = new FormData();
        formData.append("files", uploadFiles[i]); 
        formData.append("folder_name", categoryName);
        formData.append("detect_faces", detectFaces); 
        formData.append("user_pinecone_key", pineconeKey || "");
        formData.append("user_cloudinary_url", cloudinarySecret || "");

        const res = await fetch(`${API_BASE_URL}/api/upload`, { method: "POST", body: formData });
        if (!res.ok) throw new Error("Upload crashed.");
        
        processedCount++;
        setUploadProgress(Math.round((processedCount / totalFiles) * 100));
      }
      alert(`Successfully uploaded ${processedCount} images!`);
      setUploadFiles([]); setCategoryName('');
      fetchCategories(); 
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    }
    setIsUploading(false); setUploadProgress(0);
  };

  return (
    <div className="upload-view-center animate-fade-in">
      <div className="glass-panel upload-card">
        <div className="upload-header">
          <h2 className="section-title">Ingest New Data</h2>
          <p className="section-desc">Vectorize multiple images or entire folders into the FAISS/Pinecone index.</p>
        </div>
        
        <div className="upload-form-grid">
          <div className="upload-left">
            <label className="input-label">Destination Folder</label>
            <input 
              type="text" 
              className="text-input mb-4" 
              placeholder="Type new folder name..." 
              value={categoryName} 
              onChange={(e) => setCategoryName(e.target.value)} 
            />
            {categories.length > 0 && (
              <div className="dropdown-wrapper">
                <label className="input-label-sm">Or select existing:</label>
                <select 
                  className="glass-select" 
                  onChange={(e) => setCategoryName(e.target.value)} 
                  value={categories.includes(categoryName) ? categoryName : ""}
                >
                  <option value="" disabled>-- Choose a Folder --</option>
                  {categories.map(cat => <option key={cat} value={cat}>📁 {cat}</option>)}
                </select>
              </div>
            )}
          </div>

          <div className="upload-right">
            <div 
              className={`file-drop-area h-upload ${isDragUpload ? 'drag-active' : ''}`} 
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragUpload(true); }} 
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragUpload(false); }} 
              onDrop={handleUploadDrop} 
              onClick={() => uploadInputRef.current.click()}
            >
              {uploadFiles.length > 0 ? (
                <>
                  <button className="clear-upload-btn" onClick={(e) => { e.stopPropagation(); setUploadFiles([]); }}>✕</button>
                  <div className="stacked-preview-container">
                    {uploadPreviews.map((url, idx) => {
                      const pos = 3 - uploadPreviews.length + idx; 
                      return <img key={idx} src={url} alt="Staged" className={`stacked-img img-pos-${pos}`} />;
                    })}
                    <div className="stack-badge">{uploadFiles.length}</div>
                  </div>
                  <p className="primary-desc text-success mt-2">Images Staged</p>
                  <p className="staged-filenames">
                    {uploadFiles.slice(-3).map(f => f.name).join(', ')}
                    {uploadFiles.length > 3 ? ` ...and ${uploadFiles.length - 3} more` : ''}
                  </p>
                </>
              ) : (
                <>
                  <div className="upload-icon text-success">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                  </div>
                  <p className="primary-desc">Drag & Drop Folders</p>
                  <p className="secondary-desc">or click to browse files</p>
                </>
              )}
              <input type="file" multiple ref={uploadInputRef} style={{ display: 'none' }} onChange={handleUploadChange} accept="image/*" />
            </div>
          </div>
        </div>

        <div className="toggle-container" style={{ marginTop: "20px", marginBottom: "15px", display: "flex", alignItems: "center", gap: "10px", justifyContent: "center", opacity: isUploading ? 0.5 : 1, pointerEvents: isUploading ? "none" : "auto" }}>
          <input 
            type="checkbox" 
            id="uploadFaceToggle" 
            checked={detectFaces} 
            onChange={(e) => setDetectFaces(e.target.checked)} 
            disabled={isUploading} 
            style={{ width: "18px", height: "18px", accentColor: "var(--success)", cursor: isUploading ? "not-allowed" : "pointer" }} 
          />
          <label htmlFor="uploadFaceToggle" style={{ fontSize: "0.95rem", color: "var(--text-main)", cursor: isUploading ? "not-allowed" : "pointer", fontWeight: "600" }}>
            Enable Facial Recognition (Slower)
          </label>
        </div>

        {isUploading ? (
          <div className="progress-container mt-4">
            <div className="progress-header">
              <span>Vectorizing & Extracting AI Features...</span>
              <span className="progress-percentage">{uploadProgress}%</span>
            </div>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }}></div>
            </div>
          </div>
        ) : (
          <button className="btn btn-success btn-large w-full upload-submit-btn" onClick={handleUpload} disabled={uploadFiles.length === 0}>
            Process & Upload Batch
          </button>
        )}
      </div>
    </div>
  );
}