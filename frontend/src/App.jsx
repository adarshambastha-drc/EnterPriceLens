import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  // --- THEME STATE ---
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // --- API CONFIG ---
  // Replace this with your actual Hugging Face Direct URL (ending in .hf.space)
  // IMPORTANT: Do not put a trailing slash here

  const API_BASE_URL = "https://adarshdrc-visual-search-api.hf.space";

  // --- SEARCH STATE ---
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [results, setResults] = useState([]); 
  const [loading, setLoading] = useState(false);
  const [threshold, setThreshold] = useState(65); 
  
  // --- UPLOAD STATE ---
  const [uploadFiles, setUploadFiles] = useState([]);
  const [folderName, setFolderName] = useState("");
  const [uploading, setUploading] = useState(false);

  // --- SEARCH TAB LOGIC ---
  const handleSearchFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSearch = async () => {
    if (!selectedFile) return alert("Please select an image first!");
    
    setLoading(true);
    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      // UPDATED: Added /api/search to the URL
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

  // --- UPLOAD TAB LOGIC ---
  const handleUploadFileChange = (event) => {
    setUploadFiles(Array.from(event.target.files));
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !folderName) {
      return alert("Please select at least one image and provide a folder name!");
    }

    setUploading(true);
    const formData = new FormData();
    
    // UPDATED: Ensure the key 'files' matches your Backend List[UploadFile]
    uploadFiles.forEach((file) => {
      formData.append("files", file);
    });
    formData.append("folder_name", folderName);

    try {
      // UPDATED: Added /api/upload to the URL
      const response = await fetch(`${API_BASE_URL}/api/upload`, {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      alert(data.message || "Success! Images processed and added.");
      
      setUploadFiles([]);
      setFolderName("");
      if(document.getElementById('bulk-upload-input')) {
        document.getElementById('bulk-upload-input').value = "";
      }
    } catch (error) {
      console.error("Error uploading:", error);
      alert("Failed to upload images.");
    } finally {
      setUploading(false);
    }
  };

  const filteredResults = results.filter(item => (item.score * 100) >= threshold);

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
          <p className="section-desc">Upload a reference image to find matches.</p>
          
          <input 
            type="file" 
            accept="image/jpeg, image/png" 
            onChange={handleSearchFileChange} 
            className="file-input"
          />
          
          {previewUrl && (
            <div style={{ marginBottom: "20px", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--input-border)" }}>
              <img src={previewUrl} alt="Preview" style={{ width: "100%", height: "auto", display: "block" }} />
            </div>
          )}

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
            onClick={handleSearch} 
            disabled={loading}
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
            <div style={{ backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.2)" : "#ecfdf5", color: isDarkMode ? "#34d399" : "#065f46", padding: "12px", borderRadius: "8px", marginBottom: "20px", fontWeight: "500", border: isDarkMode ? "1px solid #059669" : "1px solid #a7f3d0" }}>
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

      <div>
        <h2 className="results-header">Search Results</h2>
        
        {results.length > 0 && filteredResults.length === 0 && (
          <div style={{ backgroundColor: isDarkMode ? "rgba(220, 38, 38, 0.2)" : "#fef2f2", color: isDarkMode ? "#f87171" : "#991b1b", padding: "15px", borderRadius: "8px", border: isDarkMode ? "1px solid #b91c1c" : "1px solid #fecaca" }}>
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