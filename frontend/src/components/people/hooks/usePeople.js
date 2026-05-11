import { useState, useEffect } from 'react';

export function usePeople({ API_BASE_URL, pineconeKey, cloudinarySecret, session, showToast }) {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(false);
  const [clustering, setClustering] = useState(false);
  const [clusterResult, setClusterResult] = useState(null);
  const [error, setError] = useState(null);

  const [selectedPerson, setSelectedPerson] = useState(null);
  const [personImages, setPersonImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');

  const fetchPeople = async () => {
    if (!pineconeKey || !cloudinarySecret) return;
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);

      const res = await fetch(`${API_BASE_URL}/api/people`, { method: 'POST', body: fd });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.detail || 'Failed to fetch people');
      }
      const data = await res.json();
      setPeople(data.people || []);
    } catch (err) {
      setError(err.message);
      showToast(`Failed to fetch people: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const selectPerson = async (cluster) => {
    if (!pineconeKey || !cloudinarySecret) return;
    setSelectedPerson(cluster);
    setRenameValue(cluster.name || '');
    setLoadingImages(true);
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);

      const res = await fetch(`${API_BASE_URL}/api/people/${cluster.cluster_id}`, { method: 'POST', body: fd });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.detail || 'Failed to fetch images');
      }
      const data = await res.json();
      const classified = (data.images || []).filter(img => img && img.url);
      setPersonImages(classified);
    } catch (err) {
      setError(err.message);
      showToast(`Failed to fetch images: ${err.message}`, 'error');
    } finally {
      setLoadingImages(false);
    }
  };

  const renamePerson = async (clusterId, name) => {
    if (!pineconeKey || !cloudinarySecret) return;
    setRenaming(true);
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('name', name);

      const res = await fetch(`${API_BASE_URL}/api/people/${clusterId}/rename`, { method: 'POST', body: fd });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.detail || 'Failed to rename');
      }

      // Update local state
      setPeople(prev => prev.map(p => p.cluster_id === clusterId ? { ...p, name } : p));
      if (selectedPerson && selectedPerson.cluster_id === clusterId) {
        setSelectedPerson({ ...selectedPerson, name });
      }
      showToast('✓ Person renamed', 'success');
    } catch (err) {
      setError(err.message);
      showToast(`Failed to rename: ${err.message}`, 'error');
    } finally {
      setRenaming(false);
    }
  };

  const triggerRecluster = async () => {
    if (!pineconeKey || !cloudinarySecret) return;
    setClustering(true);
    setClusterResult(null);
    try {
      const fd = new FormData();
      fd.append('user_pinecone_key', pineconeKey);
      fd.append('user_cloudinary_url', cloudinarySecret);
      fd.append('user_id', session?.user?.id || '');

      const res = await fetch(`${API_BASE_URL}/api/reindex-clusters`, { method: 'POST', body: fd });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.detail || 'Clustering failed');
      }
      const data = await res.json();

      if (data.status === 'ok') {
        setClusterResult(data);
        showToast(`✓ Clustering complete: ${data.clusters_found} people found`, 'success');
        // Refresh people list
        setTimeout(() => fetchPeople(), 1000);
      } else if (data.status === 'skipped') {
        showToast(`Clustering skipped: ${data.reason}`, 'info');
      }
    } catch (err) {
      setError(err.message);
      showToast(`Clustering failed: ${err.message}`, 'error');
    } finally {
      setClustering(false);
    }
  };

  const goBack = () => {
    setSelectedPerson(null);
    setPersonImages([]);
    setError(null);
  };

  // Fetch people on mount
  useEffect(() => {
    if (pineconeKey && cloudinarySecret) {
      fetchPeople();
    }
  }, [pineconeKey, cloudinarySecret]);

  return {
    // Grid state
    people,
    loading,
    error,

    // Clustering
    clustering,
    clusterResult,
    triggerRecluster,

    // Gallery state
    selectedPerson,
    personImages,
    loadingImages,
    renaming,
    renameValue,

    // Actions
    selectPerson,
    renamePerson,
    goBack,
    setRenameValue,
  };
}
