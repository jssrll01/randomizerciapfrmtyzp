import { LIMITS } from './schema';
import { formatBytes } from './format';

export function safeFilename(name, fallback = 'randomizer') {
  const base = String(name || '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60);
  return base || fallback;
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = /\.json$/i.test(filename) ? filename : filename + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function readFileText(file, maxBytes = LIMITS.maxFileBytes) {
  return new Promise((resolve, reject) => {
    if (!file) { reject(new Error('No file was selected.')); return; }
    if (file.size > maxBytes) { reject(new Error('This file is too large. The limit is ' + formatBytes(maxBytes) + '.')); return; }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsText(file);
  });
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* use fallback */ }
  try {
    const t = document.createElement('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  } catch (e) {
    return false;
  }
}

export async function readClipboardText() {
  try { return await navigator.clipboard.readText(); } catch (e) { return null; }
}
