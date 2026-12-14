import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, FileJson, Upload } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Tabs } from '../ui/Tabs';
import { useAppActions } from '../../context/AppContext';
import { useDialogs } from '../../context/DialogContext';
import { useToast } from '../../context/ToastContext';
import { LIMITS, cleanText, parseJsonText, validateImport } from '../../utils/schema';
import { readFileText } from '../../utils/files';
import { plural } from '../../utils/format';
import { cx } from '../../utils/cx';

export function ImportModal({ open, onClose }) {
  const A = useAppActions();
  const toast = useToast();
  const { confirm } = useDialogs();
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState('merge');
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    if (!open) { setResult(null); setError(''); setText(''); setMode('merge'); setDrag(false); }
  }, [open]);

  const read = (raw, label) => {
    const parsed = parseJsonText(raw);
    if (!parsed.ok) { setError(parsed.error); setResult(null); return; }
    const v = validateImport(parsed.value);
    if (!v.ok) { setError(v.errors.join(' ')); setResult(null); return; }
    if (v.kind === 'options' && label && v.lists[0]) v.lists[0].name = cleanText(label.replace(/\.json$/i, ''), LIMITS.listName) || v.lists[0].name;
    setError(''); setResult(v); setMode('merge');
  };

  const pickFile = async (file) => {
    setBusy(true);
    try { read(await readFileText(file), file.name); } catch (e) { setError(e.message || 'The file could not be read.'); setResult(null); }
    setBusy(false);
  };

  const apply = async () => {
    if (!result) return;
    if (mode === 'replace') {
      const ok = await confirm({ title: 'Replace your lists?', description: 'Your current lists will be replaced by the imported ones. You can undo this right after.', danger: true, confirmLabel: 'Replace' });
      if (!ok) return;
    }
    const r = A.importData({ lists: result.lists, history: result.history }, mode);
    toast.success('Import complete', plural(r.lists, 'list') + (r.history ? ' and ' + plural(r.history, 'history entry', 'history entries') : '') + ' imported.', { action: { label: 'Undo', onClick: A.undo } });
    onClose();
  };

  return (
    <Modal
      open={open} onClose={onClose} title="Import JSON" description="Upload a file or paste JSON. Nothing leaves this device."
      footer={(<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Upload} disabled={!result} onClick={apply}>Import</Button></>)}
    >
      <div className="stack">
        <div
          className={cx('dropzone', drag && 'is-over')}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) pickFile(f); }}
        >
          <FileJson size={28} aria-hidden="true" />
          <p>Drop a JSON file here</p>
          <Button variant="secondary" size="sm" loading={busy} onClick={() => input.current && input.current.click()}>Choose file</Button>
          <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1}
            onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) pickFile(f); }} />
        </div>
        <Field multiline rows={3} label="Or paste JSON" placeholder='["Pizza", "Sushi"]' value={text} onChange={(e) => setText(e.target.value)} />
        <Button variant="soft" size="sm" disabled={!text.trim()} onClick={() => read(text, '')}>Read pasted JSON</Button>
        {error ? <p className="hint" role="alert"><AlertTriangle size={16} aria-hidden="true" />{error}</p> : null}
        {result ? (
          <div className="stack">
            <p><b>{plural(result.lists.length, 'list')}</b> with {plural(result.optionCount, 'option')}{result.history.length ? ' and ' + plural(result.history.length, 'history entry', 'history entries') : ''} found.</p>
            {result.warnings.map((w, i) => <p key={i} className="hint"><AlertTriangle size={16} aria-hidden="true" />{w}</p>)}
            {result.lists.length ? (
              <Tabs ariaLabel="Import mode" value={mode} onChange={setMode} tabs={[{ value: 'merge', label: 'Add to my lists' }, { value: 'replace', label: 'Replace all' }]} />
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
