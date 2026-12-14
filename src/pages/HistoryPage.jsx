import { useMemo, useState } from 'react';
import { Download, History as HistoryIcon, RotateCcw, Search, Shuffle, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CountNumber } from '../components/ui/CountNumber';
import { CustomDropdown } from '../components/ui/CustomDropdown';
import { EmptyState } from '../components/ui/EmptyState';
import { Field } from '../components/ui/Field';
import { SkeletonPage } from '../components/ui/Skeleton';
import { Tabs } from '../components/ui/Tabs';
import { useAppActions, useAppState } from '../context/AppContext';
import { useDialogs } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { navigate } from '../hooks/useRoute';
import { useDebouncedValue, useSkeleton } from '../hooks/useTiming';
import { downloadJson } from '../utils/files';
import { formatDateTime, formatRelative, plural } from '../utils/format';
import { modeLabel } from '../utils/modes';
import { buildHistoryExport } from '../utils/schema';
import { computeHistoryStats, normalizeKey } from '../utils/selectors';
import { t } from '../utils/strings';

function HistorySkeleton() { return <SkeletonPage cards={3} />; }
const trunc = (s, m) => (s.length > m ? s.slice(0, m - 1) + '\u2026' : s);

function BarChart({ rows }) {
  const top = rows.slice(0, 8);
  const max = Math.max(1, ...top.map((r) => r.count));
  return (
    <svg viewBox={'0 0 320 ' + top.length * 28} className="chart" role="img" aria-label="Pick counts per option">
      {top.map((r, i) => {
        const w = Math.max(8, (r.count / max) * 160);
        return (
          <g key={r.text + i} transform={'translate(0 ' + i * 28 + ')'}>
            <text x="0" y="17" className="chart-label">{trunc(r.text, 14)}</text>
            <rect x="104" y="6" width={w} height="14" rx="7" className="chart-bar" style={{ '--i': i }} />
            <text x={104 + w + 8} y="17" className="chart-val">{r.count}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function HistoryPage() {
  const { history } = useAppState();
  const A = useAppActions();
  const toast = useToast();
  const { confirm } = useDialogs();
  const loading = useSkeleton(320);
  const [tab, setTab] = useState('log');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const dq = useDebouncedValue(query, 200);
  const [limit, setLimit] = useState(30);

  const listOpts = useMemo(() => {
    const m = new Map();
    history.forEach((h) => { if (!m.has(h.listId)) m.set(h.listId, h.listName); });
    return [{ value: 'all', label: 'All lists' }].concat(Array.from(m, ([value, label]) => ({ value, label })));
  }, [history]);
  const f = listOpts.some((o) => o.value === filter) ? filter : 'all';
  const rows = useMemo(() => {
    const qk = normalizeKey(dq);
    return history.filter((h) => (f === 'all' || h.listId === f) && (!qk || normalizeKey(h.listName + ' ' + h.winners.map((w) => w.text).join(' ')).indexOf(qk) > -1));
  }, [history, f, dq]);
  const stats = useMemo(() => computeHistoryStats(history, f === 'all' ? null : f), [history, f]);

  if (loading) return <HistorySkeleton />;

  const clear = async () => {
    const ok = await confirm({ title: f === 'all' ? 'Clear all history?' : 'Clear history for this list?', description: 'This cannot be undone.', danger: true, confirmLabel: 'Clear' });
    if (!ok) return;
    A.clearHistory(f === 'all' ? undefined : f);
    toast.success('History cleared');
  };
  const reuse = (h) => {
    const id = A.restoreFromHistory(h.id);
    if (id) { toast.success('List restored', h.listName); navigate('/lists/' + id); } else toast.error('Cannot restore', 'This entry has no saved options.');
  };

  if (!history.length) {
    return (
      <>
        <PageHeader title={t('history.title')} subtitle={t('history.subtitle')} />
        <Card><EmptyState icon={HistoryIcon} title="No picks yet" description="Your picks will appear here with simple stats." action={<Button icon={Shuffle} onClick={() => navigate('/picker')}>Make a pick</Button>} /></Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('history.title')} subtitle={t('history.subtitle')} actions={<><Button variant="secondary" iconOnly icon={Download} aria-label="Export history" onClick={() => { downloadJson('randomizer-history', buildHistoryExport(rows)); toast.success('History exported'); }} /><Button variant="secondary" iconOnly icon={Trash2} aria-label="Clear history" onClick={clear} /></>} />
      <CustomDropdown ariaLabel="Filter by list" options={listOpts} value={f} onChange={(v) => { setFilter(v); setLimit(30); }} />
      <Tabs ariaLabel="History view" value={tab} onChange={setTab} tabs={[{ value: 'log', label: 'Log', count: rows.length }, { value: 'stats', label: 'Stats' }]} />
      {tab === 'log' ? (
        <>
          <Field icon={Search} placeholder="Search picks" aria-label="Search picks" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="stack">
            {rows.slice(0, limit).map((h, i) => (
              <Card key={h.id} className="anim-rise stack" style={{ '--i': Math.min(i, 8) }}>
                <div className="log-top"><span>{h.listName}</span><span title={formatDateTime(h.at)}>{formatRelative(h.at)}</span></div>
                <div className="log-win">{h.winners.map((w) => w.text).join(', ')}</div>
                <div className="log-top">
                  <span>{modeLabel(h.mode)}, {plural(h.snapshot.length, 'option')}</span>
                  <span className="row">
                    <Button variant="ghost" size="sm" icon={RotateCcw} disabled={!h.snapshot.length} onClick={() => reuse(h)}>Reuse</Button>
                    <Button variant="ghost" size="sm" iconOnly icon={Trash2} aria-label="Delete entry" onClick={() => A.deleteHistory(h.id)} />
                  </span>
                </div>
              </Card>
            ))}
            {!rows.length ? <EmptyState icon={Search} title="No matches" description="No picks match this filter." /> : null}
            {rows.length > limit ? <Button variant="secondary" onClick={() => setLimit(limit + 30)}>Show more</Button> : null}
          </div>
        </>
      ) : (
        <div className="stack">
          <Card className="grid-3">
            <div className="stat"><b><CountNumber value={stats.picks} /></b><span>Picks</span></div>
            <div className="stat"><b><CountNumber value={stats.winners} /></b><span>Winners</span></div>
            <div className="stat"><b><CountNumber value={stats.perOption.length} /></b><span>Unique</span></div>
          </Card>
          {stats.most ? (
            <Card className="stack">
              <p><b>Most picked:</b> {stats.most.text} ({stats.most.count}x)</p>
              <p><b>Least picked:</b> {stats.least.text} ({stats.least.count}x)</p>
              <BarChart rows={stats.perOption} />
            </Card>
          ) : null}
        </div>
      )}
    </>
  );
}
