import { useEffect, useState } from 'react';

// Hash router: "#/picker" maps to "/picker". Works with the manifest shortcuts and any static host.
function parse() {
  let h = window.location.hash.replace(/^#/, '');
  const q = h.indexOf('?');
  if (q > -1) h = h.slice(0, q);
  if (h.charAt(0) !== '/') h = '/' + h;
  if (h.length > 1 && h.charAt(h.length - 1) === '/') h = h.slice(0, -1);
  return h;
}

export function useRoute() {
  const [path, setPath] = useState(parse);
  useEffect(() => {
    const fn = () => { setPath(parse()); try { window.scrollTo(0, 0); } catch (e) { /* ignore */ } };
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return path;
}

export function navigate(path, replace = false) {
  if (replace) window.location.replace(window.location.pathname + '#' + path);
  else window.location.hash = path;
}

export function getQuery() {
  const h = window.location.hash;
  const q = h.indexOf('?');
  return new URLSearchParams(q > -1 ? h.slice(q + 1) : '');
}
