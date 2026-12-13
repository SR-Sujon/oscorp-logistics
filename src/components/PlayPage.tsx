import { useCallback, useEffect, useRef, useState } from 'react';
import { TOUR_STORAGE_KEY } from '../data/helpContent';
import { MISSION_DEMO_STORAGE_KEY } from '../engine/campaignProgress';
import {
  createMissionSimulation,
  evaluateMissionObjectives,
  gradeMissionResult,
  processMissionTick,
  type MissionDefinition,
  type MissionResult,
  type ObjectiveStatus,
} from '../engine/missions';
import { applyScenario, SCENARIOS } from '../engine/scenarios';
import {
  createInitialSimulation,
  executeManualAction,
  releaseWaveNow,
  runAutoReslot,
  runClearAllHazards,
  runDispatchSupplyTruck,
  runDropRandomHazard,
  runRetryDlq,
  runSimulateDrift,
  runToggleAisleBlock,
  setAllResilience,
  setAllocationStrategy,
  setPickingStrategy,
  setOrderRate,
  setRoutingAlgorithm,
  stepSimulation,
  switchLayout,
  toggleDockDelay,
  toggleFlashSale,
  toggleGhostStock,
  toggleResilience,
  toggleScannerLatency,
  triggerGhostStockNow,
} from '../engine/simulation';
import type {
  AllocationStrategy,
  ChaosConfig,
  DlqEntry,
  LayoutId,
  ManualActionKind,
  ManualActionPrompt,
  MetricsSnapshot,
  MissionControlRules,
  PickingStrategy,
  RackBin,
  ResilienceConfig,
  ReslotReport,
  RoutingAlgorithm,
  ScenarioId,
  SelectedEntity,
  SimEvent,
  SimulationState,
  SkuDefinition,
  TelemetryPoint,
  VisualOverlays,
  WmsConfig,
  Worker,
} from '../engine/types';
import { ArchitectureModal } from './ArchitectureModal';
import { ControlSidebar, type SidebarTab } from './ControlSidebar';
import { EventStreamBar } from './EventStreamBar';
import { KpiStrip } from './KpiStrip';
import { MissionDebriefModal } from './MissionDebriefModal';
import { MissionDemoModal } from './MissionDemoModal';
import { MissionHudBar } from './MissionHudBar';
import { OnboardingTour } from './OnboardingTour';
import { OperationalGuideModal } from './OperationalGuideModal';
import { TopBar, type SimSpeed } from './TopBar';
import { WarehouseCanvas } from './WarehouseCanvas';

interface PlayPageProps {
  missionId: number | null;
  onGoHome: () => void;
  onSelectMission: (missionId: number) => void;
  onSwitchToSandbox: () => void;
  onMissionComplete: (result: MissionResult) => void;
}

interface UiSnapshot {
  simSeconds: number;
  layoutId: LayoutId;
  activeScenario: ScenarioId;
  orderRatePerMin: number;
  metrics: MetricsSnapshot;
  wms: WmsConfig;
  chaos: ChaosConfig;
  resilience: ResilienceConfig;
  dlq: DlqEntry[];
  telemetry: TelemetryPoint[];
  waveBufferCount: number;
  isReslotted: boolean;
  reslotReport: ReslotReport | null;
  workers: Worker[];
  events: SimEvent[];
  selectedBin: { bin: RackBin; sku: SkuDefinition } | null;
  selectedWorker: Worker | null;
  objectives: ObjectiveStatus[];
  manualPrompts: ManualActionPrompt[];
  putawayBufferUnits: number;
  missionRules: MissionControlRules | null;
  reslotsUsed: number;
  supplyDispatchesUsed: number;
  manualRestocksCompleted: number;
}

function buildInitialState(missionId: number | null): {
  state: SimulationState;
  mission: MissionDefinition | null;
} {
  if (missionId !== null) {
    const { state, mission } = createMissionSimulation(missionId);
    return { state, mission };
  }
  return { state: createInitialSimulation('CLASSIC'), mission: null };
}

function takeUiSnapshot(
  state: SimulationState,
  selectedEntity: SelectedEntity,
  mission: MissionDefinition | null
): UiSnapshot {
  let selectedBin: { bin: RackBin; sku: SkuDefinition } | null = null;
  let selectedWorker: Worker | null = null;

  if (selectedEntity?.kind === 'BIN') {
    const bin = state.bins[selectedEntity.id];
    if (bin && state.skus[bin.sku]) {
      selectedBin = {
        bin: { ...bin, lots: bin.lots.map((l) => ({ ...l })) },
        sku: { ...state.skus[bin.sku] },
      };
    }
  } else if (selectedEntity?.kind === 'WORKER') {
    const w = state.workers.find((item) => item.id === selectedEntity.id);
    if (w) {
      selectedWorker = {
        ...w,
        activeOrderIds: [...w.activeOrderIds],
        pickQueue: w.pickQueue.map((s) => ({ ...s })),
      };
    }
  }

  return {
    simSeconds: state.simSeconds,
    layoutId: state.layoutId,
    activeScenario: state.activeScenario,
    orderRatePerMin: state.orderRatePerMin,
    metrics: { ...state.metrics },
    wms: { ...state.wms },
    chaos: {
      ...state.chaos,
      delayedDockIds: [...state.chaos.delayedDockIds],
      blockedCells: state.chaos.blockedCells.map((p) => ({ ...p })),
    },
    resilience: { ...state.resilience },
    dlq: state.dlq.slice(0, 15).map((d) => ({ ...d })),
    telemetry: state.telemetry.slice(),
    waveBufferCount: state.waveBufferOrderIds.length,
    isReslotted: state.isReslotted,
    reslotReport: state.reslotReport ? { ...state.reslotReport } : null,
    workers: state.workers.map((w) => ({ ...w })),
    events: state.events.slice(0, 40),
    selectedBin,
    selectedWorker,
    objectives: mission ? evaluateMissionObjectives(state, mission) : [],
    manualPrompts: state.manualPrompts.map((p) => ({ ...p })),
    putawayBufferUnits: state.putawayBufferUnits,
    missionRules: state.missionRules,
    reslotsUsed: state.reslotsUsed,
    supplyDispatchesUsed: state.supplyDispatchesUsed,
    manualRestocksCompleted: state.manualRestocksCompleted,
  };
}

export function PlayPage({
  missionId,
  onGoHome,
  onSelectMission,
  onSwitchToSandbox,
  onMissionComplete,
}: PlayPageProps) {
  const initialBundle = buildInitialState(missionId);
  const simRef = useRef<SimulationState>(initialBundle.state);
  const missionRef = useRef<MissionDefinition | null>(initialBundle.mission);
  const firedEventsRef = useRef<Set<string>>(new Set());

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [overlays, setOverlays] = useState<VisualOverlays>({
    heatmap: false,
    abcSlotting: false,
    pathTrails: true,
  });
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity>(null);
  const [activeTab, setActiveTab] = useState<SidebarTab>('OPERATIONS');
  const [blockAisleMode, setBlockAisleMode] = useState(false);
  const [architectureOpen, setArchitectureOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [latestAlert, setLatestAlert] = useState<string | null>(null);
  const [missionResult, setMissionResult] = useState<MissionResult | null>(null);

  const [missionDemoOpen, setMissionDemoOpen] = useState<boolean>(() => {
    if (missionId !== 1) return false;
    try {
      return window.localStorage.getItem(MISSION_DEMO_STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    if (missionId === 1) {
      try {
        if (window.localStorage.getItem(MISSION_DEMO_STORAGE_KEY) !== '1') {
          return false;
        }
      } catch {
        // Ignore storage restrictions
      }
    }
    try {
      return window.localStorage.getItem(TOUR_STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const handleCloseTour = useCallback(() => {
    setTourOpen(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleCloseMissionDemo = useCallback(() => {
    setMissionDemoOpen(false);
    try {
      window.localStorage.setItem(MISSION_DEMO_STORAGE_KEY, '1');
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    setIsPlaying(true);
  }, []);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const selectedRef = useRef(selectedEntity);
  const resultRef = useRef(missionResult);
  const onCompleteRef = useRef(onMissionComplete);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  selectedRef.current = selectedEntity;
  resultRef.current = missionResult;
  onCompleteRef.current = onMissionComplete;

  const [uiSnapshot, setUiSnapshot] = useState<UiSnapshot>(() =>
    takeUiSnapshot(simRef.current, null, missionRef.current)
  );

  const syncUi = useCallback(() => {
    setUiSnapshot(
      takeUiSnapshot(simRef.current, selectedRef.current, missionRef.current)
    );
  }, []);

  // Reinitialize simulation when switching between missions or Sandbox mode
  useEffect(() => {
    const bundle = buildInitialState(missionId);
    simRef.current = bundle.state;
    missionRef.current = bundle.mission;
    firedEventsRef.current = new Set();
    setSelectedEntity(null);
    selectedRef.current = null;
    setBlockAisleMode(false);
    setMissionResult(null);
    resultRef.current = null;
    setLatestAlert(null);
    setActiveTab('OPERATIONS');
    let showDemo = false;
    if (missionId === 1) {
      try {
        showDemo =
          window.localStorage.getItem(MISSION_DEMO_STORAGE_KEY) !== '1';
      } catch {
        showDemo = false;
      }
    }
    setMissionDemoOpen(showDemo);
    setIsPlaying(!showDemo);
    setOverlays({
      heatmap: missionId === 4 || missionId === 7,
      abcSlotting: false,
      pathTrails: true,
    });
    setUiSnapshot(takeUiSnapshot(bundle.state, null, bundle.mission));
  }, [missionId]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccumulator = 0;
    const FIXED_STEP = 1 / 30;
    let stepAccumulator = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current && !resultRef.current) {
        stepAccumulator += rawDt * speedRef.current;
        let subSteps = 0;
        while (stepAccumulator >= FIXED_STEP && subSteps < 10) {
          stepSimulation(simRef.current, FIXED_STEP);

          const activeMission = missionRef.current;
          if (activeMission) {
            const alert = processMissionTick(
              simRef.current,
              activeMission,
              firedEventsRef.current
            );
            if (alert) {
              setLatestAlert(alert);
            }

            if (simRef.current.simSeconds >= activeMission.durationSec) {
              const graded = gradeMissionResult(simRef.current, activeMission);
              resultRef.current = graded;
              setMissionResult(graded);
              setIsPlaying(false);
              onCompleteRef.current(graded);
              break;
            }
          }

          stepAccumulator -= FIXED_STEP;
          subSteps += 1;
        }

        uiSyncAccumulator += rawDt;
        if (uiSyncAccumulator >= 0.12) {
          uiSyncAccumulator = 0;
          setUiSnapshot(
            takeUiSnapshot(
              simRef.current,
              selectedRef.current,
              missionRef.current
            )
          );
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleReset = useCallback(() => {
    const activeMission = missionRef.current;
    if (activeMission) {
      const { state } = createMissionSimulation(activeMission.id);
      simRef.current = state;
      firedEventsRef.current = new Set();
      setMissionResult(null);
      resultRef.current = null;
      setLatestAlert(null);
      setIsPlaying(true);
    } else {
      simRef.current = applyScenario(
        simRef.current.activeScenario,
        simRef.current.layoutId
      );
    }
    setSelectedEntity(null);
    selectedRef.current = null;
    setBlockAisleMode(false);
    setUiSnapshot(takeUiSnapshot(simRef.current, null, missionRef.current));
  }, []);

  const handleFinishMissionEarly = useCallback(() => {
    const activeMission = missionRef.current;
    if (!activeMission) return;
    const graded = gradeMissionResult(simRef.current, activeMission);
    resultRef.current = graded;
    setMissionResult(graded);
    setIsPlaying(false);
    onCompleteRef.current(graded);
    syncUi();
  }, [syncUi]);

  const handleSelectScenario = useCallback(
    (id: ScenarioId) => {
      if (missionRef.current) {
        onSwitchToSandbox();
      }
      simRef.current = applyScenario(id, simRef.current.layoutId);
      setSelectedEntity(null);
      selectedRef.current = null;
      setBlockAisleMode(false);

      const meta = SCENARIOS.find((s) => s.id === id);
      if (meta) {
        setOverlays((prev) => ({ ...prev, ...meta.recommendedOverlays }));
      }
      if (id === 'CHAOS_DRILL') {
        setActiveTab('CHAOS');
      } else if (id === 'BLACK_FRIDAY') {
        setActiveTab('OPERATIONS');
      }
      setIsPlaying(true);
      setUiSnapshot(takeUiSnapshot(simRef.current, null, null));
    },
    [onSwitchToSandbox]
  );

  const handleChangeLayout = useCallback((layoutId: LayoutId) => {
    simRef.current = switchLayout(layoutId);
    setSelectedEntity(null);
    selectedRef.current = null;
    setBlockAisleMode(false);
    setUiSnapshot(takeUiSnapshot(simRef.current, null, null));
  }, []);

  const handleSelectEntity = useCallback((entity: SelectedEntity) => {
    setSelectedEntity(entity);
    selectedRef.current = entity;
    if (entity) {
      setActiveTab('INSPECTOR');
    }
    setUiSnapshot(
      takeUiSnapshot(simRef.current, entity, missionRef.current)
    );
  }, []);

  const handleToggleOverlay = useCallback((key: keyof VisualOverlays) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleChangeOrderRate = useCallback(
    (rate: number) => {
      setOrderRate(simRef.current, rate);
      syncUi();
    },
    [syncUi]
  );

  const handleChangePickingStrategy = useCallback(
    (strategy: PickingStrategy) => {
      setPickingStrategy(simRef.current, strategy);
      syncUi();
    },
    [syncUi]
  );

  const handleChangeAllocationStrategy = useCallback(
    (strategy: AllocationStrategy) => {
      setAllocationStrategy(simRef.current, strategy);
      syncUi();
    },
    [syncUi]
  );

  const handleChangeRoutingAlgorithm = useCallback(
    (algorithm: RoutingAlgorithm) => {
      setRoutingAlgorithm(simRef.current, algorithm);
      syncUi();
    },
    [syncUi]
  );

  const handleReleaseWave = useCallback(() => {
    releaseWaveNow(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleAutoReslot = useCallback(() => {
    runAutoReslot(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleSimulateDrift = useCallback(() => {
    runSimulateDrift(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleDispatchSupplyTruck = useCallback(() => {
    runDispatchSupplyTruck(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleToggleAisleBlock = useCallback(
    (x: number, y: number) => {
      runToggleAisleBlock(simRef.current, x, y);
      syncUi();
    },
    [syncUi]
  );

  const handleDropRandomHazard = useCallback(() => {
    runDropRandomHazard(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleClearAllHazards = useCallback(() => {
    runClearAllHazards(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleToggleScannerLatency = useCallback(() => {
    toggleScannerLatency(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleToggleGhostStock = useCallback(() => {
    toggleGhostStock(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleTriggerGhostStockNow = useCallback(() => {
    triggerGhostStockNow(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleToggleFlashSale = useCallback(() => {
    toggleFlashSale(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleToggleDockDelay = useCallback(
    (dockId: string) => {
      toggleDockDelay(simRef.current, dockId);
      syncUi();
    },
    [syncUi]
  );

  const handleToggleResilience = useCallback(
    (key: keyof ResilienceConfig) => {
      toggleResilience(simRef.current, key);
      syncUi();
    },
    [syncUi]
  );

  const handleSetAllResilience = useCallback(
    (enabled: boolean) => {
      setAllResilience(simRef.current, enabled);
      syncUi();
    },
    [syncUi]
  );

  const handleRetryDlq = useCallback(() => {
    runRetryDlq(simRef.current);
    syncUi();
  }, [syncUi]);

  const handleExecuteManualAction = useCallback(
    (kind: ManualActionKind, targetId: string) => {
      executeManualAction(simRef.current, kind, targetId);
      syncUi();
    },
    [syncUi]
  );

  const activeMission = missionRef.current;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <TopBar
        isPlaying={isPlaying}
        speed={speed}
        simSeconds={uiSnapshot.simSeconds}
        isCampaignMode={Boolean(activeMission)}
        activeScenario={uiSnapshot.activeScenario}
        onGoHome={onGoHome}
        onSelectScenario={handleSelectScenario}
        onSwitchToSandbox={onSwitchToSandbox}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onReset={handleReset}
        onChangeSpeed={setSpeed}
        onOpenGuide={() => setGuideOpen(true)}
        onStartTour={() => {
          setGuideOpen(false);
          setArchitectureOpen(false);
          setTourOpen(true);
        }}
        onOpenArchitecture={() => setArchitectureOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 p-3 sm:p-4 lg:p-5">
        {activeMission && (
          <MissionHudBar
            mission={activeMission}
            remainingSec={Math.max(
              0,
              activeMission.durationSec - uiSnapshot.simSeconds
            )}
            objectives={uiSnapshot.objectives}
            latestAlert={latestAlert}
            manualPrompts={uiSnapshot.manualPrompts}
            putawayBufferUnits={uiSnapshot.putawayBufferUnits}
            manualRestocksCompleted={uiSnapshot.manualRestocksCompleted}
            onExecuteManualAction={handleExecuteManualAction}
            onFinishEarly={handleFinishMissionEarly}
            onOpenDemo={
              activeMission.id === 1
                ? () => {
                    setIsPlaying(false);
                    setMissionDemoOpen(true);
                  }
                : undefined
            }
          />
        )}

        <KpiStrip
          metrics={uiSnapshot.metrics}
          routingAlgorithm={uiSnapshot.wms.routingAlgorithm}
          telemetry={uiSnapshot.telemetry}
        />

        <div className="flex flex-1 flex-col gap-3 xl:flex-row">
          <WarehouseCanvas
            simRef={simRef}
            overlays={overlays}
            onToggleOverlay={handleToggleOverlay}
            selectedEntity={selectedEntity}
            onSelectEntity={handleSelectEntity}
            blockAisleMode={blockAisleMode}
            isCampaignMode={Boolean(activeMission)}
            onToggleBlockAisleMode={() => setBlockAisleMode((b) => !b)}
            onToggleAisleBlock={handleToggleAisleBlock}
            onExecuteManualAction={handleExecuteManualAction}
          />

          <ControlSidebar
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            activeScenario={uiSnapshot.activeScenario}
            layoutId={uiSnapshot.layoutId}
            isCampaignMode={Boolean(activeMission)}
            missionRules={uiSnapshot.missionRules}
            reslotsUsed={uiSnapshot.reslotsUsed}
            supplyDispatchesUsed={uiSnapshot.supplyDispatchesUsed}
            onChangeLayout={handleChangeLayout}
            onDispatchSupplyTruck={handleDispatchSupplyTruck}
            metrics={uiSnapshot.metrics}
            orderRatePerMin={uiSnapshot.orderRatePerMin}
            onChangeOrderRate={handleChangeOrderRate}
            wms={uiSnapshot.wms}
            waveBufferCount={uiSnapshot.waveBufferCount}
            onChangePickingStrategy={handleChangePickingStrategy}
            onChangeAllocationStrategy={handleChangeAllocationStrategy}
            onChangeRoutingAlgorithm={handleChangeRoutingAlgorithm}
            onReleaseWave={handleReleaseWave}
            isReslotted={uiSnapshot.isReslotted}
            reslotReport={uiSnapshot.reslotReport}
            onAutoReslot={handleAutoReslot}
            onSimulateDrift={handleSimulateDrift}
            chaos={uiSnapshot.chaos}
            resilience={uiSnapshot.resilience}
            dlq={uiSnapshot.dlq}
            blockAisleMode={blockAisleMode}
            onToggleBlockAisleMode={() => setBlockAisleMode((b) => !b)}
            onDropRandomHazard={handleDropRandomHazard}
            onClearAllHazards={handleClearAllHazards}
            onToggleScannerLatency={handleToggleScannerLatency}
            onToggleGhostStock={handleToggleGhostStock}
            onTriggerGhostStockNow={handleTriggerGhostStockNow}
            onToggleFlashSale={handleToggleFlashSale}
            onToggleDockDelay={handleToggleDockDelay}
            onToggleResilience={handleToggleResilience}
            onSetAllResilience={handleSetAllResilience}
            onRetryDlq={handleRetryDlq}
            workers={uiSnapshot.workers}
            selectedEntity={selectedEntity}
            selectedBin={uiSnapshot.selectedBin}
            selectedWorker={uiSnapshot.selectedWorker}
            onSelectEntity={handleSelectEntity}
          />
        </div>

        <EventStreamBar
          events={uiSnapshot.events}
          dlqPending={uiSnapshot.metrics.dlqPending}
          dlqRecovered={uiSnapshot.metrics.dlqRecovered}
          activeExceptions={uiSnapshot.metrics.activeExceptions}
        />
      </main>

      <OperationalGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onLaunchScenario={handleSelectScenario}
      />

      <ArchitectureModal
        open={architectureOpen}
        onClose={() => setArchitectureOpen(false)}
      />

      <MissionDebriefModal
        result={missionResult}
        onReplay={handleReset}
        onNextMission={onSelectMission}
        onGoHome={onGoHome}
      />

      <MissionDemoModal
        open={missionDemoOpen}
        onComplete={handleCloseMissionDemo}
        onSkip={handleCloseMissionDemo}
      />

      <OnboardingTour open={tourOpen} onClose={handleCloseTour} />
    </div>
  );
}
