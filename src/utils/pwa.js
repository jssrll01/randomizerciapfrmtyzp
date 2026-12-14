// Service worker registration, update flow and install prompt, exposed as a tiny external store.
let snapshot = { canInstall: false, updateReady: false, offlineReady: false, installed: false };
const listeners = new Set();
let installEvent = null;
let registration = null;
let updateRequested = false;
let started = false;

function set(patch) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((l) => l());
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function getSnapshot() {
  return snapshot;
}

export function isStandalone() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch (e) {
    return false;
  }
}

export async function promptInstall() {
  if (!installEvent) return false;
  try {
    installEvent.prompt();
    const choice = await installEvent.userChoice;
    installEvent = null;
    set({ canInstall: false });
    return choice.outcome === 'accepted';
  } catch (e) {
    return false;
  }
}

export function applyUpdate() {
  updateRequested = true;
  if (registration && registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' });
  else window.location.reload();
}

export function initPwa() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; set({ canInstall: true }); });
  window.addEventListener('appinstalled', () => { installEvent = null; set({ canInstall: false, installed: true }); });
  if (isStandalone()) set({ installed: true });
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updateRequested) window.location.reload();
  });

  const register = () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      registration = reg;
      if (reg.waiting && navigator.serviceWorker.controller) set({ updateReady: true });
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state !== 'installed') return;
          if (navigator.serviceWorker.controller) set({ updateReady: true });
          else set({ offlineReady: true });
        });
      });
      setInterval(() => { reg.update().catch(() => {}); }, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
