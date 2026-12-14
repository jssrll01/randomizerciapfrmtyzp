// Short unique ids with a readable prefix. Uses crypto when available.
export function uid(prefix = 'id') {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return prefix + '_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    }
  } catch (e) { /* fall through */ }
  const bytes = new Uint8Array(8);
  try {
    crypto.getRandomValues(bytes);
  } catch (e) {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return prefix + '_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('') + Date.now().toString(36);
}
