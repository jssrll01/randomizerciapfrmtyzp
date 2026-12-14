import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Info, ListChecks, Share2, Shuffle, SlidersHorizontal, Zap } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CustomDropdown } from '../components/ui/CustomDropdown';
import { EmptyState } from '../components/ui/EmptyState';
import { BottomSheet } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { Confetti } from '../components/pick/Confetti';
import { PickOptions } from '../components/pick/PickOptions';
import { STAGES } from '../components/pick/Stages';
import { useAppActions, useAppState } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { getQuery, navigate } from '../hooks/useRoute';
import { useKeyboardShortcut } from '../hooks/useDom';
import { useSkeleton } from '../hooks/useTiming';
import { getMotionScale } from '../utils/appearance';
import { haptic, playSound, releaseWakeLock, requestWakeLock } from '../utils/device';
import { copyText } from '../utils/files';
import { plural } from '../utils/format';
import { MODE_OPTIONS, effectiveMode, modeLabel } from '../utils/modes';
import { pickMany } from '../utils/random';
import { LIMITS } from '../utils/schema';
import { getPickStatus } from '../utils/selectors';
import { t } from '../utils/strings';

function PickerSkeleton() {
  return (
    <>
      <div className="skeleton-stack"><Skeleton h="2rem" w="35%" /><Skeleton h="0.9rem" w="60%" /></div>
      <Skeleton h="2.75rem" /><Skeleton h="2.75rem" />
      <Skeleton h="19rem" />
      <Skeleton h="3.25rem" />
    </>
  );
}

export default function PickerPage() {
  const { lists, settings } = useAppState();
  const A = useAppActions();
  const toast = useToast();
  const loading = useSkeleton(320);
  const [override, setOverride] = useState(() => getQuery().get('list'));
  const [phase, setPhase] = useState('idle');
  const [runId, setRunId] = useState(0);
  const [target, setTarget] = useState(null);
  const [frozen, setFrozen] = useState(null);
  const [winners, setWinners] = useState([]);
  const [cd, setCd] = useState(0);
  const [fire, setFire] = useState(0);
  const [sheet, setSheet] = useState(false);
  const pending = useRef(null);
  const S = useRef({});
  S.current = { settings, A };

  const active = useMemo(() => lists.filter((l) => !l.archived).sort((a, b) => Number(b.pinned) - Number(a.pinned)), [lists]);
  const list = lists.find((l) => l.id === override && !l.archived) || active.find((l) => l.id === settings.defaultListId) || active[0] || null;
  const status = getPickStatus(list, settings.winnerCount);
  const busy = phase === 'countdown' || phase === 'running';
  const items = phase === 'idle' || !frozen ? status.eligible : frozen;
  const eff = effectiveMode(settings.defaultMode, items.length);
  const Stage = STAGES[eff];
  const scale = getMotionScale();
  const dur = scale === 0 ? 150 : Math.round(settings.duration * 1000 * (scale < 1 ? 0.6 : 1));
  const fx = { sound: settings.sound, haptics: settings.haptics };

  useEffect(() => {
    const fn = () => { const q = getQuery().get('list'); if (q) setOverride(q); };
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);

  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    let left = settings.countdownSeconds;
    setCd(left);
    const id = setInterval(() => {
      left -= 1;
      if (left <= 0) { clearInterval(id); setPhase('running'); setRunId((r) => r + 1); }
      else { setCd(left); if (S.current.settings.sound) playSound('click'); }
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (!busy || !settings.keepAwake) return undefined;
    requestWakeLock();
    return () => { releaseWakeLock(); };
  }, [busy, settings.keepAwake]);

  const finish = () => {
    const pd = pending.current;
    if (!pd) return;
    pending.current = null;
    const s = S.current.settings;
    const act = S.current.A;
    setWinners(pd.picked);
    setPhase('done');
    if (s.confetti) setFire((f) => f + 1);
    if (s.sound) playSound('win');
    if (s.haptics) haptic([30, 40, 60]);
    if (s.historyEnabled) {
      act.addHistory({ listId: pd.listId, listName: pd.listName, winners: pd.picked.map((o) => ({ id: o.id, text: o.text, color: o.color })), mode: pd.mode, at: Date.now(), snapshot: pd.snapshot });
    }
    const ids = pd.picked.map((o) => o.id);
    if (s.removeWinner) act.removeOptions(pd.listId, ids);
    else if (s.noRepeat) act.excludeWinners(pd.listId, ids);
  };

  const start = (quick) => {
    if (!list || busy) return;
    const st = getPickStatus(list, settings.winnerCount);
    if (!st.ok) { toast.warning('Cannot start', st.reason); return; }
    const picked = pickMany(st.eligible, settings.winnerCount, list.weighted);
    pending.current = { picked, listId: list.id, listName: list.name, snapshot: list.options.slice(0, LIMITS.maxSnapshot), mode: effectiveMode(settings.defaultMode, st.eligible.length) };
    setFrozen(st.eligible);
    setTarget(picked[0].id);
    setWinners([]);
    if (quick) { finish(); return; }
    if (settings.useCountdown) setPhase('countdown');
    else { setPhase('running'); setRunId((r) => r + 1); }
  };

  const reset = () => { setPhase('idle'); setFrozen(null); setWinners([]); setTarget(null); };
  const text = winners.map((w) => w.text).join(', ');
  const copy = async () => { const ok = await copyText(text); if (ok) toast.success('Copied', text); else toast.error('Could not copy'); };
  const share = async () => {
    try { if (navigator.share) { await navigator.share({ title: 'Randomizer', text }); return; } } catch (e) { return; }
    copy();
  };

  useKeyboardShortcut('p', () => start(false), !busy);

  if (loading) return <PickerSkeleton />;
  if (!list) {
    return (
      <>
        <PageHeader title={t('picker.title')} subtitle={t('picker.subtitle')} />
        <Card><EmptyState icon={ListChecks} title="No lists yet" description="Create a list with at least two options to start picking." action={<Button onClick={() => navigate('/lists')}>Go to lists</Button>} /></Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('picker.title')} subtitle={t('picker.subtitle')} actions={<Button variant="secondary" iconOnly icon={SlidersHorizontal} aria-label="Pick options" onClick={() => setSheet(true)} />} />
      <div className="stack">
        <CustomDropdown ariaLabel="List" disabled={busy} options={active.map((l) => ({ value: l.id, label: l.name, description: plural(l.options.length, 'option') }))} value={list.id} onChange={(v) => { setOverride(v); reset(); }} />
        <CustomDropdown ariaLabel="Animation style" disabled={busy} options={MODE_OPTIONS} value={settings.defaultMode} onChange={(v) => A.updateSettings({ defaultMode: v })} />
        {eff !== settings.defaultMode ? <p className="hint"><Info size={16} aria-hidden="true" />Using {modeLabel(eff)} because this list is too large for {modeLabel(settings.defaultMode)}.</p> : null}
      </div>
      <div className="stage">
        {items.length >= 2 ? (
          <Stage key={list.id + eff} items={items} targetId={target} duration={dur} runId={runId} fx={fx} onDone={finish} />
        ) : (
          <div className="stage-empty"><Info size={22} aria-hidden="true" /><p>This list needs at least 2 eligible options.</p></div>
        )}
        {phase === 'countdown' ? <div className="cd-overlay" aria-live="assertive"><span key={cd} className="count-num anim-pop">{cd}</span></div> : null}
      </div>
      {phase === 'done' && winners.length ? (
        <Card className="result anim-pop">
          <span className="section-title">{winners.length > 1 ? 'Winners' : 'Winner'}</span>
          {winners.map((w, i) => (
            <div key={w.id} className="result-item" style={{ '--i': i }}>
              <span className="result-rank">{i + 1}</span><b>{w.text}</b>
            </div>
          ))}
          <div className="row">
            <Button icon={Shuffle} onClick={() => start(false)}>Pick again</Button>
            <Button variant="secondary" iconOnly icon={Copy} aria-label="Copy winners" onClick={copy} />
            <Button variant="secondary" iconOnly icon={Share2} aria-label="Share winners" onClick={share} />
            <Button variant="ghost" icon={Check} onClick={reset}>Done</Button>
          </div>
        </Card>
      ) : (
        <div className="stack">
          <div className="row">
            <Button size="lg" icon={Shuffle} className="grow" disabled={!status.ok || busy} loading={busy} onClick={() => start(false)}>{busy ? 'Picking' : 'Start'}</Button>
            <Button size="lg" variant="secondary" icon={Zap} disabled={!status.ok || busy} onClick={() => start(true)}>Quick</Button>
          </div>
          {!status.ok ? (
            <>
              <p className="hint"><Info size={16} aria-hidden="true" />{status.reason}</p>
              <Button variant="soft" onClick={() => navigate('/lists/' + list.id)}>Edit this list</Button>
            </>
          ) : <p className="hint">Press P to start. Every eligible option has an equal chance{list.weighted ? ', adjusted by weights' : ''}.</p>}
        </div>
      )}
      <Confetti fire={fire} />
      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="Pick options"><PickOptions list={list} /></BottomSheet>
    </>
  );
}
