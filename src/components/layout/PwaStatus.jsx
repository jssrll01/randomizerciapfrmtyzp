import { useState, useSyncExternalStore } from 'react';
import { Download, RefreshCw, WifiOff } from 'lucide-react';
import { applyUpdate, getSnapshot, isStandalone, promptInstall, subscribe } from '../../utils/pwa';
import { useOnline } from '../../hooks/useDom';
import { Button } from '../ui/Button';

// Offline pill, "update available" banner and install banner.
export function PwaStatus() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const online = useOnline();
  const [hideInstall, setHideInstall] = useState(false);
  const showUpdate = snap.updateReady;
  const showInstall = !showUpdate && snap.canInstall && !snap.installed && !isStandalone() && !hideInstall;
  return (
    <>
      {!online ? <div className="offline-pill" role="status"><WifiOff size={14} aria-hidden="true" />Offline</div> : null}
      {showUpdate ? (
        <div className="pwa-banner"><div className="card pwa-banner-in">
          <div className="pwa-text"><b>Update available</b><span>Reload to get the latest version.</span></div>
          <Button size="sm" icon={RefreshCw} onClick={applyUpdate}>Update</Button>
        </div></div>
      ) : null}
      {showInstall ? (
        <div className="pwa-banner"><div className="card pwa-banner-in">
          <div className="pwa-text"><b>Install Randomizer</b><span>Add it to your home screen for offline use.</span></div>
          <Button variant="ghost" size="sm" onClick={() => setHideInstall(true)}>Later</Button>
          <Button size="sm" icon={Download} onClick={promptInstall}>Install</Button>
        </div></div>
      ) : null}
    </>
  );
}
