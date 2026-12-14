import { memo, useMemo, useRef, useState } from 'react';
import { Archive, ArrowLeft, Check, ChevronDown, ChevronUp, ClipboardPaste, Copy, Download, Eye, EyeOff, ListPlus, MoreHorizontal, Pencil, Pin, Plus, Redo2, RotateCcw, Search, Shuffle, Trash2, Undo2, X } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { ActionRow } from '../components/ui/ActionRow';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { CustomDropdown } from '../components/ui/CustomDropdown';
import { EmptyState } from '../components/ui/EmptyState';
import { Field } from '../components/ui/Field';
import { BottomSheet } from '../components/ui/Modal';
import { SkeletonPage } from '../components/ui/Skeleton';
import { Slider } from '../components/ui/Slider';
import { Toggle } from '../components/ui/Toggle';
import { useAppActions, useAppState, useList } from '../context/AppContext';
import { useDialogs } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { navigate } from '../hooks/useRoute';
import { useDebouncedValue, useSkeleton } from '../hooks/useTiming';
import { copyText, downloadJson, readClipboardText, safeFilename } from '../utils/files';
import { plural } from '../utils/format';
import { LIMITS, OPTION_COLORS, buildListExport } from '../utils/schema';
import { filterOptions, findDuplicateIds, getPickStatus, normalizeKey } from '../utils/selectors';
import { cx } from '../utils/cx';

const SORTS = [{ value: 'az', label: 'A to Z' }, { value: 'za', label: 'Z to A' }, { value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }];

function EditorSkeleton() { return <SkeletonPage cards={4} />; }

const OptionRow = memo(function OptionRow({ opt, index, listId, weighted, dup, excluded, canMove, isFirst, isLast, onEdit }) {
  const A = useAppActions();
  const meta = [weighted ? 'Weight ' + opt.weight : '', dup ? 'Duplicate' : '', excluded ? 'Already picked' : '', opt.note ? 'Has note' : ''].filter(Boolean).join(' - ');
  return (
    <li className={cx('opt-row', !opt.enabled && 'is-off')} style={{ '--i': Math.min(index, 10) }}>
      <span className="opt-dot" style={{ '--c': opt.color ? 'var(--oc-' + opt.color + ')' : 'var(--border-strong)' }} />
      <button type="button" className="opt-main" aria-label={'Edit ' + opt.text} onClick={() => onEdit(opt.id)}>
        <span className="opt-text">{opt.text}</span>
        {meta ? <span className="opt-meta">{meta}</span> : null}
      </button>
      <div className="opt-actions">
        <Button variant="ghost" size="sm" iconOnly icon={ChevronUp} aria-label="Move up" disabled={!canMove || isFirst} onClick={() => A.moveOption(listId, opt.id, -1)} />
        <Button variant="ghost" size="sm" iconOnly icon={ChevronDown} aria-label="Move down" disabled={!canMove || isLast} onClick={() => A.moveOption(listId, opt.id, 1)} />
        <Button variant="ghost" size="sm" iconOnly icon={opt.enabled ? Eye : EyeOff} aria-label={opt.enabled ? 'Exclude from picks' : 'Include in picks'} onClick={() => A.updateOption(listId, opt.id, { enabled: !opt.enabled })} />
      </div>
    </li>
  );
});

function OptionEditor({ list, opt, onClose }) {
  const A = useAppActions();
  const toast = useToast();
  const [text, setText] = useState(opt.text);
  const [note, setNote] = useState(opt.note);
  const [color, setColor] = useState(opt.color);
  const [weight, setWeight] = useState(opt.weight);
  const [enabled, setEnabled] = useState(opt.enabled);
  const [err, setErr] = useState('');
  const save = () => {
    if (!text.trim()) { setErr('Option text is required.'); return; }
    A.updateOption(list.id, opt.id, { text, note, color, weight, enabled });
    onClose();
  };
  const del = () => {
    A.removeOption(list.id, opt.id);
    onClose();
    toast.info('Option deleted', opt.text, { action: { label: 'Undo', onClick: A.undo } });
  };
  return (
    <div className="stack">
      <Field label="Option" value={text} maxLength={LIMITS.optionText} error={err} data-autofocus onChange={(e) => { setText(e.target.value); setErr(''); }} />
      <Field label="Note (optional)" multiline rows={3} value={note} maxLength={LIMITS.optionNote} onChange={(e) => setNote(e.target.value)} />
      <div className="field">
        <span className="field-label">Color</span>
        <div className="color-picker">
          <button type="button" className="color-btn none" aria-pressed={!color} aria-label="No color" onClick={() => setColor(null)}><X size={16} aria-hidden="true" /></button>
          {OPTION_COLORS.map((c) => <button key={c} type="button" className="color-btn" style={{ '--c': 'var(--oc-' + c + ')' }} aria-pressed={color === c} aria-label={c} onClick={() => setColor(c)} />)}
        </div>
      </div>
      {list.weighted ? <Slider label="Weight" min={1} max={100} value={weight} format={(v) => v + 'x'} onChange={setWeight} /> : null}
      <Toggle label="Include in picks" checked={enabled} onChange={setEnabled} />
      <div className="row"><Button icon={Check} onClick={save}>Save</Button><Button variant="ghost" icon={Trash2} onClick={del}>Delete</Button></div>
    </div>
  );
}

export default function ListEditorPage({ id }) {
  const list = useList(id);
  const { canUndo, canRedo } = useAppState();
  const A = useAppActions();
  const toast = useToast();
  const { confirm, prompt } = useDialogs();
  const loading = useSkeleton(300);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const dq = useDebouncedValue(query, 200);
  const [limit, setLimit] = useState(100);
  const [bulk, setBulk] = useState(null);
  const [skipDup, setSkipDup] = useState(true);
  const [edit, setEdit] = useState(null);
  const [menu, setMenu] = useState(false);
  const input = useRef(null);
  const lastEdit = useRef(null);

  const shown = useMemo(() => (list ? filterOptions(list.options, dq) : []), [list, dq]);
  const dupes = useMemo(() => (list ? findDuplicateIds(list.options) : new Set()), [list]);
  const excluded = useMemo(() => new Set(list ? list.excludedIds : []), [list]);

  if (loading) return <EditorSkeleton />;
  if (!list) {
    return <Card><EmptyState icon={ListPlus} title="List not found" description="This list may have been deleted." action={<Button onClick={() => navigate('/lists')}>Back to lists</Button>} /></Card>;
  }

  const status = getPickStatus(list, 1);
  const opt = edit ? list.options.find((o) => o.id === edit) : null;
  if (opt) lastEdit.current = opt;
  const editing = opt || lastEdit.current;
  const lines = bulk === null ? [] : bulk.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const longLines = lines.filter((l) => l.length > LIMITS.optionText).length;

  const add = () => {
    const v = text.trim();
    if (!v) { setErr('Type an option first.'); return; }
    if (!A.addOption(list.id, { text: v })) { setErr('This list is full (' + LIMITS.maxOptions + ' options).'); return; }
    setText(''); setErr('');
    if (input.current) input.current.focus();
  };
  const addBulk = () => {
    const r = A.addOptions(list.id, lines, skipDup);
    toast.success('Options added', r.added + ' added' + (r.skipped ? ', ' + r.skipped + ' skipped.' : '.'));
    setBulk(null);
  };
  const paste = async () => {
    const v = await readClipboardText();
    if (v === null) toast.warning('Clipboard unavailable', 'Paste into the box instead.');
    setBulk(v || '');
  };
  const rename = async () => {
    const v = await prompt({ title: 'Rename list', label: 'List name', value: list.name, maxLength: LIMITS.listName });
    if (v) A.updateList(list.id, { name: v });
  };
  const addTag = async () => {
    if (list.tags.length >= LIMITS.maxTags) { toast.warning('Tag limit', 'A list can have ' + LIMITS.maxTags + ' tags.'); return; }
    const v = await prompt({ title: 'Add tag', label: 'Tag', maxLength: LIMITS.tag });
    if (v) A.updateList(list.id, { tags: list.tags.concat(v) });
  };
  const removeDupes = async () => {
    const ok = await confirm({ title: 'Remove duplicates?', description: 'The first copy of each option stays.', confirmLabel: 'Remove' });
    if (!ok) return;
    const seen = new Set();
    const gone = list.options.filter((o) => { const k = normalizeKey(o.text); if (seen.has(k)) return true; seen.add(k); return false; }).map((o) => o.id);
    A.removeOptions(list.id, gone);
    toast.success('Duplicates removed', gone.length + ' removed.');
  };
  const clearAll = async () => {
    setMenu(false);
    const ok = await confirm({ title: 'Remove all options?', description: 'This empties the list. You can undo it right after.', danger: true, confirmLabel: 'Remove all' });
    if (!ok) return;
    A.clearOptions(list.id);
    toast.info('Options removed', list.name, { action: { label: 'Undo', onClick: A.undo } });
  };
  const delList = async () => {
    setMenu(false);
    const ok = await confirm({ title: 'Delete "' + list.name + '"?', danger: true, confirmLabel: 'Delete' });
    if (!ok) return;
    A.deleteList(list.id);
    navigate('/lists');
    toast.info('List deleted', list.name, { action: { label: 'Undo', onClick: A.undo } });
  };

  return (
    <>
      <div className="toolbar">
        <Button variant="ghost" size="sm" iconOnly icon={ArrowLeft} aria-label="Back to lists" onClick={() => navigate('/lists')} />
        <span className="grow" />
        <Button variant="ghost" size="sm" iconOnly icon={Undo2} aria-label="Undo" disabled={!canUndo} onClick={A.undo} />
        <Button variant="ghost" size="sm" iconOnly icon={Redo2} aria-label="Redo" disabled={!canRedo} onClick={A.redo} />
      </div>
      <PageHeader title={list.name} subtitle={plural(list.options.length, 'option') + ', ' + status.eligible.length + ' eligible'} actions={<><Button variant="secondary" iconOnly icon={Pencil} aria-label="Rename list" onClick={rename} /><Button variant="secondary" iconOnly icon={MoreHorizontal} aria-label="List settings" onClick={() => setMenu(true)} /></>} />
      <Card className="stack">
        <div className="row">
          <Button icon={Shuffle} disabled={!status.ok} onClick={() => navigate('/picker?list=' + list.id)}>Start picking</Button>
        </div>
        {!status.ok ? <p className="hint">{status.reason}</p> : null}
      </Card>
      <section className="stack">
        <Field ref={input} label="Add an option" placeholder="Type and press Enter" value={text} maxLength={LIMITS.optionText} error={err} onChange={(e) => { setText(e.target.value); setErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
        <div className="row">
          <Button icon={Plus} onClick={add}>Add</Button>
          <Button variant="secondary" icon={ListPlus} onClick={() => setBulk('')}>Bulk add</Button>
          <Button variant="secondary" icon={ClipboardPaste} onClick={paste}>Paste</Button>
        </div>
      </section>
      {list.options.length ? (
        <section className="stack">
          <Field icon={Search} placeholder="Search options" aria-label="Search options" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="toolbar">
            <div className="grow"><CustomDropdown ariaLabel="Sort options" options={SORTS} value={null} placeholder="Sort options" onChange={(v) => A.sortList(list.id, v)} /></div>
            <Button variant="secondary" size="sm" onClick={() => A.setAllEnabled(list.id, true)}>Enable all</Button>
            <Button variant="secondary" size="sm" onClick={() => A.setAllEnabled(list.id, false)}>Disable all</Button>
          </div>
          {dupes.size ? <p className="hint">{dupes.size} options share a name with another. <button type="button" className="link-btn" onClick={removeDupes}>Remove duplicates</button></p> : null}
          {shown.length ? (
            <ul className="opt-list">
              {shown.slice(0, limit).map((o, i) => (
                <OptionRow key={o.id} opt={o} index={i} listId={list.id} weighted={list.weighted} dup={dupes.has(o.id)} excluded={excluded.has(o.id)} canMove={!dq} isFirst={i === 0} isLast={i === list.options.length - 1} onEdit={setEdit} />
              ))}
            </ul>
          ) : <EmptyState icon={Search} title="No matches" description="No options match your search." />}
          {shown.length > limit ? <Button variant="secondary" onClick={() => setLimit(limit + 100)}>Show more ({shown.length - limit} left)</Button> : null}
        </section>
      ) : <Card><EmptyState icon={ListPlus} title="No options yet" description="Add at least 2 options to start picking." /></Card>}

      <BottomSheet open={bulk !== null} onClose={() => setBulk(null)} title="Bulk add" description="One option per line.">
        <div className="stack">
          <Field multiline rows={8} placeholder={'Pizza\nSushi\nTacos'} value={bulk || ''} data-autofocus onChange={(e) => setBulk(e.target.value)} />
          <Toggle label="Skip duplicates" checked={skipDup} onChange={setSkipDup} />
          <p className="hint">{plural(lines.length, 'line')} ready.{longLines ? ' ' + longLines + ' will be shortened to ' + LIMITS.optionText + ' characters.' : ''}</p>
          <Button icon={Plus} disabled={!lines.length} onClick={addBulk}>Add {plural(lines.length, 'option')}</Button>
        </div>
      </BottomSheet>
      <BottomSheet open={!!opt} onClose={() => setEdit(null)} title="Edit option">
        {editing ? <OptionEditor key={editing.id} list={list} opt={editing} onClose={() => setEdit(null)} /> : null}
      </BottomSheet>
      <BottomSheet open={menu} onClose={() => setMenu(false)} title="List settings">
        <div className="stack">
          <Toggle label="Weighted mode" description="Off by default, so every option has an equal chance. Turn on to give options different weights." checked={list.weighted} onChange={(v) => A.updateList(list.id, { weighted: v })} />
          <div className="field">
            <span className="field-label">Tags</span>
            <div className="tags">
              {list.tags.map((x) => <Chip key={x} label={x} onRemove={() => A.updateList(list.id, { tags: list.tags.filter((y) => y !== x) })} />)}
              <Chip label="Add tag" onClick={addTag} />
            </div>
          </div>
          <ActionRow icon={Pin} label={list.pinned ? 'Unpin' : 'Pin to top'} onClick={() => A.updateList(list.id, { pinned: !list.pinned })} />
          <ActionRow icon={Archive} label={list.archived ? 'Restore from archive' : 'Archive'} onClick={() => A.updateList(list.id, { archived: !list.archived })} />
          <ActionRow icon={Copy} label="Duplicate list" onClick={() => { const nid = A.duplicateList(list.id); setMenu(false); if (nid) navigate('/lists/' + nid); }} />
          <ActionRow icon={Download} label="Export as JSON" onClick={() => { downloadJson(safeFilename(list.name) + '.json', buildListExport(list)); toast.success('List exported'); }} />
          <ActionRow icon={RotateCcw} label="Reset pick state" disabled={!list.excludedIds.length} onClick={() => { A.resetPickState(list.id); toast.success('Pick state reset'); }} />
          <ActionRow icon={Trash2} label="Remove all options" danger disabled={!list.options.length} onClick={clearAll} />
          <ActionRow icon={Trash2} label="Delete list" danger onClick={delList} />
        </div>
      </BottomSheet>
    </>
  );
}
