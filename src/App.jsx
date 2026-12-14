import { lazy, Suspense, useEffect } from 'react';
import { Compass } from 'lucide-react';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { BottomNav } from './components/layout/BottomNav';
import { Onboarding } from './components/layout/Onboarding';
import { PwaStatus } from './components/layout/PwaStatus';
import { Button } from './components/ui/Button';
import { EmptyState } from './components/ui/EmptyState';
import { SkeletonPage } from './components/ui/Skeleton';
import { AppProvider, useAppState } from './context/AppContext';
import { DialogProvider } from './context/DialogContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { navigate, useRoute } from './hooks/useRoute';

const HomePage = lazy(() => import('./pages/HomePage'));
const PickerPage = lazy(() => import('./pages/PickerPage'));
const ListsPage = lazy(() => import('./pages/ListsPage'));
const ListEditorPage = lazy(() => import('./pages/ListEditorPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

function NotFound() {
  return <EmptyState icon={Compass} title="Page not found" description="That page does not exist." action={<Button onClick={() => navigate('/')}>Go home</Button>} />;
}

function pageFor(path) {
  if (path === '/') return <HomePage />;
  if (path === '/picker') return <PickerPage />;
  if (path === '/lists') return <ListsPage />;
  if (path.indexOf('/lists/') === 0) return <ListEditorPage id={safeDecode(path.slice(7))} />;
  if (path === '/history') return <HistoryPage />;
  if (path === '/settings') return <SettingsPage />;
  if (path === '/about') return <AboutPage />;
  return <NotFound />;
}

function StatusWatcher() {
  const { status, saveError, readOnly, persistent } = useAppState();
  const toast = useToast();
  useEffect(() => {
    if (status.data === 'corrupt') toast.warning('Saved data was unreadable', 'A copy was kept and the app started fresh.', { duration: 8000 });
    if (status.settings === 'corrupt') toast.warning('Saved settings were unreadable', 'Defaults were restored.', { duration: 8000 });
  }, []);
  useEffect(() => { if (readOnly) toast.warning('Read-only mode', 'Your data was saved by a newer version, so changes will not be saved.', { duration: 9000 }); }, [readOnly]);
  useEffect(() => { if (saveError) toast.error(saveError === 'quota' ? 'Storage is full' : 'Could not save', 'Export a backup from Settings and free some space.', { duration: 8000 }); }, [saveError]);
  useEffect(() => { if (!persistent) toast.warning('Storage unavailable', 'Your data will only last until you close this tab.', { duration: 8000 }); }, [persistent]);
  return null;
}

function Shell() {
  const path = useRoute();
  return (
    <>
      <button type="button" className="skip-link" onClick={() => { const m = document.getElementById('main'); if (m) m.focus(); }}>Skip to content</button>
      <StatusWatcher />
      <main className="app-main" id="main" tabIndex={-1}>
        <ErrorBoundary key={path} inline>
          <Suspense fallback={<SkeletonPage />}>
            <div className="page" key={path}>{pageFor(path)}</div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <BottomNav path={path} />
      <PwaStatus />
      <Onboarding />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <ToastProvider>
          <DialogProvider>
            <Shell />
          </DialogProvider>
        </ToastProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}
