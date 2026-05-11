// src/features/search/utils/drivePicker.js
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
    const url  = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;
    const res  = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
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
  
  const view = new window.google.picker.View(window.google.picker.ViewId.DOCS_IMAGES);
  new window.google.picker.PickerBuilder()
    .addView(view).setOAuthToken(accessToken).setCallback(pickerCallback)
    .setTitle('Select an image from Google Drive').build().setVisible(true);
}