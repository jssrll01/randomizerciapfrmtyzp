// Safe localStorage layer: versioned keys, a versioned envelope, migrations,
// try/catch on every access and an in-memory fallback when storage is unavailable.
import { SCHEMA_VERSION } from './schema';

const NS = 'randomizer';
export const KEYS = {
  data: NS + ':v' + SCHEMA_VERSION + ':data',
  settings: NS + ':v' + SCHEMA_VERSION + ':settings',
  corrupt: NS + ':corrupt-backup'
};
// Keys written by older schema versions (checked when the current key is empty).
const LEGACY_KEYS = { data: [], settings: [] };
// MIGRATIONS[n] upgrades a stored payload from schema n to n + 1. Add entries when SCHEMA_VERSION grows.
const MIGRATIONS = {};

const mem = new Map();
const memoryBackend = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
  key: (i) => { const keys = Array.from(mem.keys()); return i < keys.length ? keys[i] : null; },
  get length() { return mem.size; }
};

let backend = null;
let persistent = true;

function getBackend() {
  if (backend) return backend;
  try {
    const s = window.localStorage;
    const probe = '__rz_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    backend = s;
    persistent = true;
  } catch (e) {
    backend = memoryBackend;
    persistent = false;
  }
  return backend;
}

export function isPersistent() {
  getBackend();
  return persistent;
}

export function isQuotaError(e) {
  return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
}

function readRaw(key) {
  try { return getBackend().getItem(key); } catch (e) { return null; }
}

function writeRaw(key, value) {
  try {
    getBackend().setItem(key, value);
    return { ok: true };
  } catch (e) {
    return { ok: false, quota: isQuotaError(e), error: e };
  }
}

function stashCorrupt(key, raw) {
  writeRaw(KEYS.corrupt, JSON.stringify({ key, at: Date.now(), raw: String(raw).slice(0, 200000) }));
}

// Returns { data, status } where status is ok | empty | corrupt | migrated | newer.
export function loadState(key, fallback, legacy = []) {
  let raw = readRaw(key);
  for (let i = 0; raw == null && i < legacy.length; i++) raw = readRaw(legacy[i]);
  if (raw == null) return { data: fallback, status: 'empty' };
  let env;
  try { env = JSON.parse(raw); } catch (e) { stashCorrupt(key, raw); return { data: fallback, status: 'corrupt' }; }
  if (!env || typeof env !== 'object' || typeof env.v !== 'number' || !('data' in env)) {
    stashCorrupt(key, raw);
    return { data: fallback, status: 'corrupt' };
  }
  if (env.v > SCHEMA_VERSION) return { data: env.data, status: 'newer' };
  let data = env.data;
  let v = env.v;
  let migrated = false;
  while (v < SCHEMA_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) break;
    try { data = step(data); } catch (e) { stashCorrupt(key, raw); return { data: fallback, status: 'corrupt' }; }
    v += 1;
    migrated = true;
  }
  return { data, status: migrated ? 'migrated' : 'ok' };
}

export function loadDataState(fallback) { return loadState(KEYS.data, fallback, LEGACY_KEYS.data); }
export function loadSettingsState(fallback) { return loadState(KEYS.settings, fallback, LEGACY_KEYS.settings); }

// Returns { ok } or { ok: false, quota, error }.
export function saveState(key, data) {
  let payload;
  try { payload = JSON.stringify({ v: SCHEMA_VERSION, savedAt: Date.now(), data }); } catch (e) { return { ok: false, quota: false, error: e }; }
  return writeRaw(key, payload);
}

export function storageUsage() {
  const b = getBackend();
  let used = 0;
  try {
    for (let i = 0; i < b.length; i++) {
      const k = b.key(i);
      if (k && k.indexOf(NS + ':') === 0) used += k.length + (b.getItem(k) || '').length;
    }
  } catch (e) { /* ignore */ }
  const quota = 5 * 1024 * 1024;
  return { usedBytes: used, quotaBytes: quota, ratio: Math.min(1, used / quota), persistent };
}

export function clearAppStorage() {
  const b = getBackend();
  try {
    const doomed = [];
    for (let i = 0; i < b.length; i++) {
      const k = b.key(i);
      if (k && k.indexOf(NS + ':') === 0) doomed.push(k);
    }
    doomed.forEach((k) => b.removeItem(k));
  } catch (e) { /* ignore */ }
  mem.clear();
}
