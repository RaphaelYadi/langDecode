import { useEffect } from 'react';
import { BottomNav } from './components/BottomNav';
import { LevelScreen } from './screens/LevelScreen';
import { LevelsScreen } from './screens/LevelsScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { routeKey, useRoute } from './lib/router';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const route = useRoute();
  const bootStatus = useAppStore((state) => state.bootStatus);
  const bootError = useAppStore((state) => state.bootError);
  const boot = useAppStore((state) => state.boot);

  useEffect(() => {
    void boot();
  }, [boot]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [routeKey(route)]);

  if (bootStatus === 'idle' || bootStatus === 'loading') {
    return (
      <main className="boot-screen">
        <span className="boot-mark" aria-hidden="true">
          字
        </span>
        <h1>PhraseDecode</h1>
        <p role="status">Preparing your offline lessons…</p>
      </main>
    );
  }

  if (bootStatus === 'error') {
    return (
      <main className="boot-screen">
        <h1>Could not open your lessons</h1>
        <p className="error-text" role="alert">
          {bootError}
        </p>
        <p>Check that local storage is enabled, then reload.</p>
      </main>
    );
  }

  if (route.name === 'level') {
    return (
      <>
        <LevelScreen levelId={route.levelId} />
        <BottomNav route={route} />
      </>
    );
  }

  if (route.name === 'review') {
    return (
      <>
        <ReviewScreen />
        <BottomNav route={route} />
      </>
    );
  }

  return (
    <>
      <LevelsScreen />
      <BottomNav route={route} />
    </>
  );
}
