// Pure helpers for reading list and history data.
export const MIN_OPTIONS = 2;

export const normalizeKey = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

// Options that can win right now: enabled and not excluded by no-repeat mode.
export function getEligible(list) {
  if (!list) return [];
  const ex = new Set(list.excludedIds || []);
  return list.options.filter((o) => o.enabled && !ex.has(o.id));
}

// Decides whether the Start button is available and, if not, tells the user why.
export function getPickStatus(list, count = 1) {
  if (!list) return { ok: false, reason: 'Choose a list to start.', eligible: [] };
  const eligible = getEligible(list);
  const total = list.options.length;
  const enabled = list.options.filter((o) => o.enabled).length;
  if (total < MIN_OPTIONS) return { ok: false, reason: 'Add at least ' + MIN_OPTIONS + ' options to start. This list has ' + total + '.', eligible };
  if (enabled < MIN_OPTIONS) return { ok: false, reason: 'Turn on at least ' + MIN_OPTIONS + ' options. Only ' + enabled + ' enabled.', eligible };
  if (eligible.length < MIN_OPTIONS) return { ok: false, reason: 'Only ' + eligible.length + ' option left because earlier winners are excluded. Reset the pick state to start over.', eligible };
  if (eligible.length < count) return { ok: false, reason: 'You asked for ' + count + ' winners but only ' + eligible.length + ' options are eligible.', eligible };
  return { ok: true, reason: '', eligible };
}

export function sortOptions(options, kind) {
  const a = options.slice();
  const cmp = (x, y) => x.text.localeCompare(y.text, undefined, { sensitivity: 'base', numeric: true });
  if (kind === 'az') return a.sort(cmp);
  if (kind === 'za') return a.sort((x, y) => cmp(y, x));
  if (kind === 'newest') return a.sort((x, y) => y.createdAt - x.createdAt);
  if (kind === 'oldest') return a.sort((x, y) => x.createdAt - y.createdAt);
  return a;
}

export function filterOptions(options, query) {
  const q = normalizeKey(query);
  if (!q) return options;
  return options.filter((o) => normalizeKey(o.text).includes(q) || normalizeKey(o.note).includes(q));
}

// Ids of options whose text appears more than once in the list.
export function findDuplicateIds(options) {
  const groups = new Map();
  options.forEach((o) => {
    const k = normalizeKey(o.text);
    groups.set(k, (groups.get(k) || []).concat(o.id));
  });
  const dupes = new Set();
  groups.forEach((ids) => { if (ids.length > 1) ids.forEach((id) => dupes.add(id)); });
  return dupes;
}

export function computeHistoryStats(history, listId) {
  const rows = listId ? history.filter((h) => h.listId === listId) : history;
  const counts = new Map();
  rows.forEach((h) => h.winners.forEach((w) => {
    const k = normalizeKey(w.text);
    const c = counts.get(k) || { text: w.text, count: 0 };
    c.count += 1;
    counts.set(k, c);
  }));
  const perOption = Array.from(counts.values()).sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
  return {
    picks: rows.length,
    winners: perOption.reduce((s, r) => s + r.count, 0),
    perOption,
    most: perOption[0] || null,
    least: perOption.length ? perOption[perOption.length - 1] : null
  };
}
