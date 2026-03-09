// src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// --- PRODUCTION API URL ---
// Change this to match your exact Hugging Face Space URL
const API_BASE_URL = "https://adarshdrc-visual-search-api.hf.space"; 

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [activeTab, setActiveTab] = useState('home'); 
  
  const [queryFile, setQueryFile] = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [minScore, setMinScore] = useState(55);
  const [results, setResults] = useState([]);
  
  const [uploadFiles, setUploadFiles] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [categories, setCategories] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [selectedImageUrl, setSelectedImageUrl] = useState(null);
  const [isDragSearch, setIsDragSearch] = useState(false);
  const [isDragUpload, setIsDragUpload] = useState(false);
  const [uploadPreviews, setUploadPreviews] = useState([]);
  const [zoomScale, setZoomScale] = useState(1);

  // --- NEW: Fast Mode Toggle State ---
  const [detectFaces, setDetectFaces] = useState(true);

  const searchInputRef = useRef(null);
  const uploadInputRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Fetch Categories from Cloudinary via Hugging Face Backend
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/categories`);
        const data = await res.json();
        if (data.categories && data.categories.length > 0) {
          setCategories(data.categories);
        }
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    if (uploadFiles.length === 0) {
      setUploadPreviews([]);
      return;
    }
    const filesToShow = uploadFiles.slice(-3);
    const urls = filesToShow.map(file => URL.createObjectURL(file));
    setUploadPreviews(urls);
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [uploadFiles]);

  useEffect(() => {
    if (selectedImageUrl) setZoomScale(1);
  }, [selectedImageUrl]);

  const toggleTheme = () => setTheme(theme === 'light' ? 'dark' : 'light');

  const handleWheel = (e) => {
    setZoomScale(prev => {
      const zoomChange = e.deltaY < 0 ? 0.15 : -0.15;
      return Math.min(Math.max(prev + zoomChange, 0.5), 5);
    });
  };

  const getFilesFromEntry = async (entry) => {
    if (entry.isFile) {
      return new Promise((resolve) => entry.file(resolve));
    } else if (entry.isDirectory) {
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

  const handleSearchDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDragSearch(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        setQueryFile(file); setQueryPreview(URL.createObjectURL(file));
      } else alert("Please drop an image file.");
    }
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

  const handleQueryChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setQueryFile(e.target.files[0]);
      setQueryPreview(URL.createObjectURL(e.target.files[0]));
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

  const handleSearch = async () => {
    if (!queryFile) return alert("Please select an image to search.");
    setIsSearching(true);
    
    // --- UPDATED: Passing the Fast Mode setting to the backend ---
    const formData = new FormData();
    formData.append("file", queryFile);
    formData.append("detect_faces", detectFaces); 
    
    try {
      const res = await fetch(`${API_BASE_URL}/api/search`, { method: "POST", body: formData });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Server crashed during search.");
      }
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error(err); alert(`Search failed: ${err.message}`);
    }
    setIsSearching(false);
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return alert("Select files and a category name.");
    setIsUploading(true);
    setUploadProgress(0);
    
    const totalFiles = uploadFiles.length;
    let processedCount = 0;

    try {
      for (let i = 0; i < totalFiles; i++) {
        // --- UPDATED: Passing the Fast Mode setting to the backend for every file ---
        const formData = new FormData();
        formData.append("files", uploadFiles[i]); 
        formData.append("folder_name", categoryName);
        formData.append("detect_faces", detectFaces); 

        const res = await fetch(`${API_BASE_URL}/api/upload`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.detail || `Server crashed on file ${uploadFiles[i].name}`);
        }

        processedCount++;
        setUploadProgress(Math.round((processedCount / totalFiles) * 100));
      }

      await new Promise(resolve => setTimeout(resolve, 500));

      alert(`Successfully vectorized & uploaded ${processedCount} images!`);
      setUploadFiles([]);
      if (!categories.includes(categoryName)) setCategories([...categories, categoryName]);
      setCategoryName('');
    } catch (err) {
      console.error(err); 
      alert(`Upload failed at image ${processedCount + 1}: ${err.message}`);
    }
    
    setIsUploading(false);
    setUploadProgress(0);
  };

  const displayedResults = results.filter(res => Math.round(res.score * 100) >= minScore);

  return (
    <div className="app-wrapper">
      <div className="ambient-glow glow-1"></div>
      <div className="ambient-glow glow-2"></div>

      <div className="app-container">
        <header className="header-container glass-panel">
          <div className="logo-section">
            <svg className="app-logo" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h1 className="title">Enterprise Lens</h1>
          </div>

          <nav className="tab-navigation">
            <button className={`tab-btn ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>
              <span className="tab-icon">🏠</span> Home
            </button>
            <button className={`tab-btn ${activeTab === 'search' ? 'active' : ''}`} onClick={() => setActiveTab('search')}>
              <span className="tab-icon">🔍</span> Smart Search
            </button>
            <button className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`} onClick={() => setActiveTab('upload')}>
              <span className="tab-icon">☁️</span> Upload Data
            </button>
          </nav>

          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
        </header>

        {/* --- TAB 0: HOME VIEW --- */}
        {activeTab === 'home' && (
          <div className="home-view animate-fade-in">
            <div className="home-hero glass-panel">
              <div className="hero-badge">System Overview</div>
              <h1 className="hero-title">Next-Gen Visual Search Engine</h1>
              <p className="hero-desc">
                Enterprise Lens utilizes a state-of-the-art <strong>Two-Lane AI Architecture</strong> to process massive image datasets. 
                By separating human biometrics from object semantics, it achieves unparalleled precision in reverse image search.
              </p>

              <div className="arch-diagram-container">
                <div className="arch-node node-input"><div className="node-icon">🖼️</div><span>Input Image</span></div>
                <div className="flow-line flow-1"><div className="data-packet"></div></div>
                <div className="arch-node node-router"><div className="node-icon">🧠</div><span>Smart Router</span><div className="router-pulse"></div></div>
                <div className="flow-line flow-top"><div className="data-packet packet-pink"></div></div>
                <div className="flow-line flow-bottom"><div className="data-packet packet-blue"></div></div>
                <div className="arch-node node-face"><div className="node-icon">👤</div><span>Face Lane</span><small>GhostFaceNet (512-D)</small></div>
                <div className="arch-node node-object"><div className="node-icon">🎯</div><span>Object Lane</span><small>SigLIP + DINOv2</small></div>
                <div className="flow-line flow-top-out"><div className="data-packet packet-pink"></div></div>
                <div className="flow-line flow-bottom-out"><div className="data-packet packet-blue"></div></div>
                <div className="arch-node node-db"><div className="node-icon">🗄️</div><span>FAISS Vector DB</span><small>Instant Retrieval</small></div>
              </div>
            </div>

            <div className="capabilities-section">
              <h2 className="tech-title">System Capabilities</h2>
              <div className="capabilities-grid">
                <div className="cap-card current-cap glass-panel">
                  <div className="cap-icon">✅</div>
                  <h3>Currently Excels At</h3>
                  <p>Highly accurate semantic retrieval for <strong>Animals, Scenery, Furniture, and general Objects</strong>. The system excels at mapping deep visual textures via the SigLIP + DINOv2 pipeline.</p>
                </div>
                <div className="cap-card future-cap glass-panel">
                  <div className="cap-icon">🚀</div>
                  <h3>Next Generation (Coming Soon)</h3>
                  <p>We are actively developing improvements to <strong>Human Facial Recognition</strong> (handling extreme crowd angles) and integrating Llama 3.2 Vision to unlock <strong>Document OCR & Text Search</strong>.</p>
                </div>
              </div>
            </div>

            <div className="tech-stack-section">
              <h2 className="tech-title">Powered By</h2>
              <div className="tech-grid">
                <div className="tech-card glass-panel">
                  <div className="tech-logos">
                    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" />
                    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/fastapi/fastapi-original.svg" alt="FastAPI" />
                  </div>
                  <h3>FastAPI & React</h3>
                  <p>Lightning-fast async Python backend paired with a modern React SPA frontend.</p>
                </div>
                <div className="tech-card glass-panel">
                  <div className="tech-logos">
                    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pytorch/pytorch-original.svg" alt="PyTorch" />
                  </div>
                  <h3>PyTorch (CUDA)</h3>
                  <p>Hardware-accelerated deep learning tensors dynamically batched on GPU.</p>
                </div>
                <div className="tech-card glass-panel">
                  <div className="tech-logos">
                    <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg" alt="Python" />
                  </div>
                  <h3>GhostFaceNet</h3>
                  <p>State-of-the-art biometric facial extraction with RetinaFace alignment.</p>
                </div>
                <div className="tech-card glass-panel">
                  <div className="tech-logos">
                     <span className="text-logo">FAISS</span>
                  </div>
                  <h3>SigLIP & FAISS</h3>
                  <p>Google's visual models merged with Meta's billion-scale similarity search.</p>
                </div>
              </div>
            </div>

            <footer className="app-footer">
              <p>Designed & Engineered by <span className="author-name">Adarsh</span></p>
            </footer>
          </div>
        )}

        {/* --- TAB 1: SEARCH VIEW --- */}
        {activeTab === 'search' && (
          <div className="layout-split animate-fade-in">
            <aside className="sidebar">
              <div className="glass-panel control-card">
                <h2 className="section-title">Query Image</h2>
                <p className="section-desc">Upload a reference to search the vector database.</p>
                <div 
                  className={`file-drop-area h-search ${isDragSearch ? 'drag-active' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragSearch(true); }}
                  onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragSearch(false); }}
                  onDrop={handleSearchDrop}
                  onClick={() => searchInputRef.current.click()}
                >
                  {queryPreview ? (
                    <div className="preview-container">
                      <img src={queryPreview} alt="Preview" className="image-preview" />
                      <button className="clear-btn" onClick={(e) => {
                        e.stopPropagation(); setQueryPreview(null); setQueryFile(null);
                        if(searchInputRef.current) searchInputRef.current.value = "";
                      }}>✕</button>
                    </div>
                  ) : (
                    <>
                      <div className="upload-icon">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                        </svg>
                      </div>
                      <p className="primary-desc">Drag & Drop image here</p>
                      <p className="secondary-desc">or click to browse files</p>
                    </>
                  )}
                  <input type="file" ref={searchInputRef} style={{ display: 'none' }} onChange={handleQueryChange} accept="image/*" />
                </div>

                <div className="slider-container">
                  <div className="slider-labels">
                    <span>Similarity Threshold</span>
                    <span className="slider-value">{minScore}%</span>
                  </div>
                  <input 
                    type="range" min="0" max="100" value={minScore} 
                    onChange={(e) => setMinScore(e.target.value)}
                    className="custom-slider"
                  />
                </div>

                {/* --- NEW: Fast Mode Toggle for Search --- */}
                <div className="toggle-container" style={{ marginBottom: "15px", display: "flex", alignItems: "center", gap: "10px" }}>
                  <input 
                    type="checkbox" 
                    id="searchFaceToggle"
                    checked={detectFaces} 
                    onChange={(e) => setDetectFaces(e.target.checked)} 
                    style={{ width: "18px", height: "18px", accentColor: "var(--primary)", cursor: "pointer" }}
                  />
                  <label htmlFor="searchFaceToggle" style={{ fontSize: "0.95rem", color: "var(--text-main)", cursor: "pointer", fontWeight: "600" }}>
                    Enable Facial Recognition (Slower)
                  </label>
                </div>

                <button className="btn btn-primary btn-large w-full mt-4" onClick={handleSearch} disabled={isSearching}>
                  {isSearching ? "Searching Space..." : "Execute Search"}
                </button>
              </div>
            </aside>

            <main className="main-content">
              {displayedResults.length > 0 ? (
                <div className="results-section">
                  <div className="results-header">
                    <h2 className="title-large">Matches Found</h2>
                    <span className="badge">{displayedResults.length} Results</span>
                  </div>
                  <div className="results-grid">
                    {displayedResults.map((res, idx) => (
                      <div key={idx} className="result-card" onClick={() => setSelectedImageUrl(res.url)}>
                        <img src={res.url} alt="Match" className="result-image" />
                        <div className="result-overlay">
                          <span className={`result-caption ${res.caption?.includes("Identity") ? "caption-face" : "caption-object"}`}>
                            {res.caption || "Visual Match"}
                          </span>
                          <span className="result-score">{Math.round(res.score * 100)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="empty-state glass-panel">
                  <div className="empty-state-icon">✨</div>
                  <h2>Awaiting Query</h2>
                  <p className="desc-large">Upload a query image and execute a search to see AI-matched results.</p>
                </div>
              )}
            </main>
          </div>
        )}

        {/* --- TAB 2: UPLOAD VIEW --- */}
        {activeTab === 'upload' && (
          <div className="upload-view-center animate-fade-in">
            <div className="glass-panel upload-card">
              <div className="upload-header">
                <h2 className="section-title">Ingest New Data</h2>
                <p className="section-desc">Vectorize multiple images or entire folders into the FAISS index.</p>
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
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>📁 {cat}</option>
                        ))}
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
                        <button 
                          className="clear-upload-btn"
                          onClick={(e) => {
                            e.stopPropagation(); setUploadFiles([]);
                            if(uploadInputRef.current) uploadInputRef.current.value = "";
                          }}
                          title="Clear Files"
                        >✕</button>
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

              {/* --- NEW: Fast Mode Toggle for Upload --- */}
              <div className="toggle-container" style={{ marginTop: "20px", marginBottom: "15px", display: "flex", alignItems: "center", gap: "10px", justifyContent: "center" }}>
                <input 
                  type="checkbox" 
                  id="uploadFaceToggle"
                  checked={detectFaces} 
                  onChange={(e) => setDetectFaces(e.target.checked)} 
                  style={{ width: "18px", height: "18px", accentColor: "var(--success)", cursor: "pointer" }}
                />
                <label htmlFor="uploadFaceToggle" style={{ fontSize: "0.95rem", color: "var(--text-main)", cursor: "pointer", fontWeight: "600" }}>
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
                    <div 
                      className="progress-bar-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              ) : (
                <button 
                  className="btn btn-success btn-large w-full upload-submit-btn" 
                  onClick={handleUpload} 
                  disabled={uploadFiles.length === 0}
                >
                  Process & Upload Batch
                </button>
              )}
            </div>
          </div>
        )}

      </div>

      {selectedImageUrl && (
        <div className="lightbox-overlay" onClick={() => setSelectedImageUrl(null)} onWheel={handleWheel}>
          <div className="lightbox-header-text"><span>Scroll to Zoom</span> • <span>Click Background to Close</span></div>
          <div className="lightbox-content" style={{ transform: `scale(${zoomScale})`, transition: 'transform 0.1s ease-out' }} onClick={(e) => e.stopPropagation()}>
            <img src={selectedImageUrl} alt="Fullscreen" className="lightbox-image" />
          </div>
        </div>
      )}
    </div>
  );
}