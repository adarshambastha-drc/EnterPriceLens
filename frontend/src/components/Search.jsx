import React, { useState, useRef } from 'react';
import './Search.css';
export default function Search({ API_BASE_URL, pineconeKey, cloudinarySecret, setSelectedImageUrl }) {
  const [queryFile, setQueryFile] = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [minScore, setMinScore] = useState(55);
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false); 
  const [detectFaces, setDetectFaces] = useState(true);
  
  // Restored Drag State
  const [isDragSearch, setIsDragSearch] = useState(false);
  const searchInputRef = useRef(null);

  const handleSearchDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDragSearch(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        setQueryFile(file); setQueryPreview(URL.createObjectURL(file));
        setHasSearched(false); setResults([]);
      } else alert("Please drop an image file.");
    }
  };

  const handleQueryChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setQueryFile(e.target.files[0]);
      setQueryPreview(URL.createObjectURL(e.target.files[0]));
      setHasSearched(false); setResults([]);
    }
  };

  const handleSearch = async () => {
    if (!queryFile) return alert("Please select an image to search.");
    setIsSearching(true); setHasSearched(false);
    
    const formData = new FormData();
    formData.append("file", queryFile);
    formData.append("detect_faces", detectFaces); 
    formData.append("user_pinecone_key", pineconeKey || "");
    formData.append("user_cloudinary_url", cloudinarySecret || "");

    try {
      const res = await fetch(`${API_BASE_URL}/api/search`, { method: "POST", body: formData });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Server crashed during search.");
      }
      const data = await res.json();
      setResults(data.results || []);
      setHasSearched(true);
    } catch (err) {
      console.error(err); alert(`Search failed: ${err.message}`);
    }
    setIsSearching(false);
  };

  const displayedResults = results.filter(res => Math.round(res.score * 100) >= minScore);

  return (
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
                  e.stopPropagation(); setQueryPreview(null); setQueryFile(null); setHasSearched(false); setResults([]);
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

          <div className="toggle-container" style={{ marginBottom: "15px", display: "flex", alignItems: "center", gap: "10px", opacity: isSearching ? 0.5 : 1, pointerEvents: isSearching ? "none" : "auto" }}>
            <input 
              type="checkbox" 
              id="searchFaceToggle"
              checked={detectFaces} 
              onChange={(e) => setDetectFaces(e.target.checked)} 
              disabled={isSearching}
              style={{ width: "18px", height: "18px", accentColor: "var(--primary)", cursor: isSearching ? "not-allowed" : "pointer" }}
            />
            <label htmlFor="searchFaceToggle" style={{ fontSize: "0.95rem", color: "var(--text-main)", cursor: isSearching ? "not-allowed" : "pointer", fontWeight: "600" }}>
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
        ) : hasSearched ? (
          <div className="empty-state glass-panel" style={{ borderColor: 'rgba(239, 68, 68, 0.3)' }}>
            <div className="empty-state-icon">🏜️</div>
            <h2>No Matches Found</h2>
            <p className="desc-large">
              The AI couldn't find any images matching this query above your <strong>{minScore}%</strong> threshold.
            </p>
            <p style={{ color: "var(--text-muted)", marginTop: "10px", fontSize: "0.9rem" }}>
              Try lowering the Similarity slider or check your database.
            </p>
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
  );
}