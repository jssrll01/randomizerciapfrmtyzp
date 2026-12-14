import { RotateCcw } from 'lucide-react';
import { useAppActions, useAppState } from '../../context/AppContext';
import { CustomDropdown } from '../ui/CustomDropdown';
import { Slider } from '../ui/Slider';
import { Toggle } from '../ui/Toggle';
import { Button } from '../ui/Button';
import { MODE_OPTIONS } from '../../utils/modes';
import { getEligible } from '../../utils/selectors';
import { wakeLockSupported } from '../../utils/device';

// Pick settings, shared by the picker sheet and the settings page.
export function PickOptions({ list }) {
  const { settings } = useAppState();
  const A = useAppActions();
  const set = A.updateSettings;
  const maxW = list ? Math.max(1, Math.min(10, getEligible(list).length)) : 10;
  return (
    <div className="stack">
      <div className="field">
        <span className="field-label">Animation style</span>
        <CustomDropdown ariaLabel="Animation style" options={MODE_OPTIONS} value={settings.defaultMode} onChange={(v) => set({ defaultMode: v })} />
      </div>
      <Slider label="Duration" min={2} max={12} value={settings.duration} format={(v) => v + ' s'} onChange={(v) => set({ duration: v })} />
      <Slider label="Winners per pick" min={1} max={maxW} value={Math.min(settings.winnerCount, maxW)} onChange={(v) => set({ winnerCount: v })} />
      <Toggle label="Countdown before pick" checked={settings.useCountdown} onChange={(v) => set({ useCountdown: v })} />
      <Slider label="Countdown length" min={1} max={10} disabled={!settings.useCountdown} value={settings.countdownSeconds} format={(v) => v + ' s'} onChange={(v) => set({ countdownSeconds: v })} />
      <Toggle label="No-repeat mode" description="Winners are excluded until you reset the pick state." checked={settings.noRepeat} onChange={(v) => set({ noRepeat: v })} />
      <Toggle label="Remove winner after pick" description="Deletes the winning option. You can restore it from history." checked={settings.removeWinner} onChange={(v) => set({ removeWinner: v })} />
      <Toggle label="Sound" checked={settings.sound} onChange={(v) => set({ sound: v })} />
      <Toggle label="Haptics" description="Vibration where the device supports it." checked={settings.haptics} onChange={(v) => set({ haptics: v })} />
      <Toggle label="Confetti" checked={settings.confetti} onChange={(v) => set({ confetti: v })} />
      <Toggle label="Keep screen awake" description={wakeLockSupported() ? 'While a pick is running.' : 'Not supported on this device.'} disabled={!wakeLockSupported()} checked={settings.keepAwake} onChange={(v) => set({ keepAwake: v })} />
      <Toggle label="Save picks to history" checked={settings.historyEnabled} onChange={(v) => set({ historyEnabled: v })} />
      {list && list.excludedIds.length ? <Button variant="secondary" icon={RotateCcw} onClick={() => A.resetPickState(list.id)}>Reset pick state</Button> : null}
    </div>
  );
}
