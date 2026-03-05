import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  // --- THEME STATE ---
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // --- API CONFIG ---
  const API_BASE_URL = "http://127.0.0.1:8000";

  // --- SEARCH STATE ---
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [results, setResults] = useState([]); 
  const [queryCaption, setQueryCaption] = useState("");
  const [flippedCards, setFlippedCards] = useState({});
  
  const toggleFlip = (index) => {
    setFlippedCards(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const [loading, setLoading] = useState(false);
  const [threshold, setThreshold] = useState(65); 
  
  // --- UPLOAD STATE ---
  const [uploadFiles, setUploadFiles] = useState([]);
  const [folderName, setFolderName] = useState("");
  const [uploading, setUploading] = useState(false);
  
  // --- CATEGORY STATE ---
  const [categories, setCategories] = useState([]);

  // --- FETCH EXISTING CATEGORIES ON LOAD ---
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/categories`);
        const data = await response.json();
        if (data.categories) {
          setCategories(data.categories);
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    };
    fetchCategories();
  }, []);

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
    setResults([]); 
    setQueryCaption(""); 

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(`${API_BASE_URL}/api/search`, {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      if (data.results) {
        setResults(data.results);
        setQueryCaption(data.query_caption); 
      } else {
        alert("No results found.");
      }
    } catch (error) {
      console.error("Error searching:", error);
      alert("Failed to search database.");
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
    
    uploadFiles.forEach((file) => {
      formData.append("files", file);
    });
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
            {loading ? "Searching AI Database..." : "Search Database"}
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

          {/* DYNAMIC CATEGORY TAGS */}
          {categories.length > 0 && (
            <div style={{ marginTop: "8px", marginBottom: "15px" }}>
              <p style={{ fontSize: "0.8rem", color: "var(--text-main)", marginBottom: "6px", opacity: 0.8 }}>
                Existing Categories (Click to auto-fill):
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {categories.map((cat, idx) => (
                  <span 
                    key={idx} 
                    onClick={() => setFolderName(cat)}
                    className="category-tag"
                    style={{ 
                      padding: "4px 10px", 
                      backgroundColor: isDarkMode ? "#374151" : "#e2e8f0", 
                      color: "var(--text-main)",
                      borderRadius: "15px", 
                      fontSize: "0.75rem", 
                      cursor: "pointer",
                      border: "1px solid var(--input-border)",
                      transition: "0.2s"
                    }}
                  >
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          )}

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

        {/* AI INTERPRETATION BOX */}
        {queryCaption && (
          <div className="query-interpretation">
            <span style={{ fontSize: "2rem" }}>🧠</span>
            <div>
              <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: "bold" }}>AI Interpretation of search:</p>
              <p style={{ margin: "4px 0 0 0", fontSize: "1.2rem", fontStyle: "italic", fontWeight: "500" }}>"{queryCaption}"</p>
            </div>
          </div>
        )}
        
        {/* NO RESULTS WARNING */}
        {results.length > 0 && filteredResults.length === 0 && !loading && (
          <div className="no-results-warning">
            <h3 style={{ marginTop: "0" }}>🚫 No Similar Images Found</h3>
            <p style={{ marginBottom: "0" }}>Try lowering the slider to see broader matches.</p>
          </div>
        )}

        <div className="results-grid">
          {filteredResults.map((item, index) => (
            <div 
              key={index} 
              className={`result-card ${flippedCards[index] ? 'flipped' : ''}`}
              onClick={() => toggleFlip(index)}
            >
              <div className="flip-card-inner">
                
                {/* FRONT */}
                <div className="flip-card-front">
                  <div className="image-wrapper">
                    <img src={item.url} alt="Result" className="result-image" />
                  </div>
                  <div className="score-badge">
                    Match: {(item.score * 100).toFixed(1)}%
                  </div>
                </div>

                {/* BACK: CAPTION + DEBUG SCORES */}
                <div className="flip-card-back">
                  <div style={{ marginBottom: "10px", fontSize: "1.8rem" }}>🤖</div>
                  <p style={{ fontStyle: "italic", fontSize: "0.95rem", padding: "0 15px", color: "var(--text-main)" }}>
                    "{item.caption || "No description available."}"
                  </p>
                  
                  {/* Score Breakdown Section */}
                  <div className="debug-score-panel">
                    <div className="debug-row">
                      <span>🖼️ Image Match:</span>
                      <span className="debug-value">{(item.img_score * 100).toFixed(1)}%</span>
                    </div>
                    <div className="debug-row">
                      <span>📝 Caption Match:</span>
                      <span className="debug-value">{(item.txt_score * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;