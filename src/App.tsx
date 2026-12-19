import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { HomePage } from './components/HomePage';
import {
  loadCampaignProgress,
  recordMissionCompletion,
  resetCampaignProgress,
  setUnlockAllMissions,
  type CampaignProgress,
} from './engine/campaignProgress';
import { MISSIONS, type MissionResult } from './engine/missions';

const PlayPage = lazy(() =>
  import('./components/PlayPage').then((m) => ({ default: m.PlayPage }))
);

interface RouteState {
  page: 'HOME' | 'PLAY';
  missionId: number | null;
  practiceMode: boolean;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return { page: 'HOME', missionId: null, practiceMode: false };
  }
  const { pathname, search } = window.location;
  if (pathname.startsWith('/play')) {
    const params = new URLSearchParams(search);
    const mode = params.get('mode');
    if (mode === 'practice') {
      return { page: 'PLAY', missionId: null, practiceMode: true };
    }
    if (mode === 'sandbox') {
      return { page: 'PLAY', missionId: null, practiceMode: false };
    }
    const rawMission = Number(params.get('mission'));
    if (
      Number.isInteger(rawMission) &&
      rawMission >= 1 &&
      rawMission <= MISSIONS.length
    ) {
      return { page: 'PLAY', missionId: rawMission, practiceMode: false };
    }
    return { page: 'PLAY', missionId: null, practiceMode: false };
  }
  return { page: 'HOME', missionId: null, practiceMode: false };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseRouteFromLocation()
  );
  const [progress, setProgress] = useState<CampaignProgress>(() =>
    loadCampaignProgress()
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((url: string, nextRoute: RouteState) => {
    try {
      window.history.pushState({}, '', url);
    } catch {
      // Fallback safely if pushState is restricted
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGoHome = useCallback(() => {
    navigateTo('/', { page: 'HOME', missionId: null, practiceMode: false });
  }, [navigateTo]);

  const handleLaunchMission = useCallback(
    (missionId: number) => {
      navigateTo(`/play?mission=${missionId}`, {
        page: 'PLAY',
        missionId,
        practiceMode: false,
      });
    },
    [navigateTo]
  );

  const handleLaunchPractice = useCallback(() => {
    navigateTo('/play?mode=practice', {
      page: 'PLAY',
      missionId: null,
      practiceMode: true,
    });
  }, [navigateTo]);

  const handleLaunchSandbox = useCallback(() => {
    navigateTo('/play?mode=sandbox', {
      page: 'PLAY',
      missionId: null,
      practiceMode: false,
    });
  }, [navigateTo]);

  const handleToggleUnlockAll = useCallback(() => {
    setProgress((prev) => setUnlockAllMissions(prev, !prev.unlockAll));
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(resetCampaignProgress());
  }, []);

  const handleMissionComplete = useCallback((result: MissionResult) => {
    if (!result.passed) return;
    setProgress((prev) =>
      recordMissionCompletion(
        prev,
        result.missionId,
        result.rank,
        result.score,
        result.stars
      )
    );
  }, []);

  if (route.page === 'HOME') {
    return (
      <HomePage
        progress={progress}
        onToggleUnlockAll={handleToggleUnlockAll}
        onResetProgress={handleResetProgress}
        onLaunchMission={handleLaunchMission}
        onLaunchPractice={handleLaunchPractice}
        onLaunchSandbox={handleLaunchSandbox}
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
            Loading Control Tower...
          </p>
        </div>
      }
    >
      <PlayPage
        missionId={route.missionId}
        practiceMode={route.practiceMode}
        onGoHome={handleGoHome}
        onSelectMission={handleLaunchMission}
        onSwitchToSandbox={handleLaunchSandbox}
        onMissionComplete={handleMissionComplete}
      />
    </Suspense>
  );
}

export default App;
