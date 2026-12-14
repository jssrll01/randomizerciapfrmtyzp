// Custom confirm and prompt dialogs. Never uses window.alert, confirm or prompt.
// const { confirm, prompt } = useDialogs();
// const ok = await confirm({ title, description, confirmLabel, danger });
// const name = await prompt({ title, label, value, maxLength, validate });
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';

const Ctx = createContext(null);

export function DialogProvider({ children }) {
  const [dlg, setDlg] = useState(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const cur = useRef(null);

  const show = useCallback((kind, opts) => new Promise((resolve) => {
    if (cur.current) cur.current.resolve(cur.current.kind === 'confirm' ? false : null);
    cur.current = { kind, resolve };
    setDlg({ kind, opts: opts || {} });
    setText((opts && opts.value) || '');
    setErr('');
    setOpen(true);
  }), []);

  const settle = useCallback((value) => {
    const c = cur.current;
    cur.current = null;
    setOpen(false);
    if (c) c.resolve(value);
  }, []);

  const api = useMemo(() => ({
    confirm: (opts) => show('confirm', opts),
    prompt: (opts) => show('prompt', opts)
  }), [show]);

  const isPrompt = dlg && dlg.kind === 'prompt';
  const o = dlg ? dlg.opts : {};
  const cancel = () => settle(isPrompt ? null : false);

  const submit = () => {
    if (!isPrompt) { settle(true); return; }
    const v = text.trim();
    if (!v) { setErr('Enter a value to continue.'); return; }
    const msg = o.validate ? o.validate(v) : '';
    if (msg) { setErr(msg); return; }
    settle(v);
  };

  return (
    <Ctx.Provider value={api}>
      {children}
      <Modal
        open={open} onClose={cancel} size="sm" title={o.title || (isPrompt ? 'Enter a value' : 'Are you sure?')} description={o.description}
        footer={(
          <>
            <Button variant="secondary" onClick={cancel}>{o.cancelLabel || 'Cancel'}</Button>
            <Button variant={o.danger ? 'danger' : 'primary'} onClick={submit} data-autofocus={isPrompt ? undefined : true}>{o.confirmLabel || (isPrompt ? 'Save' : 'Confirm')}</Button>
          </>
        )}
      >
        {isPrompt ? (
          <Field
            label={o.label} value={text} maxLength={o.maxLength} placeholder={o.placeholder} error={err} data-autofocus
            onChange={(e) => { setText(e.target.value); setErr(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
          />
        ) : null}
      </Modal>
    </Ctx.Provider>
  );
}

export function useDialogs() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDialogs must be used inside DialogProvider');
  return v;
}
