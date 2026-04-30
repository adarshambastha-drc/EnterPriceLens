// src/features/search/hooks/useSearch.js
import { useState } from 'react';
import { openDrivePicker } from '../utils/drivePicker';

export function useSearch({ API_BASE_URL, pineconeKey, cloudinarySecret, session, toast, beep, logEvent }) {
  const [queryFile, setQueryFile] = useState(null);
  const [queryPreview, setQueryPreview] = useState(null);
  const [multiCameraFiles, setMultiCameraFiles] = useState(null);
  const [minScore, setMinScore] = useState(70);
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [faceGroups, setFaceGroups] = useState([]);
  const [searchMode, setSearchMode] = useState('object');
  const [faceDetectWarning, setFaceDetectWarning] = useState(false);
  const [detectFaces, setDetectFaces] = useState(false);
  const [driveLoading, setDriveLoading] = useState(false);

  const resetState = () => {
    setHasSearched(false); setResults([]); setFaceGroups([]);
    setSearchMode('object'); setFaceDetectWarning(false);
    setMultiCameraFiles(null);
  };

  const handleDrivePick = async () => {
    if (!session) return;
    setDriveLoading(true);
    logEvent('search.drive_picker_opened');
    try {
      const accessToken = session.provider_token;
      if (!accessToken) throw new Error('no_provider_token');
      await openDrivePicker(accessToken, (file) => {
        setQueryFile(file); setQueryPreview(URL.createObjectURL(file));
        resetState();
        logEvent('search.drive_image_picked', { filename: file.name });
        setDriveLoading(false);
      });
    } catch (err) {
      toast('Google Drive requires re-signing in with Google.', 'error');
      logEvent('search.drive_picker_error', { error: err.message });
      setDriveLoading(false);
    }
  };

  const handleSearch = async () => {
    const fileToUse = multiCameraFiles || queryFile;
    if (!fileToUse) return toast('Please select an image to search.', 'error');

    const t0 = Date.now();
    setIsSearching(true); setHasSearched(false);

    const isMultiPhoto = Array.isArray(fileToUse);
    logEvent('search.initiated', {
      files: isMultiPhoto ? fileToUse.length : 1,
      detect_faces: detectFaces,
      min_score: minScore
    });

    try {
      if (isMultiPhoto) {
        // Multi-camera 3-angle face search: send 3 queries, merge results by highest score
        const merged = {};
        for (let i = 0; i < fileToUse.length; i++) {
          const fd = new FormData();
          fd.append('file', fileToUse[i]);
          fd.append('detect_faces', true); // force face detection for multi-photo
          fd.append('user_pinecone_key', pineconeKey || '');
          fd.append('user_cloudinary_url', cloudinarySecret || '');
          fd.append('user_id', session?.user?.id || '');

          try {
            const res = await fetch(`${API_BASE_URL}/api/search`, { method: 'POST', body: fd });
            if (!res.ok) throw new Error('Search failed');
            const data = await res.json();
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
        setResults(final); setFaceGroups([]); setSearchMode('face'); setHasSearched(true);
        beep.success();
        logEvent('search.complete', { duration_ms: Date.now() - t0, multi_angle: true });
      } else {
        // Single photo search (original flow)
        const fd = new FormData();
        fd.append('file', fileToUse); fd.append('detect_faces', detectFaces);
        fd.append('user_pinecone_key', pineconeKey || '');
        fd.append('user_cloudinary_url', cloudinarySecret || '');
        fd.append('user_id', session?.user?.id || '');

        const res = await fetch(`${API_BASE_URL}/api/search`, { method: 'POST', body: fd });
        if (!res.ok) throw new Error('Search failed. Check API Keys in settings.');
        const data = await res.json();

        setFaceGroups(data.face_groups || []); setResults(data.results || []);
        setSearchMode(data.mode || 'object'); setHasSearched(true);
        setFaceDetectWarning(!!(detectFaces && data.mode === 'object'));
        beep.success();
        logEvent('search.complete', { duration_ms: Date.now() - t0 });
      }
    } catch (err) {
      beep.error(); toast(`Search failed: ${err.message}`, 'error');
      logEvent('search.error', { error: err.message });
    }
    setIsSearching(false);
  };

  return {
    state: { queryFile, queryPreview, minScore, results, isSearching, hasSearched, faceGroups, searchMode, faceDetectWarning, detectFaces, driveLoading },
    actions: { setQueryFile, setQueryPreview, setMinScore, setDetectFaces, setMultiCameraFiles, handleDrivePick, handleSearch, resetState }
  };
}