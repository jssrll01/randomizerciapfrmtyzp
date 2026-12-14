import { Lock, Shield, Shuffle, WifiOff } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { SkeletonPage } from '../components/ui/Skeleton';
import { useSkeleton } from '../hooks/useTiming';
import { t } from '../utils/strings';

function AboutSkeleton() { return <SkeletonPage cards={3} />; }
const POINTS = [
  { icon: Shuffle, title: 'Fair by design', text: 'The winner is chosen first with the secure random generator built into your browser, using rejection sampling so no option is favored. The animation then lands on that result.' },
  { icon: Lock, title: 'Private', text: 'Your lists, history and settings stay in this browser. Nothing is uploaded.' },
  { icon: WifiOff, title: 'Works offline', text: 'Install it to your home screen and it keeps working without a connection.' },
  { icon: Shield, title: 'Your backup', text: 'Export everything as JSON from Settings. Clearing site data erases it, so back up often.' }
];

export default function AboutPage() {
  const loading = useSkeleton(300);
  if (loading) return <AboutSkeleton />;
  return (
    <>
      <PageHeader title={t('about.title')} subtitle={t('about.subtitle')} />
      <div className="stack">
        {POINTS.map((p, i) => {
          const Icon = p.icon;
          return (
            <Card key={p.title} className="anim-rise row" style={{ '--i': i }}>
              <Icon size={22} aria-hidden="true" />
              <div className="grow"><b>{p.title}</b><p className="muted">{p.text}</p></div>
            </Card>
          );
        })}
        <p className="faint">Randomizer 1.0.0</p>
      </div>
    </>
  );
}
