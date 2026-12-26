import {
  ChevronDown,
  PanelRightClose,
  PanelRightOpen,
  Sliders,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import {
  createPracticeSimulation,
  isPracticeStepComplete,
  PRACTICE_STEPS,
  preparePracticeStep,
} from '../engine/practice';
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
  setSandboxOperationMode,
  stepSimulation,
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
  SandboxOperationMode,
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
import {
  loadSoundEnabled,
  playUiTone,
  saveSoundEnabled,
} from '../utils/sound';
import { ControlSidebar, type SidebarTab } from './ControlSidebar';
import { KpiStrip } from './KpiStrip';
import { LeftHudDrawer } from './LeftHudDrawer';
import { MissionDebriefModal } from './MissionDebriefModal';
import { MissionHudBar } from './MissionHudBar';
import { OnboardingTour } from './OnboardingTour';
import { PracticeCoachBar, PracticeCompleteModal } from './PracticeCoachBar';
import { PracticeSpotlightOverlay } from './PracticeSpotlightOverlay';
import { TopBar, type SimSpeed } from './TopBar';
import {
  WarehouseCanvas,
  type CanvasLocatePing,
  type CanvasSafeInsets,
} from './WarehouseCanvas';

const ArchitectureModal = lazy(() =>
  import('./ArchitectureModal').then((m) => ({ default: m.ArchitectureModal }))
);
const MissionDemoModal = lazy(() =>
  import('./MissionDemoModal').then((m) => ({ default: m.MissionDemoModal }))
);
const OperationalGuideModal = lazy(() =>
  import('./OperationalGuideModal').then((m) => ({
    default: m.OperationalGuideModal,
  }))
);

interface PlayPageProps {
  missionId: number | null;
  practiceMode?: boolean;
  onGoHome: () => void;
  onSelectMission: (missionId: number) => void;
  onSwitchToSandbox: () => void;
  onOpenCompareMode?: () => void;
  onOpenManual?: () => void;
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

function buildInitialState(
  missionId: number | null,
  practiceMode = false
): {
  state: SimulationState;
  mission: MissionDefinition | null;
} {
  if (practiceMode) {
    return { state: createPracticeSimulation(), mission: null };
  }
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
  practiceMode = false,
  onGoHome,
  onSelectMission,
  onSwitchToSandbox,
  onOpenCompareMode,
  onOpenManual,
  onMissionComplete,
}: PlayPageProps) {
  const initialBundle = buildInitialState(missionId, practiceMode);
  const simRef = useRef<SimulationState>(initialBundle.state);
  const missionRef = useRef<MissionDefinition | null>(initialBundle.mission);
  const firedEventsRef = useRef<Set<string>>(new Set());

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [overlays, setOverlays] = useState<VisualOverlays>({
    heatmap: false,
    abcSlotting: false,
    pathTrails: true,
    conveyors: true,
  });
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity>(null);
  const [activeTab, setActiveTab] = useState<SidebarTab>('OPERATIONS');
  const [topHudOpen, setTopHudOpen] = useState(true);
  const [topHudHeight, setTopHudHeight] = useState<number>(() =>
    missionId !== null ? 114 : 60
  );
  const topHudContentRef = useRef<HTMLDivElement | null>(null);
  const [leftHudOpen, setLeftHudOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [rightHudOpen, setRightHudOpen] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? practiceMode || window.innerWidth >= 1024
      : true
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSoundEnabled()
  );
  const [locatePing, setLocatePing] = useState<CanvasLocatePing | null>(null);
  const [resetViewSignal, setResetViewSignal] = useState(0);
  const [sandboxMode, setSandboxMode] =
    useState<SandboxOperationMode>('AUTOPILOT');
  const sandboxModeRef = useRef<SandboxOperationMode>(sandboxMode);
  sandboxModeRef.current = sandboxMode;
  const [blockAisleMode, setBlockAisleMode] = useState(false);
  const [architectureOpen, setArchitectureOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [latestAlert, setLatestAlert] = useState<string | null>(null);
  const [missionResult, setMissionResult] = useState<MissionResult | null>(null);
  const [practiceStep, setPracticeStep] = useState(0);

  const [missionDemoOpen, setMissionDemoOpen] = useState<boolean>(() => {
    if (practiceMode || missionId !== 1) return false;
    try {
      return window.localStorage.getItem(MISSION_DEMO_STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    if (practiceMode) return false;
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
  const practiceModeRef = useRef(practiceMode);
  const practiceStepRef = useRef(practiceStep);
  const soundEnabledRef = useRef(soundEnabled);
  const modalOpenRef = useRef(false);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  selectedRef.current = selectedEntity;
  resultRef.current = missionResult;
  onCompleteRef.current = onMissionComplete;
  practiceModeRef.current = practiceMode;
  practiceStepRef.current = practiceStep;
  soundEnabledRef.current = soundEnabled;
  modalOpenRef.current = Boolean(
    guideOpen || architectureOpen || missionDemoOpen || tourOpen || missionResult
  );

  const advancePracticeIfReady = useCallback(() => {
    if (!practiceModeRef.current) return;
    const step = practiceStepRef.current;
    if (step >= PRACTICE_STEPS.length) return;
    if (isPracticeStepComplete(simRef.current, step)) {
      const next = step + 1;
      practiceStepRef.current = next;
      setPracticeStep(next);
      playUiTone(
        next >= PRACTICE_STEPS.length ? 'success' : 'step',
        soundEnabledRef.current
      );
      if (next < PRACTICE_STEPS.length) {
        preparePracticeStep(simRef.current, next);
      }
    }
  }, []);

  const [uiSnapshot, setUiSnapshot] = useState<UiSnapshot>(() =>
    takeUiSnapshot(simRef.current, null, missionRef.current)
  );

  const syncUi = useCallback(() => {
    advancePracticeIfReady();
    setUiSnapshot(
      takeUiSnapshot(simRef.current, selectedRef.current, missionRef.current)
    );
  }, [advancePracticeIfReady]);

  // Reinitialize simulation when switching between missions, Practice, or Sandbox mode
  useEffect(() => {
    const bundle = buildInitialState(missionId, practiceMode);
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
    setPracticeStep(0);
    practiceStepRef.current = 0;
    if (practiceMode) {
      preparePracticeStep(bundle.state, 0);
      setTopHudOpen(true);
      setRightHudOpen(true);
      setTourOpen(false);
    }
    let showDemo = false;
    if (!practiceMode && missionId === 1) {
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
      conveyors: true,
    });
    setUiSnapshot(takeUiSnapshot(bundle.state, null, bundle.mission));
  }, [missionId, practiceMode]);

  useEffect(() => {
    if (!practiceMode) return;
    const step = PRACTICE_STEPS[practiceStep];
    if (!step) return;
    if (step.hudTarget === 'TOP_HUD') {
      setTopHudOpen(true);
    } else if (step.hudTarget === 'LEFT_HUD') {
      setLeftHudOpen(true);
      setTopHudOpen(true);
    } else if (
      step.hudTarget === 'RIGHT_HUD' ||
      step.hudTarget === 'RESLOT' ||
      step.hudTarget === 'PICKING_BATCH'
    ) {
      setRightHudOpen(true);
      setActiveTab('OPERATIONS');
    } else if (step.hudTarget === 'INSPECT') {
      setRightHudOpen(true);
    }
  }, [practiceMode, practiceStep]);

  useEffect(() => {
    const el = topHudContentRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      if (h > 0) setTopHudHeight(h);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => measure());
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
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
          const activeMission = missionRef.current;
          const isLastSubStep =
            stepAccumulator - FIXED_STEP < FIXED_STEP || subSteps === 9;
          const finishesThisStep = Boolean(
            activeMission &&
              simRef.current.simSeconds + FIXED_STEP >= activeMission.durationSec
          );
          stepSimulation(simRef.current, FIXED_STEP, {
            skipMetrics: !isLastSubStep && !finishesThisStep,
          });

          if (activeMission) {
            const alert = processMissionTick(
              simRef.current,
              activeMission,
              firedEventsRef.current
            );
            if (alert) {
              setLatestAlert(alert);
              playUiTone('alert', soundEnabledRef.current);
            }

            if (simRef.current.simSeconds >= activeMission.durationSec) {
              const graded = gradeMissionResult(simRef.current, activeMission);
              resultRef.current = graded;
              setMissionResult(graded);
              setIsPlaying(false);
              playUiTone(
                graded.passed ? 'success' : 'alert',
                soundEnabledRef.current
              );
              onCompleteRef.current(graded);
              break;
            }
          }

          stepAccumulator -= FIXED_STEP;
          subSteps += 1;
        }

        uiSyncAccumulator += rawDt;
        if (uiSyncAccumulator >= 0.25) {
          uiSyncAccumulator = 0;
          advancePracticeIfReady();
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
        simRef.current.layoutId,
        { manualOperations: sandboxModeRef.current === 'MANUAL' }
      );
    }
    setSelectedEntity(null);
    selectedRef.current = null;
    setBlockAisleMode(false);
    setUiSnapshot(takeUiSnapshot(simRef.current, null, missionRef.current));
  }, []);

  const handleReplayPractice = useCallback(() => {
    const sim = createPracticeSimulation();
    simRef.current = sim;
    preparePracticeStep(sim, 0);
    setPracticeStep(0);
    practiceStepRef.current = 0;
    setActiveTab('OPERATIONS');
    setTopHudOpen(true);
    setRightHudOpen(true);
    setIsPlaying(true);
    setUiSnapshot(takeUiSnapshot(sim, null, null));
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
      simRef.current = applyScenario(id, simRef.current.layoutId, {
        manualOperations: sandboxModeRef.current === 'MANUAL',
      });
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
    const isManual = sandboxModeRef.current === 'MANUAL';
    simRef.current = createInitialSimulation(layoutId, {
      manualOperations: isManual,
      seedRestockOpportunities: isManual,
    });
    setSelectedEntity(null);
    selectedRef.current = null;
    setBlockAisleMode(false);
    setUiSnapshot(takeUiSnapshot(simRef.current, null, null));
  }, []);

  const handleChangeSandboxMode = useCallback(
    (mode: SandboxOperationMode) => {
      setSandboxMode(mode);
      sandboxModeRef.current = mode;
      setSandboxOperationMode(simRef.current, mode);
      syncUi();
    },
    [syncUi]
  );

  const handleSelectEntity = useCallback((entity: SelectedEntity) => {
    setSelectedEntity(entity);
    selectedRef.current = entity;
    if (entity) {
      setActiveTab('INSPECTOR');
      setRightHudOpen(true);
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
      const ok = executeManualAction(simRef.current, kind, targetId);
      if (ok) {
        playUiTone('action', soundEnabledRef.current);
      }
      syncUi();
    },
    [syncUi]
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      if (next) playUiTone('action', true);
      return next;
    });
  }, []);

  const handleLocatePrompt = useCallback((prompt: ManualActionPrompt) => {
    const color =
      prompt.severity === 'rose'
        ? '#E11D48'
        : prompt.severity === 'indigo'
          ? '#4F46E5'
          : prompt.severity === 'emerald'
            ? '#059669'
            : '#D97706';
    setLocatePing({
      x: prompt.x,
      y: prompt.y,
      color,
      triggeredAt: performance.now(),
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        setSelectedEntity(null);
        selectedRef.current = null;
        setBlockAisleMode(false);
        return;
      }

      if (modalOpenRef.current) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === '1') {
        setSpeed(1);
      } else if (e.key === '2') {
        setSpeed(2);
      } else if (e.key === '3') {
        setSpeed(5);
      } else if (e.key === '[') {
        setLeftHudOpen((v) => !v);
      } else if (e.key === ']') {
        setRightHudOpen((v) => !v);
      } else if (e.key === 't' || e.key === 'T') {
        setTopHudOpen((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        setResetViewSignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePracticeNext = useCallback(() => {
    if (!practiceModeRef.current) return;
    const next = Math.min(PRACTICE_STEPS.length, practiceStepRef.current + 1);
    practiceStepRef.current = next;
    setPracticeStep(next);
    playUiTone(
      next >= PRACTICE_STEPS.length ? 'success' : 'step',
      soundEnabledRef.current
    );
    if (next < PRACTICE_STEPS.length) {
      preparePracticeStep(simRef.current, next);
    }
    setUiSnapshot(
      takeUiSnapshot(simRef.current, selectedRef.current, missionRef.current)
    );
  }, []);

  const handlePracticePrev = useCallback(() => {
    if (!practiceModeRef.current) return;
    const prev = Math.max(0, practiceStepRef.current - 1);
    practiceStepRef.current = prev;
    setPracticeStep(prev);
    preparePracticeStep(simRef.current, prev);
    setUiSnapshot(
      takeUiSnapshot(simRef.current, selectedRef.current, missionRef.current)
    );
  }, []);

  const handleEnsureTourTargetVisible = useCallback((target: string) => {
    if (target === 'kpis') {
      setTopHudOpen(true);
    } else if (target === 'sidebar') {
      setRightHudOpen(true);
    }
  }, []);

  const safeInsets = useMemo<CanvasSafeInsets>(
    () => ({
      top: topHudOpen ? topHudHeight + 18 : 44,
      left: leftHudOpen ? 256 : 16,
      right: rightHudOpen ? 304 : 16,
      bottom: 48,
    }),
    [topHudOpen, topHudHeight, leftHudOpen, rightHudOpen]
  );

  const handleTogglePlay = useCallback(() => setIsPlaying((p) => !p), []);
  const handleToggleTopHud = useCallback(() => setTopHudOpen((v) => !v), []);
  const handleToggleLeftHud = useCallback(() => setLeftHudOpen((v) => !v), []);
  const handleToggleBlockAisleMode = useCallback(() => setBlockAisleMode((b) => !b), []);
  const handleOpenGuide = useCallback(() => setGuideOpen(true), []);
  const handleOpenArchitecture = useCallback(() => setArchitectureOpen(true), []);
  const handleStartTour = useCallback(() => {
    setGuideOpen(false);
    setArchitectureOpen(false);
    setTourOpen(true);
  }, []);

  const handleToggleAisleBlockCallback = useCallback(
    (x: number, y: number) => handleToggleAisleBlock(x, y),
    [handleToggleAisleBlock]
  );

  const activeMission = missionRef.current;
  const currentPracticeStep = practiceMode
    ? PRACTICE_STEPS[practiceStep] ?? null
    : null;
  const practiceHighlightKind: ManualActionKind | null =
    currentPracticeStep?.canvasAction ?? null;

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
      <TopBar
        isPlaying={isPlaying}
        speed={speed}
        simSeconds={uiSnapshot.simSeconds}
        isCampaignMode={Boolean(activeMission)}
        isPracticeMode={practiceMode}
        activeScenario={uiSnapshot.activeScenario}
        onGoHome={onGoHome}
        onSelectScenario={handleSelectScenario}
        onSwitchToSandbox={onSwitchToSandbox}
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        onChangeSpeed={setSpeed}
        onOpenGuide={handleOpenGuide}
        onStartTour={handleStartTour}
        onOpenArchitecture={handleOpenArchitecture}
        topHudOpen={topHudOpen}
        onToggleTopHud={handleToggleTopHud}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        sandboxMode={sandboxMode}
        onChangeSandboxMode={handleChangeSandboxMode}
        onOpenCompareMode={onOpenCompareMode}
      />

      {/* Fixed Full-Viewport Control Tower Canvas + Collapsible Floating HUDs */}
      <div className="relative flex-1 overflow-hidden">
        {/* Background Layer: Fixed Full-Bleed Floorplan */}
        <div className="absolute inset-0 z-0">
          <WarehouseCanvas
            simRef={simRef}
            overlays={overlays}
            selectedEntity={selectedEntity}
            onSelectEntity={handleSelectEntity}
            blockAisleMode={blockAisleMode}
            safeInsets={safeInsets}
            onToggleAisleBlock={handleToggleAisleBlockCallback}
            onExecuteManualAction={handleExecuteManualAction}
            practiceHighlightKind={practiceHighlightKind}
            locatePing={locatePing}
            resetViewSignal={resetViewSignal}
            isPlaying={isPlaying}
          />
        </div>

        {/* Top HUD (GPU transform slide, zero height reflow) */}
        <div
          className={`pointer-events-none absolute top-2 right-2.5 left-2.5 z-20 will-change-transform transition-all duration-250 ease-out ${
            topHudOpen
              ? 'translate-y-0 opacity-100'
              : '-translate-y-[115%] opacity-0'
          }`}
        >
          <div
            ref={topHudContentRef}
            className={`mx-auto w-full max-w-[1440px] space-y-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-md ${
              topHudOpen ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            {practiceMode && (
              <PracticeCoachBar
                stepIndex={practiceStep}
                hasInspectedEntity={selectedEntity !== null}
                onNextStep={handlePracticeNext}
                onPrevStep={handlePracticePrev}
                onSkipToMission1={() => onSelectMission(1)}
              />
            )}

            {activeMission && (
              <MissionHudBar
                compact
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

            <div
              data-practice="top-hud-kpis"
              className={
                currentPracticeStep?.hudTarget === 'TOP_HUD'
                  ? 'rounded-lg bg-indigo-50/40 p-1 ring-2 ring-indigo-500 transition-all'
                  : 'transition-all'
              }
            >
              {currentPracticeStep?.hudTarget === 'TOP_HUD' && (
                <div className="mb-1 flex items-center justify-between px-1 font-mono text-[9.5px] font-bold tracking-wide text-indigo-700 uppercase">
                  <span>Top HUD · Live Warehouse Scoreboard</span>
                  <span>5 Real-Time KPIs</span>
                </div>
              )}
              <KpiStrip
                compact
                metrics={uiSnapshot.metrics}
                routingAlgorithm={uiSnapshot.wms.routingAlgorithm}
                telemetry={uiSnapshot.telemetry}
                dispatchReadyCount={
                  uiSnapshot.manualPrompts.filter(
                    (p) => p.kind === 'DISPATCH_TRUCK'
                  ).length
                }
              />
            </div>
          </div>
        </div>

        {/* Retrieve Top HUD Pill when collapsed */}
        <div
          className={`pointer-events-none absolute top-2 left-1/2 z-20 -translate-x-1/2 will-change-transform transition-all duration-250 ease-out ${
            topHudOpen ? '-translate-y-4 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setTopHudOpen(true)}
            title="Retrieve Top Telemetry HUD"
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-md transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 ${
              topHudOpen ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <ChevronDown className="h-3.5 w-3.5 text-blue-600" />
            <span>Show Telemetry HUD</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.2 font-mono text-[10px] text-slate-600 tabular-nums">
              SLA {uiSnapshot.metrics.slaCompliancePct.toFixed(0)}% ·{' '}
              {uiSnapshot.metrics.uph} UPH
            </span>
          </button>
        </div>

        {/* Left & Right HUD Side Drawers */}
        <div
          className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-20 flex items-stretch justify-between transition-[top] duration-250 ease-out"
          style={{ top: topHudOpen ? topHudHeight + 14 : 40 }}
        >
          <LeftHudDrawer
            open={leftHudOpen}
            onToggle={handleToggleLeftHud}
            overlays={overlays}
            onToggleOverlay={handleToggleOverlay}
            blockAisleMode={blockAisleMode}
            onToggleBlockAisleMode={handleToggleBlockAisleMode}
            isCampaignMode={Boolean(activeMission)}
            metrics={uiSnapshot.metrics}
            manualPrompts={uiSnapshot.manualPrompts}
            events={uiSnapshot.events}
            onLocatePrompt={handleLocatePrompt}
            practiceHighlighted={currentPracticeStep?.hudTarget === 'LEFT_HUD'}
            isAutopilot={
              !activeMission && !practiceMode && sandboxMode === 'AUTOPILOT'
            }
          />

          {/* Right Collapsible HUD (fixed w-72, GPU transform-only slide) */}
          <div className="relative flex h-full shrink-0 items-start">
            {/* Retrieve Right HUD Tab */}
            <div
              className={`absolute top-0 right-0 will-change-transform transition-all duration-250 ease-out ${
                rightHudOpen
                  ? 'pointer-events-none translate-x-4 opacity-0'
                  : 'pointer-events-auto translate-x-0 opacity-100'
              }`}
            >
              <button
                type="button"
                onClick={() => setRightHudOpen(true)}
                title="Retrieve Operations & Chaos HUD"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <Sliders className="h-3.5 w-3.5 text-blue-600" />
                <span>Controls</span>
                <PanelRightOpen className="h-3.5 w-3.5 text-slate-500" />
              </button>
            </div>

            {/* Expanded Right HUD Panel */}
            <div
              data-practice="right-hud"
              className={`flex h-full w-72 flex-col overflow-hidden rounded-xl border bg-white shadow-md will-change-transform transition-all duration-250 ease-out ${
                currentPracticeStep?.hudTarget === 'RIGHT_HUD'
                  ? 'border-indigo-500 ring-2 ring-indigo-400/70'
                  : currentPracticeStep?.hudTarget === 'INSPECT' &&
                      selectedEntity !== null
                    ? 'border-emerald-500 ring-2 ring-emerald-400/70'
                    : 'border-slate-200'
              } ${
                rightHudOpen
                  ? 'pointer-events-auto translate-x-0 opacity-100'
                  : 'pointer-events-none translate-x-[112%] opacity-0'
              }`}
            >
              {currentPracticeStep?.hudTarget === 'RIGHT_HUD' && (
                <div className="shrink-0 bg-indigo-600 px-2.5 py-1 text-center font-mono text-[9.5px] font-bold tracking-wide text-white uppercase">
                  Right HUD · Ops, Chaos &amp; Inspect
                </div>
              )}
              {currentPracticeStep?.hudTarget === 'INSPECT' &&
                selectedEntity !== null && (
                  <div className="shrink-0 bg-emerald-600 px-2.5 py-1 text-center font-mono text-[9.5px] font-bold tracking-wide text-white uppercase">
                    Inspector Active · Live Details
                  </div>
                )}
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => setRightHudOpen(false)}
                  title="Collapse Operations & Chaos HUD"
                  className="rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <PanelRightClose className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-semibold tracking-tight text-slate-800">
                  Operations &amp; Chaos
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-2">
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
                  highlightReslot={currentPracticeStep?.hudTarget === 'RESLOT'}
                  highlightBatchPicking={
                    currentPracticeStep?.hudTarget === 'PICKING_BATCH'
                  }
                  onAutoReslot={handleAutoReslot}
                  onSimulateDrift={handleSimulateDrift}
                  chaos={uiSnapshot.chaos}
                  resilience={uiSnapshot.resilience}
                  dlq={uiSnapshot.dlq}
                  blockAisleMode={blockAisleMode}
                  onToggleBlockAisleMode={handleToggleBlockAisleMode}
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
            </div>
          </div>
        </div>
      </div>

      {guideOpen && (
        <Suspense fallback={null}>
          <OperationalGuideModal
            open={guideOpen}
            onClose={() => setGuideOpen(false)}
            onLaunchScenario={handleSelectScenario}
            onLaunchMission={(mId) => {
              setGuideOpen(false);
              onSelectMission(mId);
            }}
            onOpenManual={
              onOpenManual
                ? () => {
                    setGuideOpen(false);
                    onOpenManual();
                  }
                : undefined
            }
          />
        </Suspense>
      )}

      {architectureOpen && (
        <Suspense fallback={null}>
          <ArchitectureModal
            open={architectureOpen}
            onClose={() => setArchitectureOpen(false)}
          />
        </Suspense>
      )}

      <MissionDebriefModal
        result={missionResult}
        onReplay={handleReset}
        onNextMission={onSelectMission}
        onGoHome={onGoHome}
      />

      {missionDemoOpen && (
        <Suspense fallback={null}>
          <MissionDemoModal
            open={missionDemoOpen}
            onComplete={handleCloseMissionDemo}
            onSkip={handleCloseMissionDemo}
          />
        </Suspense>
      )}

      <OnboardingTour
        open={tourOpen}
        onClose={handleCloseTour}
        onEnsureTargetVisible={handleEnsureTourTargetVisible}
      />

      <PracticeSpotlightOverlay
        open={Boolean(practiceMode && practiceStep < PRACTICE_STEPS.length)}
        stepIndex={practiceStep}
        hasInspectedEntity={selectedEntity !== null}
        leftHudOpen={leftHudOpen}
        rightHudOpen={rightHudOpen}
        topHudBottom={topHudOpen ? topHudHeight + 56 : 56}
        onNextStep={handlePracticeNext}
        onPrevStep={handlePracticePrev}
        onSkipToMission1={() => onSelectMission(1)}
      />

      <PracticeCompleteModal
        open={Boolean(practiceMode && practiceStep >= PRACTICE_STEPS.length)}
        onStartMission1={() => onSelectMission(1)}
        onReplayPractice={handleReplayPractice}
        onGoHome={onGoHome}
      />
    </div>
  );
}
