import { useEffect, useRef, useState } from 'react';
import { getMotionScale } from '../utils/appearance';

export function useDebouncedValue(value, delay = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

// True for a short moment after a page mounts so its skeleton can show, then false.
export function useSkeleton(ms = 320) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms * getMotionScale());
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

// Keeps a component mounted while its exit transition runs.
export function usePresence(open, exitMs = 240) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (open) {
      setMounted(true);
      let id2 = 0;
      const id1 = requestAnimationFrame(() => { id2 = requestAnimationFrame(() => setVisible(true)); });
      return () => { cancelAnimationFrame(id1); cancelAnimationFrame(id2); };
    }
    setVisible(false);
    const t = setTimeout(() => setMounted(false), exitMs * getMotionScale());
    return () => clearTimeout(t);
  }, [open, exitMs]);
  return { mounted, visible };
}

// Rolling number: tweens toward the target with an ease-out curve.
export function useCountUp(target, duration = 700) {
  const [val, setVal] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const scale = getMotionScale();
    const start = from.current;
    if (scale === 0 || start === target) { from.current = target; setVal(target); return undefined; }
    const t0 = performance.now();
    const dur = duration * scale;
    let raf = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const v = start + (target - start) * (1 - Math.pow(1 - p, 3));
      from.current = v;
      setVal(p >= 1 ? target : v);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}
