// Fair random helpers. All selection uses crypto.getRandomValues with rejection
// sampling, so there is no modulo bias and no sort-based shuffling.
const RANGE = 4294967296; // 2^32

function fill(buf) {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
    return true;
  }
  return false;
}

export function hasSecureRandom() {
  return typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function';
}

// Uniform integer in [0, max). Values in the biased tail of the 32-bit range are rejected.
export function secureInt(max) {
  const n = Math.floor(max);
  if (!Number.isFinite(n) || n <= 0) throw new RangeError('secureInt needs a positive integer');
  if (n === 1) return 0;
  if (n > RANGE) throw new RangeError('secureInt range is too large');
  const limit = RANGE - (RANGE % n);
  const buf = new Uint32Array(1);
  for (let i = 0; i < 1000; i++) {
    if (!fill(buf)) return Math.floor(Math.random() * n); // only when crypto is missing
    if (buf[0] < limit) return buf[0] % n;
  }
  return buf[0] % n;
}

// Uniform float in [0, 1) with 53 bits. Used for animation jitter only, never for the winner.
export function secureFloat() {
  const buf = new Uint32Array(2);
  if (!fill(buf)) return Math.random();
  return ((buf[0] >>> 5) * 67108864 + (buf[1] >>> 6)) / 9007199254740992;
}

export function pickIndex(length) {
  return secureInt(length);
}

// Weighted index. Weights are rounded to integers (minimum 1) so the draw stays exact.
export function weightedIndex(weights) {
  const w = weights.map((x) => Math.max(1, Math.round(Number(x) || 1)));
  const total = w.reduce((a, b) => a + b, 0);
  let r = secureInt(total);
  for (let i = 0; i < w.length; i++) {
    if (r < w[i]) return i;
    r -= w[i];
  }
  return w.length - 1;
}

// Picks `count` distinct items. Draws one at a time and removes it from the pool.
export function pickMany(items, count, weighted = false, getWeight = (x) => x.weight) {
  const pool = items.slice();
  const out = [];
  const take = Math.min(count, pool.length);
  for (let i = 0; i < take; i++) {
    const idx = weighted ? weightedIndex(pool.map(getWeight)) : secureInt(pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

// Fisher-Yates with secure integers.
export function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = secureInt(i + 1);
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
