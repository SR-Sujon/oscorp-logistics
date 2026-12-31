import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { HomePage, type LogisticsCategory } from './components/HomePage';
import {
  loadAirCampaignProgress,
  loadCampaignProgress,
  loadPortCampaignProgress,
  recordAirMissionCompletion,
  recordMissionCompletion,
  recordPortMissionCompletion,
  resetAirCampaignProgress,
  resetCampaignProgress,
  resetPortCampaignProgress,
  setUnlockAllAirMissions,
  setUnlockAllMissions,
  setUnlockAllPortMissions,
  type CampaignProgress,
} from './engine/campaignProgress';
import { AIR_MISSION_COUNT } from './data/airMissionCatalog';
import { WAREHOUSE_MISSION_COUNT } from './data/missionCatalog';
import { PORT_MISSION_COUNT } from './data/portMissionCatalog';
import type { AirMissionResult } from './engine/air/missions';
import type { MissionResult } from './engine/missions';
import type { PortMissionResult } from './engine/port/missions';

const PlayPage = lazy(() =>
  import('./components/PlayPage').then((m) => ({ default: m.PlayPage }))
);
const DualComparePage = lazy(() =>
  import('./components/DualComparePage').then((m) => ({
    default: m.DualComparePage,
  }))
);
const PortPlayPage = lazy(() =>
  import('./components/port/PortPlayPage').then((m) => ({
    default: m.PortPlayPage,
  }))
);
const PortDualComparePage = lazy(() =>
  import('./components/port/PortDualComparePage').then((m) => ({
    default: m.PortDualComparePage,
  }))
);
const AirPlayPage = lazy(() =>
  import('./components/air/AirPlayPage').then((m) => ({
    default: m.AirPlayPage,
  }))
);
const AirDualComparePage = lazy(() =>
  import('./components/air/AirDualComparePage').then((m) => ({
    default: m.AirDualComparePage,
  }))
);
const ManualPage = lazy(() =>
  import('./components/ManualPage').then((m) => ({
    default: m.ManualPage,
  }))
);

interface RouteState {
  page: 'HOME' | 'WAREHOUSE_PLAY' | 'PORT_PLAY' | 'AIR_PLAY' | 'MANUAL';
  homeCategory: LogisticsCategory;
  missionId: number | null;
  practiceMode: boolean;
  compareMode: boolean;
  manualSection?: 'all' | 'port' | 'air' | 'warehouse';
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return {
      page: 'HOME',
      homeCategory: 'CONTAINER_PORT',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    };
  }
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const mode = params.get('mode');

  if (pathname.startsWith('/manual')) {
    const rawSec = params.get('section');
    const manualSection: 'all' | 'port' | 'air' | 'warehouse' =
      rawSec === 'port' || rawSec === 'air' || rawSec === 'warehouse'
        ? rawSec
        : 'all';
    return {
      page: 'MANUAL',
      homeCategory:
        manualSection === 'warehouse'
          ? 'WAREHOUSE'
          : manualSection === 'air'
            ? 'AIR_CARGO'
            : 'CONTAINER_PORT',
      missionId: null,
      practiceMode: false,
      compareMode: false,
      manualSection,
    };
  }

  if (pathname.startsWith('/air')) {
    if (mode === 'compare') {
      return {
        page: 'AIR_PLAY',
        homeCategory: 'AIR_CARGO',
        missionId: null,
        practiceMode: false,
        compareMode: true,
      };
    }
    const rawMission = Number(params.get('mission'));
    if (
      mode !== 'sandbox' &&
      Number.isInteger(rawMission) &&
      rawMission >= 1 &&
      rawMission <= AIR_MISSION_COUNT
    ) {
      return {
        page: 'AIR_PLAY',
        homeCategory: 'AIR_CARGO',
        missionId: rawMission,
        practiceMode: false,
        compareMode: false,
      };
    }
    return {
      page: 'AIR_PLAY',
      homeCategory: 'AIR_CARGO',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    };
  }

  if (pathname.startsWith('/port')) {
    if (mode === 'compare') {
      return {
        page: 'PORT_PLAY',
        homeCategory: 'CONTAINER_PORT',
        missionId: null,
        practiceMode: false,
        compareMode: true,
      };
    }
    const rawMission = Number(params.get('mission'));
    if (
      mode !== 'sandbox' &&
      Number.isInteger(rawMission) &&
      rawMission >= 1 &&
      rawMission <= PORT_MISSION_COUNT
    ) {
      return {
        page: 'PORT_PLAY',
        homeCategory: 'CONTAINER_PORT',
        missionId: rawMission,
        practiceMode: false,
        compareMode: false,
      };
    }
    return {
      page: 'PORT_PLAY',
      homeCategory: 'CONTAINER_PORT',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    };
  }

  if (pathname.startsWith('/play')) {
    if (mode === 'compare') {
      return {
        page: 'WAREHOUSE_PLAY',
        homeCategory: 'WAREHOUSE',
        missionId: null,
        practiceMode: false,
        compareMode: true,
      };
    }
    if (mode === 'practice') {
      return {
        page: 'WAREHOUSE_PLAY',
        homeCategory: 'WAREHOUSE',
        missionId: null,
        practiceMode: true,
        compareMode: false,
      };
    }
    if (mode === 'sandbox') {
      return {
        page: 'WAREHOUSE_PLAY',
        homeCategory: 'WAREHOUSE',
        missionId: null,
        practiceMode: false,
        compareMode: false,
      };
    }
    const rawMission = Number(params.get('mission'));
    if (
      Number.isInteger(rawMission) &&
      rawMission >= 1 &&
      rawMission <= WAREHOUSE_MISSION_COUNT
    ) {
      return {
        page: 'WAREHOUSE_PLAY',
        homeCategory: 'WAREHOUSE',
        missionId: rawMission,
        practiceMode: false,
        compareMode: false,
      };
    }
    return {
      page: 'WAREHOUSE_PLAY',
      homeCategory: 'WAREHOUSE',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    };
  }

  const catParam = params.get('category');
  const homeCategory: LogisticsCategory =
    catParam === 'warehouse'
      ? 'WAREHOUSE'
      : catParam === 'air'
        ? 'AIR_CARGO'
        : 'CONTAINER_PORT';
  return {
    page: 'HOME',
    homeCategory,
    missionId: null,
    practiceMode: false,
    compareMode: false,
  };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseRouteFromLocation()
  );
  const [progress, setProgress] = useState<CampaignProgress>(() =>
    loadCampaignProgress()
  );
  const [portProgress, setPortProgress] = useState<CampaignProgress>(() =>
    loadPortCampaignProgress()
  );
  const [airProgress, setAirProgress] = useState<CampaignProgress>(() =>
    loadAirCampaignProgress()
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

  const handleChangeCategory = useCallback(
    (category: LogisticsCategory) => {
      const url =
        category === 'WAREHOUSE'
          ? '/?category=warehouse'
          : category === 'AIR_CARGO'
            ? '/?category=air'
            : '/';
      try {
        window.history.replaceState({}, '', url);
      } catch {
        // Ignore history restriction
      }
      setRoute((prev) => ({ ...prev, page: 'HOME', homeCategory: category }));
    },
    []
  );

  const handleGoHome = useCallback(
    (category?: LogisticsCategory) => {
      const targetCat = category ?? route.homeCategory;
      const url =
        targetCat === 'WAREHOUSE'
          ? '/?category=warehouse'
          : targetCat === 'AIR_CARGO'
            ? '/?category=air'
            : '/';
      navigateTo(url, {
        page: 'HOME',
        homeCategory: targetCat,
        missionId: null,
        practiceMode: false,
        compareMode: false,
      });
    },
    [navigateTo, route.homeCategory]
  );

  // Warehouse navigation handlers
  const handleLaunchMission = useCallback(
    (missionId: number) => {
      navigateTo(`/play?mission=${missionId}`, {
        page: 'WAREHOUSE_PLAY',
        homeCategory: 'WAREHOUSE',
        missionId,
        practiceMode: false,
        compareMode: false,
      });
    },
    [navigateTo]
  );

  const handleLaunchPractice = useCallback(() => {
    navigateTo('/play?mode=practice', {
      page: 'WAREHOUSE_PLAY',
      homeCategory: 'WAREHOUSE',
      missionId: null,
      practiceMode: true,
      compareMode: false,
    });
  }, [navigateTo]);

  const handleLaunchSandbox = useCallback(() => {
    navigateTo('/play?mode=sandbox', {
      page: 'WAREHOUSE_PLAY',
      homeCategory: 'WAREHOUSE',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    });
  }, [navigateTo]);

  const handleLaunchCompare = useCallback(() => {
    navigateTo('/play?mode=compare', {
      page: 'WAREHOUSE_PLAY',
      homeCategory: 'WAREHOUSE',
      missionId: null,
      practiceMode: false,
      compareMode: true,
    });
  }, [navigateTo]);

  // Container Port navigation handlers
  const handleLaunchPortMission = useCallback(
    (missionId: number) => {
      navigateTo(`/port?mission=${missionId}`, {
        page: 'PORT_PLAY',
        homeCategory: 'CONTAINER_PORT',
        missionId,
        practiceMode: false,
        compareMode: false,
      });
    },
    [navigateTo]
  );

  const handleLaunchPortSandbox = useCallback(() => {
    navigateTo('/port?mode=sandbox', {
      page: 'PORT_PLAY',
      homeCategory: 'CONTAINER_PORT',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    });
  }, [navigateTo]);

  const handleLaunchPortCompare = useCallback(() => {
    navigateTo('/port?mode=compare', {
      page: 'PORT_PLAY',
      homeCategory: 'CONTAINER_PORT',
      missionId: null,
      practiceMode: false,
      compareMode: true,
    });
  }, [navigateTo]);

  // Air Cargo navigation handlers
  const handleLaunchAirMission = useCallback(
    (missionId: number) => {
      navigateTo(`/air?mission=${missionId}`, {
        page: 'AIR_PLAY',
        homeCategory: 'AIR_CARGO',
        missionId,
        practiceMode: false,
        compareMode: false,
      });
    },
    [navigateTo]
  );

  const handleLaunchAirSandbox = useCallback(() => {
    navigateTo('/air?mode=sandbox', {
      page: 'AIR_PLAY',
      homeCategory: 'AIR_CARGO',
      missionId: null,
      practiceMode: false,
      compareMode: false,
    });
  }, [navigateTo]);

  const handleLaunchAirCompare = useCallback(() => {
    navigateTo('/air?mode=compare', {
      page: 'AIR_PLAY',
      homeCategory: 'AIR_CARGO',
      missionId: null,
      practiceMode: false,
      compareMode: true,
    });
  }, [navigateTo]);

  const handleOpenManual = useCallback(
    (section: 'all' | 'port' | 'air' | 'warehouse' = 'all') => {
      const url = section === 'all' ? '/manual' : `/manual?section=${section}`;
      navigateTo(url, {
        page: 'MANUAL',
        homeCategory:
          section === 'warehouse'
            ? 'WAREHOUSE'
            : section === 'air'
              ? 'AIR_CARGO'
              : 'CONTAINER_PORT',
        missionId: null,
        practiceMode: false,
        compareMode: false,
        manualSection: section,
      });
    },
    [navigateTo]
  );

  // Progress handlers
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

  const handleToggleUnlockAllPort = useCallback(() => {
    setPortProgress((prev) => setUnlockAllPortMissions(prev, !prev.unlockAll));
  }, []);

  const handleResetPortProgress = useCallback(() => {
    setPortProgress(resetPortCampaignProgress());
  }, []);

  const handlePortMissionComplete = useCallback((result: PortMissionResult) => {
    if (!result.passed) return;
    setPortProgress((prev) =>
      recordPortMissionCompletion(
        prev,
        result.missionId,
        result.rank,
        result.score,
        result.stars
      )
    );
  }, []);

  const handleToggleUnlockAllAir = useCallback(() => {
    setAirProgress((prev) => setUnlockAllAirMissions(prev, !prev.unlockAll));
  }, []);

  const handleResetAirProgress = useCallback(() => {
    setAirProgress(resetAirCampaignProgress());
  }, []);

  const handleAirMissionComplete = useCallback((result: AirMissionResult) => {
    if (!result.passed) return;
    setAirProgress((prev) =>
      recordAirMissionCompletion(
        prev,
        result.missionId,
        result.rank,
        result.score,
        result.stars
      )
    );
  }, []);

  if (route.page === 'MANUAL') {
    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
            <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
              Loading Logistics Handbook...
            </p>
          </div>
        }
      >
        <ManualPage
          initialSection={route.manualSection ?? 'all'}
          onGoHome={handleGoHome}
          onLaunchPortSandbox={handleLaunchPortSandbox}
          onLaunchPortMission={handleLaunchPortMission}
          onLaunchAirSandbox={handleLaunchAirSandbox}
          onLaunchAirMission={handleLaunchAirMission}
          onLaunchWarehouseSandbox={handleLaunchSandbox}
          onLaunchWarehouseMission={handleLaunchMission}
          onLaunchPractice={handleLaunchPractice}
        />
      </Suspense>
    );
  }

  if (route.page === 'HOME') {
    return (
      <HomePage
        activeCategory={route.homeCategory}
        onChangeCategory={handleChangeCategory}
        progress={progress}
        portProgress={portProgress}
        airProgress={airProgress}
        onToggleUnlockAll={handleToggleUnlockAll}
        onResetProgress={handleResetProgress}
        onToggleUnlockAllPort={handleToggleUnlockAllPort}
        onResetPortProgress={handleResetPortProgress}
        onToggleUnlockAllAir={handleToggleUnlockAllAir}
        onResetAirProgress={handleResetAirProgress}
        onLaunchMission={handleLaunchMission}
        onLaunchPractice={handleLaunchPractice}
        onLaunchSandbox={handleLaunchSandbox}
        onLaunchCompare={handleLaunchCompare}
        onLaunchPortMission={handleLaunchPortMission}
        onLaunchPortSandbox={handleLaunchPortSandbox}
        onLaunchPortCompare={handleLaunchPortCompare}
        onLaunchAirMission={handleLaunchAirMission}
        onLaunchAirSandbox={handleLaunchAirSandbox}
        onLaunchAirCompare={handleLaunchAirCompare}
        onOpenManual={handleOpenManual}
      />
    );
  }

  if (route.page === 'AIR_PLAY') {
    if (route.compareMode) {
      return (
        <Suspense
          fallback={
            <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
              <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
                Loading Air Cargo Dual Comparison Mode...
              </p>
            </div>
          }
        >
          <AirDualComparePage
            onGoHome={() => handleGoHome('AIR_CARGO')}
            onSwitchToSandbox={handleLaunchAirSandbox}
          />
        </Suspense>
      );
    }

    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
            <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
              Loading Air Cargo Terminal...
            </p>
          </div>
        }
      >
        <AirPlayPage
          missionId={route.missionId}
          onGoHome={() => handleGoHome('AIR_CARGO')}
          onSwitchToPort={handleLaunchPortSandbox}
          onSwitchToWarehouse={handleLaunchSandbox}
          onSelectMission={handleLaunchAirMission}
          onSwitchToSandbox={handleLaunchAirSandbox}
          onOpenCompare={handleLaunchAirCompare}
          onOpenManual={() => handleOpenManual('air')}
          onMissionComplete={handleAirMissionComplete}
        />
      </Suspense>
    );
  }

  if (route.page === 'PORT_PLAY') {
    if (route.compareMode) {
      return (
        <Suspense
          fallback={
            <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-cyan-600" />
              <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
                Loading Port Dual Comparison Mode...
              </p>
            </div>
          }
        >
          <PortDualComparePage
            onGoHome={() => handleGoHome('CONTAINER_PORT')}
            onSwitchToSandbox={handleLaunchPortSandbox}
          />
        </Suspense>
      );
    }

    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-cyan-600" />
            <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
              Loading Container Port Terminal...
            </p>
          </div>
        }
      >
        <PortPlayPage
          missionId={route.missionId}
          onGoHome={() => handleGoHome('CONTAINER_PORT')}
          onSwitchToWarehouse={handleLaunchSandbox}
          onSelectMission={handleLaunchPortMission}
          onSwitchToSandbox={handleLaunchPortSandbox}
          onOpenCompare={handleLaunchPortCompare}
          onOpenManual={() => handleOpenManual('port')}
          onMissionComplete={handlePortMissionComplete}
        />
      </Suspense>
    );
  }

  if (route.compareMode) {
    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
            <p className="font-mono text-xs font-medium tracking-wide text-slate-500">
              Loading Dual Comparison Mode...
            </p>
          </div>
        }
      >
        <DualComparePage
          onGoHome={() => handleGoHome('WAREHOUSE')}
          onSwitchToSandbox={handleLaunchSandbox}
        />
      </Suspense>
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
        onGoHome={() => handleGoHome('WAREHOUSE')}
        onSelectMission={handleLaunchMission}
        onSwitchToSandbox={handleLaunchSandbox}
        onOpenCompareMode={handleLaunchCompare}
        onOpenManual={() => handleOpenManual('warehouse')}
        onMissionComplete={handleMissionComplete}
      />
    </Suspense>
  );
}

export default App;
