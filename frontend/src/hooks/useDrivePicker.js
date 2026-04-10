// src/hooks/useDrivePicker.js
// Based on original useGoogleDrive.js, merged into a hook

export function loadGapiScript() {
  return new Promise((resolve) => {
    if (window.gapi) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/api.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
}

export async function openDrivePicker(accessToken, onFilePicked) {
  await loadGapiScript();
  await new Promise(r => window.gapi.load('picker', r));
  const pickerCallback = async (data) => {
    if (data.action !== window.google.picker.Action.PICKED) return;
    const file = data.docs[0];
    const url = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    const blob = await res.blob();
    onFilePicked(new File([blob], file.name, { type: blob.type || 'image/jpeg' }));
  };
  await new Promise((resolve) => {
    if (window.google?.picker) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/platform.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
  const picker = new window.google.picker.PickerBuilder()
    .addView(window.google.picker.ViewId.DOCS_IMAGES)
    .setOAuthToken(accessToken)
    .setCallback(pickerCallback)
    .build();
  picker.setVisible(true);
}

export async function openDrivePickerMulti(accessToken, onFilesPicked, onBatchProgress) {
  await loadGapiScript();
  await new Promise(r => window.gapi.load('picker', r));
  const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
  const pickerCallback = async (data) => {
    if (data.action !== window.google.picker.Action.PICKED) return;
    const allFiles = data.docs;
    const BATCH = 5;
    const total = allFiles.length;
    const allValid = [], allSkipped = [];
    if (onBatchProgress) onBatchProgress({ downloaded: 0, total, valid: 0, skipped: 0 });
    for (let i = 0; i < total; i += BATCH) {
      const chunk = allFiles.slice(i, i + BATCH);
      const results = await Promise.all(chunk.map(async (file) => {
        try {
          if (file.sizeBytes && file.sizeBytes > MAX_BYTES) return { skip: true, name: file.name, reason: 'Too large (>10MB)' };
          const url = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
          const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
          if (!res.ok) return { skip: true, name: file.name, reason: `HTTP ${res.status}` };
          const blob = await res.blob();
          const mime = blob.type || file.mimeType || 'image/jpeg';
          if (!mime.startsWith('image/')) return { skip: true, name: file.name, reason: 'Not an image' };
          return { skip: false, file: new File([blob], file.name, { type: mime }) };
        } catch (err) {
          return { skip: true, name: file.name, reason: err.message };
        }
      }));
      results.forEach(r => { if (r.skip) allSkipped.push(r); else allValid.push(r.file); });
      if (onBatchProgress) {
        onBatchProgress({ downloaded: Math.min(i + BATCH, total), total, valid: allValid.length, skipped: allSkipped.length, batch: allValid.slice(-BATCH), batchSkipped: results.filter(r=>r.skip) });
      }
      await new Promise(r => setTimeout(r, 20));
    }
    onFilesPicked(allValid, allSkipped);
  };
  await new Promise((resolve) => {
    if (window.google?.picker) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/platform.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
  const view = new window.google.picker.View(window.google.picker.ViewId.DOCS_IMAGES);
  view.setMimeTypes('image/jpeg,image/png,image/webp,image/gif');
  const picker = new window.google.picker.PickerBuilder()
    .addView(view)
    .setOAuthToken(accessToken)
    .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
    .setCallback(pickerCallback)
    .build();
  picker.setVisible(true);
}