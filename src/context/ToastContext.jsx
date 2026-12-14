import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ToastViewport } from '../components/ui/Toast';
import { uid } from '../utils/id';

const Ctx = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((l) => l.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 240);
  }, []);

  const push = useCallback((opts) => {
    const id = uid('toast');
    const t = { id, type: 'info', duration: 3600, ...opts };
    setItems((l) => l.concat(t).slice(-4));
    if (t.duration > 0) timers.current.set(id, setTimeout(() => dismiss(id), t.duration));
    return id;
  }, [dismiss]);

  const api = useMemo(() => ({
    push, dismiss,
    success: (title, message, extra) => push({ type: 'success', title, message, ...extra }),
    error: (title, message, extra) => push({ type: 'error', title, message, duration: 6000, ...extra }),
    warning: (title, message, extra) => push({ type: 'warning', title, message, duration: 5000, ...extra }),
    info: (title, message, extra) => push({ type: 'info', title, message, ...extra })
  }), [push, dismiss]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useToast must be used inside ToastProvider');
  return v;
}
