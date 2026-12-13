import { useCallback, useEffect, useState } from 'react';
import { HomePage } from './components/HomePage';
import { PlayPage } from './components/PlayPage';
import {
  loadCampaignProgress,
  recordMissionCompletion,
  resetCampaignProgress,
  setUnlockAllMissions,
  type CampaignProgress,
} from './engine/campaignProgress';
import { MISSIONS, type MissionResult } from './engine/missions';

interface RouteState {
  page: 'HOME' | 'PLAY';
  missionId: number | null;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return { page: 'HOME', missionId: null };
  }
  const { pathname, search } = window.location;
  if (pathname.startsWith('/play')) {
    const params = new URLSearchParams(search);
    const mode = params.get('mode');
    if (mode === 'sandbox') {
      return { page: 'PLAY', missionId: null };
    }
    const rawMission = Number(params.get('mission'));
    if (
      Number.isInteger(rawMission) &&
      rawMission >= 1 &&
      rawMission <= MISSIONS.length
    ) {
      return { page: 'PLAY', missionId: rawMission };
    }
    return { page: 'PLAY', missionId: null };
  }
  return { page: 'HOME', missionId: null };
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
    navigateTo('/', { page: 'HOME', missionId: null });
  }, [navigateTo]);

  const handleLaunchMission = useCallback(
    (missionId: number) => {
      navigateTo(`/play?mission=${missionId}`, {
        page: 'PLAY',
        missionId,
      });
    },
    [navigateTo]
  );

  const handleLaunchSandbox = useCallback(() => {
    navigateTo('/play?mode=sandbox', {
      page: 'PLAY',
      missionId: null,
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
        onLaunchSandbox={handleLaunchSandbox}
      />
    );
  }

  return (
    <PlayPage
      missionId={route.missionId}
      onGoHome={handleGoHome}
      onSelectMission={handleLaunchMission}
      onSwitchToSandbox={handleLaunchSandbox}
      onMissionComplete={handleMissionComplete}
    />
  );
}

export default App;
