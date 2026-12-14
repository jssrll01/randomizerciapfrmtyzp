// Behavior locks. These are deterrents only. Editable fields always stay usable.
const EDITABLE = 'input, textarea, [contenteditable="true"], .selectable';
const editable = (t) => {
  const el = t && t.nodeType === 1 ? t : t && t.parentElement;
  return !!(el && el.closest && el.closest(EDITABLE));
};

export function installLocks() {
  if (typeof window === 'undefined' || window.__rzLocks) return;
  window.__rzLocks = true;
  const stop = (e) => e.preventDefault();
  document.addEventListener('contextmenu', (e) => { if (!editable(e.target)) stop(e); });
  document.addEventListener('selectstart', (e) => { if (!editable(e.target)) stop(e); });
  document.addEventListener('dragstart', (e) => { if (!editable(e.target)) stop(e); });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, stop));
  document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', (e) => {
    const c = e.code || '';
    const mod = e.ctrlKey || e.metaKey;
    let block = /^F([1-4]|[6-9]|1[0-2])$/.test(c);
    if (mod && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK'].indexOf(c) > -1) block = true;
    if (e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU'].indexOf(c) > -1) block = true;
    if (mod && (c === 'KeyU' || c === 'KeyS')) block = true;
    if (mod && ['Equal', 'Minus', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0'].indexOf(c) > -1) block = true;
    if (block) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}
