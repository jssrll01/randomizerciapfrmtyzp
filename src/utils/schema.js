// Data model, sanitizers, settings defaults and JSON import/export validation.
import { uid } from './id';

export const SCHEMA_VERSION = 1;
export const APP_ID = 'randomizer';

export const LIMITS = {
  listName: 60, optionText: 120, optionNote: 280, tag: 24, maxTags: 6,
  maxOptions: 1000, maxLists: 200, maxHistory: 500, maxSnapshot: 200,
  maxFileBytes: 2 * 1024 * 1024
};

export const OPTION_COLORS = ['slate', 'teal', 'green', 'amber', 'coral', 'rose', 'sky'];
export const PICK_MODES = ['wheel', 'reel', 'cards', 'names', 'countdown'];
export const ACCENT_IDS = ['teal', 'emerald', 'amber', 'coral', 'rose', 'ocean'];

export const DEFAULT_SETTINGS = {
  theme: 'system', accent: 'teal', fontScale: 1, radius: 'default', animation: 'full', density: 'comfortable',
  defaultMode: 'wheel', defaultListId: null, duration: 5, useCountdown: false, countdownSeconds: 3,
  sound: true, haptics: true, confetti: true, keepAwake: false,
  noRepeat: false, removeWinner: false, winnerCount: 1, historyEnabled: true,
  language: 'en', onboardingDone: false, lastBackupAt: null, backupReminderDays: 14
};

const finite = (v, fb) => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const firstArray = (...c) => c.find(Array.isArray) || null;

export function cleanText(value, max, keepLines = false) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  let s = String(value);
  s = keepLines ? s.replace(/\r\n?/g, '\n').trim() : s.replace(/\s+/g, ' ').trim();
  return s.slice(0, max);
}

export function cleanTags(tags) {
  if (!Array.isArray(tags)) return [];
  const out = [];
  for (const t of tags) {
    const c = cleanText(t, LIMITS.tag);
    if (c && !out.some((x) => x.toLowerCase() === c.toLowerCase())) out.push(c);
    if (out.length >= LIMITS.maxTags) break;
  }
  return out;
}

export function sanitizeSettings(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULT_SETTINGS;
  const en = (v, list, fb) => (list.includes(v) ? v : fb);
  const nm = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb; };
  const bl = (v, fb) => (typeof v === 'boolean' ? v : fb);
  return {
    theme: en(r.theme, ['system', 'light', 'dark'], d.theme),
    accent: en(r.accent, ACCENT_IDS, d.accent),
    fontScale: nm(r.fontScale, 0.85, 1.3, d.fontScale),
    radius: en(r.radius, ['sharp', 'default', 'round'], d.radius),
    animation: en(r.animation, ['full', 'reduced', 'off'], d.animation),
    density: en(r.density, ['comfortable', 'compact'], d.density),
    defaultMode: en(r.defaultMode, PICK_MODES, d.defaultMode),
    defaultListId: typeof r.defaultListId === 'string' ? r.defaultListId : null,
    duration: nm(r.duration, 2, 12, d.duration),
    useCountdown: bl(r.useCountdown, d.useCountdown),
    countdownSeconds: Math.round(nm(r.countdownSeconds, 1, 10, d.countdownSeconds)),
    sound: bl(r.sound, d.sound), haptics: bl(r.haptics, d.haptics), confetti: bl(r.confetti, d.confetti),
    keepAwake: bl(r.keepAwake, d.keepAwake), noRepeat: bl(r.noRepeat, d.noRepeat),
    removeWinner: bl(r.removeWinner, d.removeWinner),
    winnerCount: Math.round(nm(r.winnerCount, 1, 10, d.winnerCount)),
    historyEnabled: bl(r.historyEnabled, d.historyEnabled),
    language: en(r.language, ['en'], d.language),
    onboardingDone: bl(r.onboardingDone, d.onboardingDone),
    lastBackupAt: finite(r.lastBackupAt, null),
    backupReminderDays: Math.round(nm(r.backupReminderDays, 0, 90, d.backupReminderDays))
  };
}

export function sanitizeOption(raw) {
  let src = raw;
  if (typeof src === 'string' || typeof src === 'number') src = { text: String(src) };
  if (!src || typeof src !== 'object' || Array.isArray(src)) return null;
  const text = cleanText(src.text, LIMITS.optionText) || cleanText(src.name, LIMITS.optionText) ||
    cleanText(src.label, LIMITS.optionText) || cleanText(src.title, LIMITS.optionText) || cleanText(src.value, LIMITS.optionText);
  if (!text) return null;
  const w = Math.round(Number(src.weight));
  return {
    id: typeof src.id === 'string' && src.id ? src.id.slice(0, 64) : uid('opt'),
    text,
    note: cleanText(src.note ?? src.description, LIMITS.optionNote, true),
    color: OPTION_COLORS.includes(src.color) ? src.color : null,
    weight: Number.isFinite(w) ? Math.min(100, Math.max(1, w)) : 1,
    enabled: src.enabled !== false,
    createdAt: finite(src.createdAt, Date.now())
  };
}

export function sanitizeList(raw, opts = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = firstArray(raw.options, raw.items, raw.entries, raw.choices) || [];
  const seen = new Set();
  const idMap = new Map();
  const options = [];
  for (const item of src.slice(0, LIMITS.maxOptions)) {
    const opt = sanitizeOption(item);
    if (!opt) continue;
    const oldId = opt.id;
    if (opts.regenerateIds || seen.has(opt.id)) opt.id = uid('opt');
    seen.add(opt.id);
    idMap.set(oldId, opt.id);
    options.push(opt);
  }
  const excludedIds = (Array.isArray(raw.excludedIds) ? raw.excludedIds : []).map((id) => idMap.get(id)).filter(Boolean);
  const now = Date.now();
  return {
    id: opts.regenerateIds || typeof raw.id !== 'string' || !raw.id ? uid('list') : raw.id.slice(0, 64),
    name: cleanText(raw.name ?? raw.title, LIMITS.listName) || 'Untitled list',
    options, excludedIds,
    tags: cleanTags(raw.tags),
    pinned: raw.pinned === true, archived: raw.archived === true, weighted: raw.weighted === true,
    createdAt: finite(raw.createdAt, now), updatedAt: finite(raw.updatedAt, now)
  };
}

export function createList(partial = {}) {
  const now = Date.now();
  return sanitizeList({ ...partial, id: uid('list'), createdAt: now, updatedAt: now });
}

export function createOption(partial = {}) {
  return sanitizeOption({ ...partial, id: undefined, createdAt: Date.now() });
}

export function sanitizeHistoryEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const winners = (Array.isArray(raw.winners) ? raw.winners : []).map((w) => {
    const o = typeof w === 'string' ? { text: w } : w;
    if (!o || typeof o !== 'object') return null;
    const text = cleanText(o.text, LIMITS.optionText);
    if (!text) return null;
    return { id: typeof o.id === 'string' ? o.id.slice(0, 64) : uid('opt'), text, color: OPTION_COLORS.includes(o.color) ? o.color : null };
  }).filter(Boolean);
  if (!winners.length) return null;
  const snapshot = (Array.isArray(raw.snapshot) ? raw.snapshot : []).slice(0, LIMITS.maxSnapshot)
    .map((o) => sanitizeOption(o)).filter(Boolean)
    .map((o) => ({ text: o.text, weight: o.weight, enabled: o.enabled, note: o.note, color: o.color }));
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : uid('hist'),
    listId: typeof raw.listId === 'string' ? raw.listId : '',
    listName: cleanText(raw.listName, LIMITS.listName) || 'Untitled list',
    winners,
    mode: PICK_MODES.includes(raw.mode) ? raw.mode : 'wheel',
    at: finite(raw.at, Date.now()),
    snapshot
  };
}

/* ---------- JSON import validation ---------- */

export function parseJsonText(text) {
  const t = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!t) return { ok: false, error: 'The file is empty.' };
  try {
    return { ok: true, value: JSON.parse(t) };
  } catch (e) {
    return { ok: false, error: 'This file is not valid JSON. Check for missing commas, quotes or brackets and try again.' };
  }
}

const looksLikeList = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && !!firstArray(o.options, o.items, o.entries, o.choices);

export function validateImport(input) {
  const errors = [];
  const warnings = [];
  let kind = 'unknown';
  let rawLists = [];
  let rawHistory = [];

  if (Array.isArray(input)) {
    if (input.length === 0) errors.push('The file contains an empty array. Add at least two options.');
    else if (input.every(looksLikeList)) { kind = 'lists'; rawLists = input; }
    else { kind = 'options'; rawLists = [{ name: 'Imported list', options: input }]; }
  } else if (input && typeof input === 'object') {
    if (Array.isArray(input.lists)) { kind = input.type === 'backup' ? 'backup' : 'lists'; rawLists = input.lists; if (Array.isArray(input.history)) rawHistory = input.history; }
    else if (looksLikeList(input.list)) { kind = 'list'; rawLists = [input.list]; }
    else if (looksLikeList(input)) { kind = 'list'; rawLists = [input]; }
    else if (Array.isArray(input.history)) { kind = 'history'; rawHistory = input.history; }
    else errors.push('No options were found. Use a list like ["Pizza", "Sushi"] or an object with an "options" array.');
  } else {
    errors.push('The file must contain a JSON array or object, for example ["Pizza", "Sushi"].');
  }

  const lists = [];
  let skipped = 0;
  if (!errors.length) {
    if (rawLists.length > LIMITS.maxLists) { warnings.push('Only the first ' + LIMITS.maxLists + ' lists were read.'); rawLists = rawLists.slice(0, LIMITS.maxLists); }
    for (const rl of rawLists) {
      const list = sanitizeList(rl, { regenerateIds: true });
      if (!list) { skipped++; continue; }
      const rawOpts = (rl && firstArray(rl.options, rl.items, rl.entries, rl.choices)) || [];
      skipped += Math.max(0, rawOpts.length - list.options.length);
      if (!list.options.length) warnings.push('"' + list.name + '" has no valid options.');
      lists.push(list);
    }
  }
  const history = rawHistory.slice(0, LIMITS.maxHistory).map(sanitizeHistoryEntry).filter(Boolean);
  const optionCount = lists.reduce((s, l) => s + l.options.length, 0);
  if (!errors.length && optionCount === 0 && history.length === 0) {
    errors.push('No valid options were found. Each option should be text, for example "Pizza", or an object with a "text" field.');
  }
  if (skipped > 0) warnings.push(skipped + (skipped === 1 ? ' entry was' : ' entries were') + ' skipped because they were empty, invalid or over the limit.');
  if (kind === 'options' && optionCount === 1) warnings.push('Only one option was found. You need at least 2 to start a pick.');
  return { ok: errors.length === 0, kind, lists, history, errors, warnings, optionCount };
}

/* ---------- Export builders ---------- */

const exportList = (l) => ({
  id: l.id, name: l.name, tags: l.tags, pinned: l.pinned, archived: l.archived, weighted: l.weighted,
  options: l.options.map((o) => ({ id: o.id, text: o.text, note: o.note, color: o.color, weight: o.weight, enabled: o.enabled }))
});

export function buildListExport(list) {
  return { app: APP_ID, type: 'list', version: SCHEMA_VERSION, exportedAt: new Date().toISOString(), list: exportList(list) };
}
export function buildBackupExport(lists, history) {
  return { app: APP_ID, type: 'backup', version: SCHEMA_VERSION, exportedAt: new Date().toISOString(), lists: lists.map(exportList), history };
}
export function buildHistoryExport(history) {
  return { app: APP_ID, type: 'history', version: SCHEMA_VERSION, exportedAt: new Date().toISOString(), history };
}
