import React, { useState, useEffect } from 'react';
import './App.css';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [queryFile, setQueryFile] = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [minScore, setMinScore] = useState(55);
  const [results, setResults] = useState([]);
  
  const [uploadFiles, setUploadFiles] = useState([]);
  const [categoryName, setCategoryName] = useState('');
  const [categories, setCategories] = useState(['tiger', 'lion', 'leopard', 'cricket']);
  const [isSearching, setIsSearching] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const handleQueryChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setQueryFile(file);
      setQueryPreview(URL.createObjectURL(file));
    }
  };

  const handleSearch = async () => {
    if (!queryFile) return alert("Please select an image to search.");
    setIsSearching(true);
    const formData = new FormData();
    formData.append("file", queryFile);
    
    try {
      const res = await fetch("http://127.0.0.1:8000/api/search", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error(err);
      alert("Search failed.");
    }
    setIsSearching(false);
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0 || !categoryName) return alert("Select files and a category name.");
    setIsUploading(true);
    const formData = new FormData();
    Array.from(uploadFiles).forEach(file => formData.append("files", file));
    formData.append("folder_name", categoryName);

    try {
      await fetch("http://127.0.0.1:8000/api/upload", {
        method: "POST",
        body: formData,
      });
      alert("Successfully uploaded to database!");
      setUploadFiles([]);
      if (!categories.includes(categoryName)) setCategories([...categories, categoryName]);
      setCategoryName('');
    } catch (err) {
      console.error(err);
      alert("Upload failed.");
    }
    setIsUploading(false);
  };

  return (
    <div className="app-container">
      {/* HEADER */}
      <header className="header-container">
        <h1 className="title">Enterprise Lens</h1>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
        </button>
      </header>

      {/* DASHBOARD CONTROLS */}
      <div className="dashboard-grid">
        
        {/* SEARCH PANEL */}
        <div className="glass-card">
          <h2 className="section-title">Search Database</h2>
          <p className="section-desc">Upload a reference image to find matches.</p>

          <div className="file-drop-area">
            {queryPreview ? (
              <div className="preview-container">
                <img src={queryPreview} alt="Preview" className="image-preview" />
                <button className="clear-btn" onClick={() => {setQueryPreview(null); setQueryFile(null);}}>✕</button>
              </div>
            ) : (
              <>
                <div className="upload-icon">🔍</div>
                <p>Click to select query image</p>
                <input type="file" className="file-input-hidden" onChange={handleQueryChange} accept="image/*" />
              </>
            )}
          </div>

          <div className="slider-container">
            <div className="slider-labels">
              <span>Minimum Similarity</span>
              <span className="slider-value">{minScore}%</span>
            </div>
            <input 
              type="range" min="0" max="100" value={minScore} 
              onChange={(e) => setMinScore(e.target.value)}
              className="custom-slider"
            />
          </div>

          <button className="btn btn-primary" onClick={handleSearch} disabled={isSearching}>
            {isSearching ? "Searching Database..." : "Search Database"}
          </button>
        </div>

        {/* UPLOAD PANEL */}
        <div className="glass-card">
          <h2 className="section-title">Add to Database</h2>
          <p className="section-desc">Upload multiple images to a specific category.</p>

          <label className="input-label">Category Name</label>
          <input 
            type="text" 
            className="text-input" 
            placeholder="e.g., Narendra Modi, Leopard..." 
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
          />
          
          <div className="tag-container">
            {categories.map(cat => (
              <span key={cat} className="category-tag" onClick={() => setCategoryName(cat)}>
                {cat}
              </span>
            ))}
          </div>

          <div className="file-drop-area">
            <div className="upload-icon">📁</div>
            <p>{uploadFiles.length > 0 ? `${uploadFiles.length} files selected` : "Click to select multiple images"}</p>
            <input type="file" multiple className="file-input-hidden" onChange={(e) => setUploadFiles(e.target.files)} accept="image/*" />
          </div>

          <button className="btn btn-success" onClick={handleUpload} disabled={isUploading}>
            {isUploading ? "Processing..." : "Process & Upload All"}
          </button>
        </div>
      </div>

      {/* RESULTS GRID (No Flip Cards!) */}
      {results.length > 0 && (
        <div className="results-section">
          <h2 className="section-title border-bottom">Search Results</h2>
          <div className="results-grid">
            {results.map((res, idx) => (
              <div key={idx} className="result-card">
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
      )}
    </div>
  );
}