import { useState } from 'react';
import { Download, ListChecks, Shuffle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useAppActions, useAppState } from '../../context/AppContext';

const STEPS = [
  { icon: ListChecks, title: 'Build your lists', text: 'Add options by hand, paste many at once, or import a JSON file.' },
  { icon: Shuffle, title: 'Pick fairly', text: 'Every eligible option gets an equal chance, using the secure random generator in your browser.' },
  { icon: Download, title: 'Keep it yours', text: 'Everything stays in this browser. Export a backup any time.' }
];

export function Onboarding() {
  const { settings } = useAppState();
  const A = useAppActions();
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const Icon = s.icon;
  const last = step === STEPS.length - 1;
  const finish = () => A.updateSettings({ onboardingDone: true });
  return (
    <Modal
      open={!settings.onboardingDone} onClose={finish} size="sm" title="Welcome to Randomizer"
      footer={(<>{!last ? <Button variant="ghost" onClick={finish}>Skip</Button> : null}<Button data-autofocus onClick={() => (last ? finish() : setStep(step + 1))}>{last ? 'Get started' : 'Next'}</Button></>)}
    >
      <div className="onb">
        <div className="empty-icon" key={step}><Icon size={28} aria-hidden="true" /></div>
        <h3>{s.title}</h3>
        <p className="muted">{s.text}</p>
        <div className="dots" aria-hidden="true">{STEPS.map((_, i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
      </div>
    </Modal>
  );
}
