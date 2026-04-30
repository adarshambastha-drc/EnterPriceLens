import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const PHASES = [
  {
    label: 'Front Face',
    hint: 'Look straight at the camera. Fit your face in the oval.',
    arrow: null,
  },
  {
    label: 'Left Side',
    hint: 'Turn your head slowly to the left.',
    arrow: 'left',
  },
  {
    label: 'Right Side',
    hint: 'Turn your head slowly to the right.',
    arrow: 'right',
  },
];

function FaceGridOverlay({ phase }) {
  const arrow = PHASES[phase]?.arrow;
  const maskId = `oval-mask-${phase}`;
  return (
    <svg
      className="face-grid-overlay"
      viewBox="0 0 320 240"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <mask id={maskId}>
          <rect width="320" height="240" fill="white" />
          <ellipse cx="160" cy="112" rx="70" ry="90" fill="black" />
        </mask>
      </defs>

      {/* Dimmed border outside oval */}
      <rect width="320" height="240" fill="rgba(0,0,0,0.48)" mask={`url(#${maskId})`} />

      {/* Oval guide */}
      <ellipse cx="160" cy="112" rx="70" ry="90" fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="2.5" />

      {/* Corner brackets */}
      <path d="M52 12 L12 12 L12 52" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M268 12 L308 12 L308 52" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M52 228 L12 228 L12 188" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M268 228 L308 228 L308 188" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />

      {/* Center crosshair */}
      <line x1="154" y1="110" x2="166" y2="110" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
      <line x1="160" y1="104" x2="160" y2="116" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />

      {/* Directional arrow for left/right phases */}
      {arrow === 'left' && (
        <g>
          <polygon points="22,112 44,98 44,126" fill="white" opacity="0.88" />
          <line x1="44" y1="112" x2="70" y2="112" stroke="white" strokeWidth="2.5" opacity="0.6" strokeLinecap="round" />
        </g>
      )}
      {arrow === 'right' && (
        <g>
          <polygon points="298,112 276,98 276,126" fill="white" opacity="0.88" />
          <line x1="276" y1="112" x2="250" y2="112" stroke="white" strokeWidth="2.5" opacity="0.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function App() {
  // --- THEME ---
  const [isDarkMode, setIsDarkMode] = useState(false);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const API_BASE_URL = "https://adarshdrc-visual-search-api.hf.space";

  // --- SEARCH STATE ---
  const [searchMode, setSearchMode] = useState('upload');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [threshold, setThreshold] = useState(65);

  // --- CAMERA STATE ---
  const [cameraStream, setCameraStream] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [cameraPhase, setCameraPhase] = useState(0);        // 0 | 1 | 2
  const [capturedPhotos, setCapturedPhotos] = useState([]); // [{blob, url}, ...]
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // --- UPLOAD STATE ---
  const [uploadFiles, setUploadFiles] = useState([]);
  const [folderName, setFolderName] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  useEffect(() => {
    if (searchMode === 'camera') startCamera();
  }, [searchMode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  // --- CAMERA FUNCTIONS ---
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraStream(stream);
    } catch (err) {
      const msg =
        err.name === 'NotAllowedError'
          ? 'Camera access denied. Please allow camera permissions and try again.'
          : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : `Could not access camera: ${err.message}`;
      setCameraError(msg);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCameraStream(null);
  };

  const capturePhasePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      setCapturedPhotos(prev => {
        const updated = [...prev, { blob, url }];
        if (updated.length >= 3) stopCamera();
        return updated;
      });
      setCameraPhase(prev => prev + 1);
    }, 'image/jpeg', 0.92);
  };

  const resetCameraCapture = () => {
    capturedPhotos.forEach(p => URL.revokeObjectURL(p.url));
    setCapturedPhotos([]);
    setCameraPhase(0);
    startCamera();
  };

  const handleModeSwitch = (mode) => {
    if (mode === searchMode) return;
    if (searchMode === 'camera') {
      stopCamera();
      capturedPhotos.forEach(p => URL.revokeObjectURL(p.url));
      setCapturedPhotos([]);
      setCameraPhase(0);
      setCameraError(null);
    }
    if (searchMode === 'upload') {
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setResults([]);
    setSearchMode(mode);
  };

  // --- SEARCH LOGIC ---
  const doSearch = async (fileToSearch, filename) => {
    setLoading(true);
    const formData = new FormData();
    formData.append("file", fileToSearch, filename);
    try {
      const response = await fetch(`${API_BASE_URL}/api/search`, { method: "POST", body: formData });
      const data = await response.json();
      if (data.results) {
        setResults(data.results);
      } else {
        alert("No results found.");
      }
    } catch (error) {
      console.error("Error searching:", error);
      alert("Failed to search database. Make sure the backend is 'Running'.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleFileSearch = () => {
    if (!selectedFile) return alert("Please select an image first!");
    doSearch(selectedFile, selectedFile.name);
  };

  const handleCameraSearch = async () => {
    if (capturedPhotos.length < 3) return alert("Please capture all 3 photos first!");
    setLoading(true);
    setResults([]);

    // Search all 3 photos and merge by highest score per URL
    const merged = {};
    for (let i = 0; i < capturedPhotos.length; i++) {
      const { blob } = capturedPhotos[i];
      const formData = new FormData();
      formData.append("file", blob, `face_phase_${i + 1}.jpg`);
      try {
        const resp = await fetch(`${API_BASE_URL}/api/search`, { method: "POST", body: formData });
        const data = await resp.json();
        if (data.results) {
          data.results.forEach(item => {
            if (!merged[item.url] || item.score > merged[item.url].score) {
              merged[item.url] = item;
            }
          });
        }
      } catch (err) {
        console.error(`Phase ${i + 1} search error:`, err);
      }
    }

    const final = Object.values(merged).sort((a, b) => b.score - a.score);
    if (final.length === 0) alert("No results found.");
    else setResults(final);
    setLoading(false);
  };

  // --- UPLOAD LOGIC ---
  const handleUploadFileChange = (event) => {
    setUploadFiles(Array.from(event.target.files));
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !folderName) {
      return alert("Please select at least one image and provide a folder name!");
    }
    setUploading(true);
    const formData = new FormData();
    uploadFiles.forEach((file) => formData.append("files", file));
    formData.append("folder_name", folderName);
    try {
      const response = await fetch(`${API_BASE_URL}/api/upload`, { method: "POST", body: formData });
      const data = await response.json();
      alert(data.message || "Success! Images processed and added.");
      setUploadFiles([]);
      setFolderName("");
      const input = document.getElementById('bulk-upload-input');
      if (input) input.value = "";
    } catch (error) {
      console.error("Error uploading:", error);
      alert("Failed to upload images.");
    } finally {
      setUploading(false);
    }
  };

  const filteredResults = results.filter(item => (item.score * 100) >= threshold);
  const allPhasesCaptured = capturedPhotos.length === 3;
  const canSearch = searchMode === 'upload' ? !!selectedFile : allPhasesCaptured;

  return (
    <div className="app-container">

      <div className="header-container">
        <h1 className="title">Visual Search AI 🔍</h1>
        <button className="theme-toggle" onClick={() => setIsDarkMode(!isDarkMode)}>
          {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </div>

      <div className="dashboard-grid">

        {/* SEARCH COLUMN */}
        <div className="glass-card">
          <h2 className="section-title">Search Database</h2>
          <p className="section-desc">Find matches using an uploaded image or your device camera.</p>

          {/* Mode Toggle */}
          <div className="search-mode-toggle">
            <button
              className={`mode-btn ${searchMode === 'upload' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('upload')}
            >
              📁 Upload Image
            </button>
            <button
              className={`mode-btn ${searchMode === 'camera' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('camera')}
            >
              📷 Use Camera
            </button>
          </div>

          {/* ── UPLOAD MODE ── */}
          {searchMode === 'upload' && (
            <>
              <input
                type="file"
                accept="image/jpeg, image/png"
                onChange={handleSearchFileChange}
                className="file-input"
              />
              {previewUrl && (
                <div className="image-preview-container">
                  <img src={previewUrl} alt="Preview" className="image-preview" />
                </div>
              )}
            </>
          )}

          {/* ── CAMERA MODE ── */}
          {searchMode === 'camera' && (
            <div className="camera-section">

              {/* Error state */}
              {cameraError && (
                <div className="camera-error">
                  <span>⚠️ {cameraError}</span>
                  <button onClick={startCamera} className="btn btn-primary retry-btn">
                    Retry
                  </button>
                </div>
              )}

              {/* Phase progress stepper */}
              {!cameraError && (
                <div className="phase-progress">
                  {PHASES.map((p, i) => (
                    <div
                      key={i}
                      className={`phase-step ${
                        i < capturedPhotos.length
                          ? 'done'
                          : i === cameraPhase && !allPhasesCaptured
                          ? 'active'
                          : ''
                      }`}
                    >
                      <div className="phase-step-circle">
                        {i < capturedPhotos.length ? '✓' : i + 1}
                      </div>
                      <span className="phase-step-label">{p.label}</span>
                    </div>
                  ))}
                  <div className="phase-connector" />
                </div>
              )}

              {/* Live camera + face grid overlay */}
              {!cameraError && cameraStream && !allPhasesCaptured && (
                <div className="camera-container">
                  <div className="camera-frame">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="camera-video"
                    />
                    <FaceGridOverlay phase={cameraPhase} />
                    <div className="face-phase-badge">
                      {PHASES[cameraPhase]?.label}
                    </div>
                  </div>
                  <p className="phase-hint">{PHASES[cameraPhase]?.hint}</p>
                  <button onClick={capturePhasePhoto} className="btn btn-capture">
                    📸 Capture — {PHASES[cameraPhase]?.label}
                  </button>
                </div>
              )}

              {/* Waiting for camera */}
              {!cameraError && !cameraStream && !allPhasesCaptured && (
                <div className="camera-placeholder">
                  <div className="camera-spinner" />
                  <p>Starting camera...</p>
                </div>
              )}

              {/* Review: all 3 captured */}
              {allPhasesCaptured && (
                <div className="captured-review">
                  <p className="captured-review-title">✓ All 3 photos captured — ready to search</p>
                  <div className="captured-thumbnails">
                    {capturedPhotos.map((photo, i) => (
                      <div key={i} className="captured-thumb">
                        <img src={photo.url} alt={PHASES[i].label} />
                        <span>{PHASES[i].label}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={resetCameraCapture} className="btn btn-retake">
                    🔄 Retake All Photos
                  </button>
                </div>
              )}

              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>
          )}

          {/* Threshold slider */}
          <div className="slider-container">
            <label style={{ fontWeight: "600", color: "var(--text-main)" }}>
              Minimum Similarity: <span style={{ color: "#4f46e5" }}>{threshold}%</span>
            </label>
            <input
              type="range"
              min="55"
              max="100"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="custom-slider"
            />
          </div>

          <button
            onClick={searchMode === 'upload' ? handleFileSearch : handleCameraSearch}
            disabled={loading || !canSearch}
            className={`btn btn-primary ${loading ? 'pulsing-text' : ''}`}
          >
            {loading
              ? searchMode === 'camera'
                ? 'Searching 3 photos...'
                : 'Searching...'
              : 'Search Database'}
          </button>
        </div>

        {/* UPLOAD COLUMN */}
        <div className="glass-card">
          <h2 className="section-title">Add to Database (Bulk)</h2>
          <p className="section-desc">Populate your database with new images.</p>

          <div>
            <label style={{ fontWeight: "500", color: "var(--text-main)" }}>Category Name</label>
            <input
              type="text"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="e.g., Furniture, Cars"
              className="text-input"
            />
          </div>

          <label style={{ fontWeight: "500", color: "var(--text-main)", marginBottom: "8px", display: "block" }}>
            Select Images
          </label>
          <input
            id="bulk-upload-input"
            type="file"
            multiple
            accept="image/jpeg, image/png"
            onChange={handleUploadFileChange}
            className="file-input"
          />

          {uploadFiles.length > 0 && (
            <div style={{
              backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.2)" : "#ecfdf5",
              color: isDarkMode ? "#34d399" : "#065f46",
              padding: "12px",
              borderRadius: "8px",
              marginBottom: "20px",
              fontWeight: "500",
              border: isDarkMode ? "1px solid #059669" : "1px solid #a7f3d0"
            }}>
              ✓ {uploadFiles.length} images ready!
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={uploading}
            className={`btn btn-success ${uploading ? 'pulsing-text' : ''}`}
          >
            {uploading ? `Uploading ${uploadFiles.length}...` : "Process & Upload All"}
          </button>
        </div>

      </div>

      {/* RESULTS */}
      <div>
        <h2 className="results-header">Search Results</h2>

        {results.length > 0 && filteredResults.length === 0 && (
          <div style={{
            backgroundColor: isDarkMode ? "rgba(220, 38, 38, 0.2)" : "#fef2f2",
            color: isDarkMode ? "#f87171" : "#991b1b",
            padding: "15px",
            borderRadius: "8px",
            border: isDarkMode ? "1px solid #b91c1c" : "1px solid #fecaca"
          }}>
            No images match your {threshold}% threshold.
          </div>
        )}

        <div className="results-grid">
          {filteredResults.map((item, index) => (
            <div key={index} className="result-card">
              <div className="image-wrapper">
                <img src={item.url} alt="Result" className="result-image" />
              </div>
              <div className="score-badge">
                Match: {(item.score * 100).toFixed(1)}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
