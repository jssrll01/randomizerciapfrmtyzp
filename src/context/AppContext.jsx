// Main store: lists, history and settings. Two contexts keep re-renders small:
// state changes often, the actions object never changes.
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef } from 'react';
import {
  DEFAULT_SETTINGS, LIMITS, cleanTags, cleanText, createList, createOption,
  sanitizeHistoryEntry, sanitizeList, sanitizeOption, sanitizeSettings
} from '../utils/schema';
import { KEYS, clearAppStorage, isPersistent, loadDataState, loadSettingsState, saveState } from '../utils/storage';
import { applyAppearance } from '../utils/appearance';
import { normalizeKey, sortOptions } from '../utils/selectors';

const StateCtx = createContext(null);
const ActionsCtx = createContext(null);
const UNDO_CAP = 50;

function init() {
  const d = loadDataState({ lists: [], history: [] });
  const s = loadSettingsState(DEFAULT_SETTINGS);
  const raw = d.data && typeof d.data === 'object' ? d.data : {};
  const lists = (Array.isArray(raw.lists) ? raw.lists : []).slice(0, LIMITS.maxLists).map((l) => sanitizeList(l)).filter(Boolean);
  const history = (Array.isArray(raw.history) ? raw.history : []).slice(0, LIMITS.maxHistory).map(sanitizeHistoryEntry).filter(Boolean);
  return {
    data: { lists, history }, past: [], future: [],
    settings: sanitizeSettings(s.data),
    status: { data: d.status, settings: s.status },
    saveError: null
  };
}

const editList = (data, id, fn) => ({
  ...data,
  lists: data.lists.map((l) => (l.id === id ? { ...fn(l), updatedAt: Date.now() } : l))
});

function reducer(state, a) {
  switch (a.type) {
    case 'apply': {
      const next = a.fn(state.data);
      if (next === state.data) return state;
      if (!a.undo) return { ...state, data: next };
      return { ...state, data: next, past: state.past.concat([state.data.lists]).slice(-UNDO_CAP), future: [] };
    }
    case 'undo': {
      if (!state.past.length) return state;
      return { ...state, data: { ...state.data, lists: state.past[state.past.length - 1] }, past: state.past.slice(0, -1), future: state.future.concat([state.data.lists]) };
    }
    case 'redo': {
      if (!state.future.length) return state;
      return { ...state, data: { ...state.data, lists: state.future[state.future.length - 1] }, future: state.future.slice(0, -1), past: state.past.concat([state.data.lists]) };
    }
    case 'settings':
      return { ...state, settings: sanitizeSettings({ ...state.settings, ...a.patch }) };
    case 'resetSettings':
      return { ...state, settings: sanitizeSettings({ ...DEFAULT_SETTINGS, onboardingDone: state.settings.onboardingDone, lastBackupAt: state.settings.lastBackupAt }) };
    case 'resetAll':
      return { ...state, data: { lists: [], history: [] }, past: [], future: [], settings: sanitizeSettings(DEFAULT_SETTINGS) };
    case 'saveError':
      return state.saveError === a.value ? state : { ...state, saveError: a.value };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, init);
  const ref = useRef(state);
  ref.current = state;
  const blocked = state.status.data === 'newer';

  useEffect(() => {
    if (blocked) return undefined;
    const t = setTimeout(() => {
      const r = saveState(KEYS.data, state.data);
      dispatch({ type: 'saveError', value: r.ok ? null : (r.quota ? 'quota' : 'error') });
    }, 250);
    return () => clearTimeout(t);
  }, [state.data, blocked]);

  useEffect(() => { saveState(KEYS.settings, state.settings); }, [state.settings]);

  useEffect(() => {
    const flush = () => {
      if (blocked) return;
      saveState(KEYS.data, ref.current.data);
      saveState(KEYS.settings, ref.current.settings);
    };
    const vis = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', vis); };
  }, [blocked]);

  useLayoutEffect(() => {
    applyAppearance(state.settings);
    if (!window.matchMedia) return undefined;
    const fn = () => applyAppearance(ref.current.settings);
    let mqs = [];
    try { mqs = [window.matchMedia('(prefers-color-scheme: dark)'), window.matchMedia('(prefers-reduced-motion: reduce)')]; } catch (e) { return undefined; }
    mqs.forEach((m) => { if (m.addEventListener) m.addEventListener('change', fn); else m.addListener(fn); });
    return () => mqs.forEach((m) => { if (m.removeEventListener) m.removeEventListener('change', fn); else m.removeListener(fn); });
  }, [state.settings]);

  const actions = useMemo(() => {
    const apply = (fn, undo = true) => dispatch({ type: 'apply', fn, undo });
    const find = (id) => ref.current.data.lists.find((l) => l.id === id);
    const uniq = (arr) => Array.from(new Set(arr));
    return {
      createList(partial) {
        if (ref.current.data.lists.length >= LIMITS.maxLists) return null;
        const list = createList(partial);
        apply((d) => ({ ...d, lists: [list, ...d.lists] }));
        return list.id;
      },
      duplicateList(id) {
        const src = find(id);
        if (!src || ref.current.data.lists.length >= LIMITS.maxLists) return null;
        const now = Date.now();
        const copy = sanitizeList({ ...src, name: cleanText(src.name + ' copy', LIMITS.listName), pinned: false, archived: false, excludedIds: [], createdAt: now, updatedAt: now }, { regenerateIds: true });
        apply((d) => {
          const lists = d.lists.slice();
          lists.splice(d.lists.findIndex((l) => l.id === id) + 1, 0, copy);
          return { ...d, lists };
        });
        return copy.id;
      },
      deleteList(id) {
        apply((d) => ({ ...d, lists: d.lists.filter((l) => l.id !== id) }));
        if (ref.current.settings.defaultListId === id) dispatch({ type: 'settings', patch: { defaultListId: null } });
      },
      updateList(id, patch) {
        const p = {};
        if ('name' in patch) { const n = cleanText(patch.name, LIMITS.listName); if (n) p.name = n; }
        if ('tags' in patch) p.tags = cleanTags(patch.tags);
        ['pinned', 'archived', 'weighted'].forEach((k) => { if (typeof patch[k] === 'boolean') p[k] = patch[k]; });
        apply((d) => editList(d, id, (l) => ({ ...l, ...p })));
      },
      addOption(listId, partial) {
        const list = find(listId);
        if (!list || list.options.length >= LIMITS.maxOptions) return null;
        const opt = createOption(partial);
        if (!opt) return null;
        apply((d) => editList(d, listId, (l) => ({ ...l, options: l.options.concat(opt) })));
        return opt.id;
      },
      // texts: array of strings or option objects. Returns { added, skipped }.
      addOptions(listId, texts, skipDuplicates = true) {
        const list = find(listId);
        if (!list) return { added: 0, skipped: texts.length };
        const seen = new Set(skipDuplicates ? list.options.map((o) => normalizeKey(o.text)) : []);
        const room = LIMITS.maxOptions - list.options.length;
        const fresh = [];
        let skipped = 0;
        for (const t of texts) {
          const opt = createOption(typeof t === 'string' ? { text: t } : t);
          if (!opt || fresh.length >= room) { skipped += 1; continue; }
          const k = normalizeKey(opt.text);
          if (skipDuplicates && seen.has(k)) { skipped += 1; continue; }
          seen.add(k);
          fresh.push(opt);
        }
        if (fresh.length) apply((d) => editList(d, listId, (l) => ({ ...l, options: l.options.concat(fresh) })));
        return { added: fresh.length, skipped };
      },
      updateOption(listId, optId, patch) {
        const list = find(listId);
        const cur = list && list.options.find((o) => o.id === optId);
        if (!cur) return false;
        const next = sanitizeOption({ ...cur, ...patch, id: cur.id });
        if (!next) return false;
        apply((d) => editList(d, listId, (l) => ({ ...l, options: l.options.map((o) => (o.id === optId ? next : o)) })));
        return true;
      },
      removeOption(listId, optId) {
        apply((d) => editList(d, listId, (l) => ({ ...l, options: l.options.filter((o) => o.id !== optId), excludedIds: l.excludedIds.filter((x) => x !== optId) })));
      },
      moveOption(listId, optId, dir) {
        apply((d) => editList(d, listId, (l) => {
          const i = l.options.findIndex((o) => o.id === optId);
          const j = i + (dir < 0 ? -1 : 1);
          if (i < 0 || j < 0 || j >= l.options.length) return l;
          const options = l.options.slice();
          const t = options[i]; options[i] = options[j]; options[j] = t;
          return { ...l, options };
        }));
      },
      sortList(listId, kind) {
        apply((d) => editList(d, listId, (l) => ({ ...l, options: sortOptions(l.options, kind) })));
      },
      setAllEnabled(listId, enabled) {
        apply((d) => editList(d, listId, (l) => ({ ...l, options: l.options.map((o) => ({ ...o, enabled })) })));
      },
      clearOptions(listId) {
        apply((d) => editList(d, listId, (l) => ({ ...l, options: [], excludedIds: [] })));
      },
      excludeWinners(listId, ids) {
        apply((d) => editList(d, listId, (l) => ({ ...l, excludedIds: uniq(l.excludedIds.concat(ids)) })), false);
      },
      removeOptions(listId, ids) {
        const gone = new Set(ids);
        apply((d) => editList(d, listId, (l) => ({ ...l, options: l.options.filter((o) => !gone.has(o.id)), excludedIds: l.excludedIds.filter((x) => !gone.has(x)) })), false);
      },
      resetPickState(listId) {
        apply((d) => editList(d, listId, (l) => (l.excludedIds.length ? { ...l, excludedIds: [] } : l)), false);
      },
      resetAllPickState() {
        apply((d) => ({ ...d, lists: d.lists.map((l) => (l.excludedIds.length ? { ...l, excludedIds: [] } : l)) }), false);
      },
      addHistory(entry) {
        const e = sanitizeHistoryEntry(entry);
        if (!e) return null;
        apply((d) => ({ ...d, history: [e].concat(d.history).slice(0, LIMITS.maxHistory) }), false);
        return e.id;
      },
      deleteHistory(id) {
        apply((d) => ({ ...d, history: d.history.filter((h) => h.id !== id) }), false);
      },
      clearHistory(listId) {
        apply((d) => ({ ...d, history: listId ? d.history.filter((h) => h.listId !== listId) : [] }), false);
      },
      // Creates a new list from the options saved in a history entry.
      restoreFromHistory(entryId) {
        const e = ref.current.data.history.find((h) => h.id === entryId);
        if (!e || !e.snapshot.length || ref.current.data.lists.length >= LIMITS.maxLists) return null;
        const list = createList({ name: cleanText(e.listName + ' restored', LIMITS.listName), options: e.snapshot });
        apply((d) => ({ ...d, lists: [list].concat(d.lists) }));
        return list.id;
      },
      importData(payload, mode = 'merge') {
        const lists = payload.lists || [];
        const history = payload.history || [];
        const cur = ref.current.data;
        let nextLists;
        let nextHistory;
        if (mode === 'replace') {
          nextLists = lists.slice(0, LIMITS.maxLists);
          nextHistory = history.length ? history.slice(0, LIMITS.maxHistory) : cur.history;
        } else {
          nextLists = cur.lists.concat(lists).slice(0, LIMITS.maxLists);
          const ids = new Set(cur.history.map((h) => h.id));
          nextHistory = cur.history.concat(history.filter((h) => !ids.has(h.id))).sort((a, b) => b.at - a.at).slice(0, LIMITS.maxHistory);
        }
        apply(() => ({ lists: nextLists, history: nextHistory }));
        return { lists: lists.length, history: history.length };
      },
      undo() { dispatch({ type: 'undo' }); },
      redo() { dispatch({ type: 'redo' }); },
      updateSettings(patch) { dispatch({ type: 'settings', patch }); },
      resetSettings() { dispatch({ type: 'resetSettings' }); },
      markBackup() { dispatch({ type: 'settings', patch: { lastBackupAt: Date.now() } }); },
      resetAllData() { clearAppStorage(); dispatch({ type: 'resetAll' }); }
    };
  }, []);

  const value = useMemo(() => ({
    lists: state.data.lists,
    history: state.data.history,
    settings: state.settings,
    status: state.status,
    saveError: state.saveError,
    readOnly: blocked,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    persistent: isPersistent()
  }), [state, blocked]);

  return (
    <ActionsCtx.Provider value={actions}>
      <StateCtx.Provider value={value}>{children}</StateCtx.Provider>
    </ActionsCtx.Provider>
  );
}

export function useAppState() {
  const v = useContext(StateCtx);
  if (!v) throw new Error('useAppState must be used inside AppProvider');
  return v;
}

export function useAppActions() {
  const v = useContext(ActionsCtx);
  if (!v) throw new Error('useAppActions must be used inside AppProvider');
  return v;
}

export function useList(id) {
  const { lists } = useAppState();
  return useMemo(() => lists.find((l) => l.id === id) || null, [lists, id]);
}
