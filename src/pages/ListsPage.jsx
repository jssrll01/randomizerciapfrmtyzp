import { useMemo, useState } from 'react';
import { Archive, Copy, Download, MoreHorizontal, Pencil, Pin, Plus, Search, Shuffle, Trash2, Upload, ListChecks } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { ImportModal } from '../components/data/ImportModal';
import { TemplateGrid } from '../components/data/TemplateGrid';
import { ActionRow } from '../components/ui/ActionRow';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { EmptyState } from '../components/ui/EmptyState';
import { Field } from '../components/ui/Field';
import { BottomSheet } from '../components/ui/Modal';
import { SkeletonPage } from '../components/ui/Skeleton';
import { Tabs } from '../components/ui/Tabs';
import { useAppActions, useAppState } from '../context/AppContext';
import { useDialogs } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { navigate } from '../hooks/useRoute';
import { useDebouncedValue, useSkeleton } from '../hooks/useTiming';
import { downloadJson, safeFilename } from '../utils/files';
import { plural } from '../utils/format';
import { LIMITS, buildListExport } from '../utils/schema';
import { normalizeKey } from '../utils/selectors';
import { t } from '../utils/strings';

function ListsSkeleton() { return <SkeletonPage cards={4} />; }

export default function ListsPage() {
  const { lists } = useAppState();
  const A = useAppActions();
  const toast = useToast();
  const { confirm } = useDialogs();
  const loading = useSkeleton(320);
  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const dq = useDebouncedValue(query, 200);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [menuId, setMenuId] = useState(null);

  const counts = useMemo(() => ({
    active: lists.filter((l) => !l.archived).length,
    pinned: lists.filter((l) => !l.archived && l.pinned).length,
    archived: lists.filter((l) => l.archived).length
  }), [lists]);
  const shown = useMemo(() => {
    const qk = normalizeKey(dq);
    return lists
      .filter((l) => (tab === 'archived' ? l.archived : !l.archived) && (tab !== 'pinned' || l.pinned) && (!qk || normalizeKey(l.name).indexOf(qk) > -1 || l.tags.some((x) => normalizeKey(x).indexOf(qk) > -1)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [lists, tab, dq]);
  const menu = lists.find((l) => l.id === menuId) || null;

  if (loading) return <ListsSkeleton />;

  const create = (partial) => {
    const id = A.createList(partial);
    if (!id) { toast.error('Could not create list', 'You reached the limit of ' + LIMITS.maxLists + ' lists.'); return; }
    setNewOpen(false); setName('');
    navigate('/lists/' + id);
  };
  const remove = async (l) => {
    setMenuId(null);
    const ok = await confirm({ title: 'Delete "' + l.name + '"?', description: 'The list and its options will be removed.', danger: true, confirmLabel: 'Delete' });
    if (!ok) return;
    A.deleteList(l.id);
    toast.info('List deleted', l.name, { action: { label: 'Undo', onClick: A.undo } });
  };
  const exportOne = (l) => {
    downloadJson(safeFilename(l.name) + '.json', buildListExport(l));
    setMenuId(null);
    toast.success('List exported', l.name);
  };

  return (
    <>
      <PageHeader title={t('lists.title')} subtitle={t('lists.subtitle')} actions={<Button icon={Plus} onClick={() => setNewOpen(true)}>New</Button>} />
      <Tabs ariaLabel="List filter" value={tab} onChange={setTab} tabs={[{ value: 'active', label: 'Active', count: counts.active }, { value: 'pinned', label: 'Pinned', count: counts.pinned }, { value: 'archived', label: 'Archived', count: counts.archived }]} />
      {lists.length > 4 ? <Field icon={Search} placeholder="Search lists or tags" aria-label="Search lists" value={query} onChange={(e) => setQuery(e.target.value)} /> : null}
      {shown.length ? (
        <div className="stack">
          {shown.map((l, i) => (
            <Card key={l.id} className="list-card anim-rise" style={{ '--i': Math.min(i, 8) }}>
              <button type="button" className="list-main" onClick={() => navigate('/lists/' + l.id)} aria-label={'Open ' + l.name}>
                <span className="list-name">{l.pinned ? <Pin size={14} aria-hidden="true" /> : null}{l.name}</span>
                <span className="faint">{plural(l.options.length, 'option')}</span>
                {l.tags.length ? <span className="tags">{l.tags.map((x) => <Chip key={x} label={x} />)}</span> : null}
              </button>
              <div className="list-actions">
                <Button variant="soft" size="sm" iconOnly icon={Shuffle} aria-label={'Pick from ' + l.name} onClick={() => navigate('/picker?list=' + l.id)} />
                <Button variant="ghost" size="sm" iconOnly icon={MoreHorizontal} aria-label={'More for ' + l.name} onClick={() => setMenuId(l.id)} />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={ListChecks}
            title={lists.length ? 'Nothing here' : 'No lists yet'}
            description={lists.length ? 'No lists match this view.' : 'Create a list, start from a template, or import a JSON file.'}
            action={<div className="row"><Button icon={Plus} onClick={() => setNewOpen(true)}>New list</Button><Button variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>Import</Button></div>}
          />
        </Card>
      )}
      <BottomSheet open={newOpen} onClose={() => setNewOpen(false)} title="New list">
        <div className="stack">
          <Field label="List name" placeholder="Weekend ideas" value={name} maxLength={LIMITS.listName} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') create({ name }); }} />
          <Button icon={Plus} onClick={() => create({ name })}>Create list</Button>
          <p className="section-title">Or start from a template</p>
          <TemplateGrid onPick={(tpl) => create({ name: tpl.name, tags: tpl.tags, options: tpl.options })} />
          <Button variant="secondary" icon={Upload} onClick={() => { setNewOpen(false); setImportOpen(true); }}>Import JSON file</Button>
        </div>
      </BottomSheet>
      <BottomSheet open={!!menu} onClose={() => setMenuId(null)} title={menu ? menu.name : ''}>
        {menu ? (
          <div className="stack">
            <ActionRow icon={Pencil} label="Open and edit" onClick={() => navigate('/lists/' + menu.id)} />
            <ActionRow icon={Pin} label={menu.pinned ? 'Unpin' : 'Pin to top'} onClick={() => { A.updateList(menu.id, { pinned: !menu.pinned }); setMenuId(null); }} />
            <ActionRow icon={Archive} label={menu.archived ? 'Restore from archive' : 'Archive'} onClick={() => { A.updateList(menu.id, { archived: !menu.archived }); setMenuId(null); }} />
            <ActionRow icon={Copy} label="Duplicate" onClick={() => { const id = A.duplicateList(menu.id); setMenuId(null); if (!id) toast.error('Could not duplicate'); else toast.success('List duplicated'); }} />
            <ActionRow icon={Download} label="Export as JSON" onClick={() => exportOne(menu)} />
            <ActionRow icon={Trash2} label="Delete" danger onClick={() => remove(menu)} />
          </div>
        ) : null}
      </BottomSheet>
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </>
  );
}
