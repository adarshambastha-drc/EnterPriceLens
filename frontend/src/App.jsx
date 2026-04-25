import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  // --- THEME STATE ---
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // --- API CONFIG ---
  const API_BASE_URL = "https://adarshdrc-visual-search-api.hf.space";

  // --- SEARCH STATE ---
  const [searchMode, setSearchMode] = useState('upload'); // 'upload' | 'camera'
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [threshold, setThreshold] = useState(65);

  // --- CAMERA STATE ---
  const [cameraStream, setCameraStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null); // object URL for preview
  const [capturedBlob, setCapturedBlob] = useState(null);   // blob for upload
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null); // avoids stale closure in cleanup

  // --- UPLOAD STATE ---
  const [uploadFiles, setUploadFiles] = useState([]);
  const [folderName, setFolderName] = useState("");
  const [uploading, setUploading] = useState(false);

  // Assign stream to video element once both exist
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Start camera when switching to camera mode
  useEffect(() => {
    if (searchMode === 'camera') {
      startCamera();
    }
  }, [searchMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stop tracks on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  // --- CAMERA FUNCTIONS ---
  const startCamera = async () => {
    setCameraError(null);
    try {
      const constraints = {
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      setCameraStream(stream);
    } catch (err) {
      const msg = err.name === 'NotAllowedError'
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

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      setCapturedBlob(blob);
      setCapturedImage(URL.createObjectURL(blob));
      stopCamera();
    }, 'image/jpeg', 0.92);
  };

  const retakePhoto = () => {
    if (capturedImage) URL.revokeObjectURL(capturedImage);
    setCapturedImage(null);
    setCapturedBlob(null);
    startCamera();
  };

  // Switch between upload / camera modes
  const handleModeSwitch = (mode) => {
    if (mode === searchMode) return;
    // Leaving camera mode — stop stream and clear camera state
    if (searchMode === 'camera') {
      stopCamera();
      if (capturedImage) URL.revokeObjectURL(capturedImage);
      setCapturedImage(null);
      setCapturedBlob(null);
      setCameraError(null);
    }
    // Leaving upload mode — clear file state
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
      const response = await fetch(`${API_BASE_URL}/api/search`, {
        method: "POST",
        body: formData,
      });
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

  const handleCameraSearch = () => {
    if (!capturedBlob) return alert("Please capture a photo first!");
    doSearch(capturedBlob, "camera_capture.jpg");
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
      const response = await fetch(`${API_BASE_URL}/api/upload`, {
        method: "POST",
        body: formData,
      });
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

  const canSearch = searchMode === 'upload' ? !!selectedFile : !!capturedBlob;

  return (
    <div className="app-container">

      <div className="header-container">
        <h1 className="title">Visual Search AI 🔍</h1>
        <button
          className="theme-toggle"
          onClick={() => setIsDarkMode(!isDarkMode)}
        >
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

              {/* Live camera feed */}
              {!cameraError && cameraStream && !capturedImage && (
                <div className="camera-container">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="camera-video"
                  />
                  <button onClick={capturePhoto} className="btn btn-capture">
                    📸 Capture Photo
                  </button>
                </div>
              )}

              {/* Waiting for camera (getUserMedia in progress) */}
              {!cameraError && !cameraStream && !capturedImage && (
                <div className="camera-placeholder">
                  <div className="camera-spinner" />
                  <p>Starting camera...</p>
                </div>
              )}

              {/* Captured image preview */}
              {capturedImage && (
                <div className="camera-container">
                  <div className="image-preview-container">
                    <img src={capturedImage} alt="Captured" className="image-preview" />
                  </div>
                  <button onClick={retakePhoto} className="btn btn-retake">
                    🔄 Retake Photo
                  </button>
                </div>
              )}

              {/* Hidden canvas used only for capturing frames */}
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>
          )}

          {/* Threshold slider — shared by both modes */}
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
            {loading ? "Searching..." : "Search Database"}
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
