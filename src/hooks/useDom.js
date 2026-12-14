import { useEffect, useRef, useState } from 'react';

export function useMediaQuery(query) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [match, setMatch] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const handler = () => setMatch(mq.matches);
    handler();
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', handler);
      else mq.removeListener(handler);
    };
  }, [query]);
  return match;
}

export function useOnline() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return online;
}

let locks = 0;
export function useBodyLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    locks += 1;
    document.body.classList.add('scroll-locked');
    return () => {
      locks = Math.max(0, locks - 1);
      if (!locks) document.body.classList.remove('scroll-locked');
    };
  }, [active]);
}

export function useOutsideClick(ref, handler, active = true) {
  const h = useRef(handler);
  h.current = handler;
  useEffect(() => {
    if (!active) return undefined;
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) h.current(e); };
    document.addEventListener('pointerdown', fn, true);
    return () => document.removeEventListener('pointerdown', fn, true);
  }, [ref, active]);
}

const trapStack = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Traps Tab inside `ref`, handles Escape for the top-most trap, and restores focus on close.
export function useFocusTrap(ref, active, onEscape) {
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    if (!active) return undefined;
    const node = ref.current;
    if (!node) return undefined;
    const token = {};
    trapStack.push(token);
    const previous = document.activeElement;
    const focusables = () => Array.from(node.querySelectorAll(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
    const preferred = node.querySelector('[data-autofocus]');
    const first = preferred || focusables()[0] || node;
    try { first.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    const onKey = (e) => {
      if (trapStack[trapStack.length - 1] !== token) return;
      if (e.key === 'Escape') {
        if (document.querySelector('.dd-pop')) return; // an open dropdown handles Escape first
        if (esc.current) { e.stopPropagation(); esc.current(e); }
        return;
      }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) { e.preventDefault(); node.focus(); return; }
      const a = list[0];
      const z = list[list.length - 1];
      const cur = document.activeElement;
      if (e.shiftKey && (cur === a || cur === node)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && cur === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      const i = trapStack.indexOf(token);
      if (i > -1) trapStack.splice(i, 1);
      try { if (previous && previous.focus) previous.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    };
  }, [ref, active]);
}

export function useKeyboardShortcut(key, handler, enabled = true) {
  const h = useRef(handler);
  h.current = handler;
  useEffect(() => {
    if (!enabled) return undefined;
    const fn = (e) => {
      const t = e.target;
      const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || (t && t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === key) h.current(e);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [key, enabled]);
}
