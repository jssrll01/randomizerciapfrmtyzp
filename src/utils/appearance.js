import { getAccent } from './accents';

const MOTION = {
  full: { scale: 1, shift: '14px' },
  reduced: { scale: 0.5, shift: '0px' },
  off: { scale: 0, shift: '0px' }
};

export function resolveTheme(pref) {
  if (pref === 'light' || pref === 'dark') return pref;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch (e) {
    return 'light';
  }
}

// The OS reduced-motion setting downgrades "full" to "reduced".
export function resolveMotion(pref) {
  let m = MOTION[pref] ? pref : 'full';
  try {
    if (m === 'full' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) m = 'reduced';
  } catch (e) { /* ignore */ }
  return m;
}

export function getMotionScale() {
  const m = document.documentElement.getAttribute('data-motion');
  return MOTION[m] ? MOTION[m].scale : 1;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) + ' ' + ((n >> 8) & 255) + ' ' + (n & 255);
}

export function applyAppearance(s) {
  const root = document.documentElement;
  const theme = resolveTheme(s.theme);
  const a = getAccent(s.accent)[theme];
  const motion = resolveMotion(s.animation);
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-motion', motion);
  root.setAttribute('data-radius', s.radius);
  root.setAttribute('data-density', s.density);
  const st = root.style;
  st.colorScheme = theme;
  st.setProperty('--accent', a.base);
  st.setProperty('--accent-hover', a.hover);
  st.setProperty('--accent-soft', a.soft);
  st.setProperty('--accent-contrast', a.contrast);
  st.setProperty('--accent-rgb', hexToRgb(a.base));
  st.setProperty('--font-scale', String(s.fontScale));
  st.setProperty('--motion-scale', String(MOTION[motion].scale));
  st.setProperty('--motion-shift', MOTION[motion].shift);
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#101211' : '#f6f6f3');
}
