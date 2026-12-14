import { useMemo } from 'react';
import { Download, Pencil, Shuffle } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CountNumber } from '../components/ui/CountNumber';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton, SkeletonCard } from '../components/ui/Skeleton';
import { TemplateGrid } from '../components/data/TemplateGrid';
import { useAppActions, useAppState } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { navigate } from '../hooks/useRoute';
import { useSkeleton } from '../hooks/useTiming';
import { downloadJson } from '../utils/files';
import { formatRelative, plural } from '../utils/format';
import { buildBackupExport } from '../utils/schema';
import { getPickStatus } from '../utils/selectors';
import { modeLabel } from '../utils/modes';
import { t } from '../utils/strings';

function HomeSkeleton() {
  return (
    <>
      <div className="skeleton-stack"><Skeleton h="2rem" w="55%" /><Skeleton h="0.9rem" w="40%" /></div>
      <div className="card skeleton-card"><Skeleton h="0.75rem" w="30%" /><Skeleton h="1.75rem" w="60%" /><Skeleton h="3.25rem" /></div>
      <div className="card grid-3"><Skeleton h="3rem" /><Skeleton h="3rem" /><Skeleton h="3rem" /></div>
      <SkeletonCard />
    </>
  );
}

export default function HomePage() {
  const { lists, history, settings } = useAppState();
  const A = useAppActions();
  const toast = useToast();
  const loading = useSkeleton(320);
  const active = useMemo(() => lists.filter((l) => !l.archived), [lists]);
  const def = active.find((l) => l.id === settings.defaultListId) || active[0] || null;
  const status = getPickStatus(def, settings.winnerCount);
  const optionTotal = useMemo(() => lists.reduce((s, l) => s + l.options.length, 0), [lists]);
  const due = lists.length > 0 && settings.backupReminderDays > 0 && (!settings.lastBackupAt || Date.now() - settings.lastBackupAt > settings.backupReminderDays * 86400000);

  if (loading) return <HomeSkeleton />;

  const backup = () => {
    downloadJson('randomizer-backup-' + new Date().toISOString().slice(0, 10), buildBackupExport(lists, history));
    A.markBackup();
    toast.success('Backup saved', 'Keep the file somewhere safe.');
  };
  const fromTemplate = (tpl) => {
    const id = A.createList({ name: tpl.name, tags: tpl.tags, options: tpl.options });
    if (id) navigate('/lists/' + id); else toast.error('Could not create list', 'You reached the limit of 200 lists.');
  };

  return (
    <>
      <PageHeader title={t('home.title')} subtitle={t('home.subtitle')} />
      {def ? (
        <Card className="hero stack">
          <span className="section-title">Ready to pick</span>
          <h2 className="hero-name">{def.name}</h2>
          <p className="muted">{plural(def.options.length, 'option')}, {status.eligible.length} eligible. Style: {modeLabel(settings.defaultMode)}.</p>
          <div className="row">
            <Button size="lg" icon={Shuffle} disabled={!status.ok} onClick={() => navigate('/picker?list=' + def.id)}>Start picking</Button>
            <Button size="lg" variant="secondary" icon={Pencil} onClick={() => navigate('/lists/' + def.id)}>Edit list</Button>
          </div>
          {!status.ok ? <p className="hint">{status.reason}</p> : null}
        </Card>
      ) : (
        <Card><EmptyState icon={Shuffle} title="Create your first list" description="Add at least two options, then let Randomizer pick one fairly. Start from a template below." /></Card>
      )}
      <Card className="grid-3">
        <div className="stat"><b><CountNumber value={lists.length} /></b><span>Lists</span></div>
        <div className="stat"><b><CountNumber value={optionTotal} /></b><span>Options</span></div>
        <div className="stat"><b><CountNumber value={history.length} /></b><span>Picks</span></div>
      </Card>
      {due ? (
        <Card className="row-between">
          <div className="grow"><b>Back up your lists</b><p className="muted">Your data lives only in this browser.</p></div>
          <Button variant="soft" size="sm" icon={Download} onClick={backup}>Back up</Button>
        </Card>
      ) : null}
      <section>
        <p className="section-title">Start from a template</p>
        <TemplateGrid onPick={fromTemplate} />
      </section>
      {history.length ? (
        <section>
          <p className="section-title">Recent picks</p>
          <div className="stack">
            {history.slice(0, 3).map((h) => (
              <Card key={h.id} flat>
                <div className="log-top"><span>{h.listName}</span><span>{formatRelative(h.at)}</span></div>
                <div className="log-win">{h.winners.map((w) => w.text).join(', ')}</div>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
