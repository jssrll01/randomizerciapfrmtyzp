import { useSyncExternalStore } from 'react';
import { Check, Download, Info, Monitor, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { ImportModal } from '../components/data/ImportModal';
import { PickOptions } from '../components/pick/PickOptions';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CustomDropdown } from '../components/ui/CustomDropdown';
import { SkeletonPage } from '../components/ui/Skeleton';
import { Slider } from '../components/ui/Slider';
import { Tabs } from '../components/ui/Tabs';
import { useAppActions, useAppState } from '../context/AppContext';
import { useDialogs } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { navigate } from '../hooks/useRoute';
import { useSkeleton } from '../hooks/useTiming';
import { ACCENTS } from '../utils/accents';
import { downloadJson } from '../utils/files';
import { formatBytes, formatRelative } from '../utils/format';
import { buildBackupExport, buildHistoryExport } from '../utils/schema';
import { getSnapshot, isStandalone, promptInstall, subscribe } from '../utils/pwa';
import { storageUsage } from '../utils/storage';
import { t } from '../utils/strings';
import { useState } from 'react';

function SettingsSkeleton() { return <SkeletonPage cards={4} />; }
function Section({ title, children }) {
  return (<section className="stack"><h3 className="section-title">{title}</h3><Card className="stack">{children}</Card></section>);
}
const REMIND = [{ value: 0, label: 'Off' }, { value: 7, label: 'Every 7 days' }, { value: 14, label: 'Every 14 days' }, { value: 30, label: 'Every 30 days' }, { value: 60, label: 'Every 60 days' }];

export default function SettingsPage() {
  const { settings, lists, history } = useAppState();
  const A = useAppActions();
  const toast = useToast();
  const { confirm } = useDialogs();
  const loading = useSkeleton(320);
  const pwa = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const [importOpen, setImportOpen] = useState(false);
  const set = A.updateSettings;

  if (loading) return <SettingsSkeleton />;

  const usage = storageUsage();
  const stamp = new Date().toISOString().slice(0, 10);
  const ask = async (title, description, confirmLabel) => confirm({ title, description, danger: true, confirmLabel });

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <Section title="Appearance">
        <div className="field"><span className="field-label">Theme</span>
          <Tabs ariaLabel="Theme" value={settings.theme} onChange={(v) => set({ theme: v })} tabs={[{ value: 'system', label: 'System', icon: Monitor }, { value: 'light', label: 'Light', icon: Sun }, { value: 'dark', label: 'Dark', icon: Moon }]} />
        </div>
        <div className="field"><span className="field-label">Accent color</span>
          <div className="accent-grid">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" className="accent-btn" style={{ '--sw': a.light.base }} aria-pressed={settings.accent === a.id} aria-label={a.label} onClick={() => set({ accent: a.id })}>
                {settings.accent === a.id ? <Check size={18} aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        </div>
        <Slider label="Text size" min={0.85} max={1.3} step={0.05} value={settings.fontScale} format={(v) => Math.round(v * 100) + '%'} onChange={(v) => set({ fontScale: v })} />
        <div className="field"><span className="field-label">Corner radius</span>
          <CustomDropdown ariaLabel="Corner radius" options={[{ value: 'sharp', label: 'Sharp' }, { value: 'default', label: 'Default' }, { value: 'round', label: 'Round' }]} value={settings.radius} onChange={(v) => set({ radius: v })} />
        </div>
        <div className="field"><span className="field-label">Density</span>
          <Tabs ariaLabel="Density" value={settings.density} onChange={(v) => set({ density: v })} tabs={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
        </div>
        <div className="field"><span className="field-label">Animation intensity</span>
          <Tabs ariaLabel="Animation intensity" value={settings.animation} onChange={(v) => set({ animation: v })} tabs={[{ value: 'full', label: 'Full' }, { value: 'reduced', label: 'Reduced' }, { value: 'off', label: 'Off' }]} />
        </div>
      </Section>
      <Section title="Picking">
        <div className="field"><span className="field-label">Default list</span>
          <CustomDropdown ariaLabel="Default list" options={[{ value: '', label: 'First active list' }].concat(lists.filter((l) => !l.archived).map((l) => ({ value: l.id, label: l.name })))} value={settings.defaultListId || ''} onChange={(v) => set({ defaultListId: v || null })} />
        </div>
        <PickOptions />
      </Section>
      <Section title="Your data">
        <div className="stack">
          <div className="row-between"><span>Storage used</span><span className="muted">{formatBytes(usage.usedBytes)} of about {formatBytes(usage.quotaBytes)}</span></div>
          <div className="meter" role="img" aria-label={'Storage ' + Math.round(usage.ratio * 100) + ' percent used'}><div className="meter-fill" style={{ '--pct': Math.max(1, usage.ratio * 100) + '%' }} /></div>
          {!usage.persistent ? <p className="hint"><Info size={16} aria-hidden="true" />Browser storage is unavailable. Data lasts only until you close this tab.</p> : null}
          <p className="faint">{settings.lastBackupAt ? 'Last backup ' + formatRelative(settings.lastBackupAt) + '.' : 'No backup yet.'}</p>
        </div>
        <div className="field"><span className="field-label">Backup reminder</span>
          <CustomDropdown ariaLabel="Backup reminder" options={REMIND} value={settings.backupReminderDays} onChange={(v) => set({ backupReminderDays: v })} />
        </div>
        <div className="row">
          <Button icon={Download} onClick={() => { downloadJson('randomizer-backup-' + stamp, buildBackupExport(lists, history)); A.markBackup(); toast.success('Backup saved'); }}>Export all</Button>
          <Button variant="secondary" icon={Download} onClick={() => { downloadJson('randomizer-history-' + stamp, buildHistoryExport(history)); toast.success('History exported'); }}>History</Button>
          <Button variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>Import</Button>
        </div>
      </Section>
      <Section title="Reset">
        <Button variant="secondary" icon={RotateCcw} onClick={() => { A.resetAllPickState(); toast.success('Pick state reset', 'All lists can be picked again.'); }}>Reset pick state on all lists</Button>
        <Button variant="secondary" icon={Trash2} onClick={async () => { if (await ask('Clear all history?', 'This cannot be undone.', 'Clear')) { A.clearHistory(); toast.success('History cleared'); } }}>Clear history</Button>
        <Button variant="secondary" icon={RotateCcw} onClick={async () => { if (await ask('Restore default settings?', 'Your lists and history are kept.', 'Restore')) { A.resetSettings(); toast.success('Defaults restored'); } }}>Restore default settings</Button>
        <Button variant="danger" icon={Trash2} onClick={async () => { if (await ask('Erase all data?', 'Lists, history and settings will be deleted from this browser.', 'Erase everything')) { A.resetAllData(); toast.success('All data erased'); } }}>Erase all data</Button>
      </Section>
      <Section title="App">
        {pwa.canInstall && !pwa.installed && !isStandalone() ? <Button icon={Download} onClick={promptInstall}>Install app</Button> : <p className="muted">{isStandalone() ? 'Running as an installed app.' : 'Use your browser menu to install this app.'}</p>}
        <p className="faint">Version 1.0.0. Shortcuts: <span className="kbd">P</span> start a pick on the Pick page.</p>
        <Button variant="secondary" icon={Info} onClick={() => navigate('/about')}>About Randomizer</Button>
      </Section>
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </>
  );
}
