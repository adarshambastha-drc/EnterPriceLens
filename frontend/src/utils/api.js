// src/utils/api.js
import { API_BASE_URL } from './constants';

export async function apiSearch(formData) {
  const res = await fetch(`${API_BASE_URL}/api/search`, { method: 'POST', body: formData });
  if (!res.ok) {
    let errMsg = 'Search failed.';
    try { const e = await res.json(); errMsg = e.detail || errMsg; }
    catch { if (res.status === 404) errMsg = 'Pinecone index not found. Verify keys.'; }
    throw new Error(errMsg);
  }
  return res.json();
}

export async function apiUpload(formData) {
  const res = await fetch(`${API_BASE_URL}/api/upload`, { method: 'POST', body: formData });
  if (!res.ok) {
    let errMsg = 'Upload failed.';
    try { const e = await res.json(); errMsg = e.detail || errMsg; }
    catch { if (res.status === 404) errMsg = 'Pinecone index not found.'; }
    throw new Error(errMsg);
  }
  return res.json();
}

export async function apiDeleteImage(pineconeKey, cloudinarySecret, imageUrl, publicId) {
  const fd = new FormData();
  fd.append('user_pinecone_key', pineconeKey);
  fd.append('user_cloudinary_url', cloudinarySecret);
  fd.append('image_url', imageUrl);
  fd.append('public_id', publicId);
  const res = await fetch(`${API_BASE_URL}/api/delete-image`, { method: 'POST', body: fd });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || 'Delete failed');
  }
  return true;
}

export async function apiDeleteFolder(pineconeKey, cloudinarySecret, folderName) {
  const fd = new FormData();
  fd.append('user_pinecone_key', pineconeKey);
  fd.append('user_cloudinary_url', cloudinarySecret);
  fd.append('folder_name', folderName);
  const res = await fetch(`${API_BASE_URL}/api/delete-folder`, { method: 'POST', body: fd });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || 'Folder delete failed');
  }
  return true;
}

export async function apiResetDatabase(pineconeKey, cloudinarySecret, userId) {
  const fd = new FormData();
  fd.append('user_pinecone_key', pineconeKey);
  fd.append('user_cloudinary_url', cloudinarySecret);
  fd.append('user_id', userId);
  const res = await fetch(`${API_BASE_URL}/api/reset-database`, { method: 'POST', body: fd });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || 'Reset failed');
  }
  return true;
}

export async function apiDeleteAccount(pineconeKey, cloudinarySecret, userId) {
  const fd = new FormData();
  fd.append('user_pinecone_key', pineconeKey);
  fd.append('user_cloudinary_url', cloudinarySecret);
  fd.append('user_id', userId);
  const res = await fetch(`${API_BASE_URL}/api/delete-account`, { method: 'POST', body: fd });
  // Non-fatal error, just warn
  if (!res.ok) console.warn('Backend delete account warning:', res.status);
}

export async function apiVerifyKeys(pineconeKey, cloudinaryUrl) {
  const fd = new FormData();
  fd.append('pinecone_key', pineconeKey);
  fd.append('cloudinary_url', cloudinaryUrl);
  const res = await fetch(`${API_BASE_URL}/api/verify-keys`, { method: 'POST', body: fd });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || 'Verification failed');
  }
  return true;
}

export async function apiGetCategories(cloudinaryUrl) {
  const fd = new FormData();
  fd.append('user_cloudinary_url', cloudinaryUrl);
  const res = await fetch(`${API_BASE_URL}/api/categories`, { method: 'POST', body: fd });
  if (!res.ok) return [];
  const data = await res.json();
  return data.categories || [];
}

export async function apiGetFolderImages(cloudinaryUrl, folderName, cursor = '', pageSize = 60) {
  const fd = new FormData();
  fd.append('user_cloudinary_url', cloudinaryUrl);
  fd.append('folder_name', folderName);
  fd.append('next_cursor', cursor);
  fd.append('page_size', String(pageSize));
  const res = await fetch(`${API_BASE_URL}/api/cloudinary/folder-images`, { method: 'POST', body: fd });
  if (!res.ok) throw new Error('Failed to load images');
  const data = await res.json();
  return { images: data.images || [], nextCursor: data.next_cursor || '' };
}