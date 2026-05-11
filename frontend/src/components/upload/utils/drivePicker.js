// src/features/upload/utils/drivePicker.js
export function loadGapiScript() {
  return new Promise((resolve) => {
    if (window.gapi) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://apis.google.com/js/api.js';
    s.onload = resolve;
    document.head.appendChild(s);
  });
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
      const results = await Promise.all(chunk.map(async (f) => {
        try {
          const url = `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`;
          const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
          if (!res.ok) return { skip: true, name: f.name, reason: 'Download failed' };
          const blob = await res.blob();
          if (blob.size > MAX_BYTES) return { skip: true, name: f.name, reason: (blob.size/1024/1024).toFixed(1) + ' MB exceeds 10 MB limit' };
          return { skip: false, file: new File([blob], f.name, { type: blob.type || 'image/jpeg' }) };
        } catch { return { skip: true, name: f.name, reason: 'Download error' }; }
      }));

      const batchValid = results.filter(r => !r.skip).map(r => r.file);
      const batchSkipped = results.filter(r => r.skip);
      allValid.push(...batchValid); allSkipped.push(...batchSkipped);

      if (onBatchProgress) onBatchProgress({ downloaded: Math.min(i + BATCH, total), total, valid: allValid.length, skipped: allSkipped.length, batch: batchValid, batchSkipped });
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
  const picker = new window.google.picker.PickerBuilder().addView(view).setOAuthToken(accessToken)
    .setCallback(pickerCallback).setTitle('Select images from Google Drive')
    .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED).build();
  picker.setVisible(true);
}