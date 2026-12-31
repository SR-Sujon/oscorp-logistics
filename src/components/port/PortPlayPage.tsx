import { PanelRightOpen } from 'lucide-react';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createPortMissionSimulation,
  evaluatePortMissionObjectives,
  gradePortMissionResult,
  PORT_MISSIONS,
  processPortMissionTick,
  type PortMissionDefinition,
  type PortMissionResult,
  type PortObjectiveStatus,
} from '../../engine/port/missions';
import { applyPortScenario } from '../../engine/port/scenarios';
import {
  callNextVesselNow,
  createInitialPortSimulation,
  dispatchRailNow,
  executePortManualAction,
  rebuildManualPrompts,
  recomputePortMetrics,
  runPortYardGrooming,
  runPortYardScramble,
  runRetryPortDlq,
  setAllPortResilience,
  setCraneDispatchStrategy,
  setPortArrivalRate,
  setPortSandboxMode,
  setStackingStrategy,
  setTractorPoolingMode,
  stepPortSimulation,
  toggleCustomsEdiOutage,
  toggleDrayageSurge,
  toggleHighWind,
  togglePortResilience,
  toggleReeferPowerOutage,
  triggerStsCraneFault,
} from '../../engine/port/simulation';
import type {
  CraneDispatchStrategy,
  PortChaosConfig,
  PortDlqEntry,
  PortEvent,
  PortLayoutId,
  PortManualActionKind,
  PortManualPrompt,
  PortMetricsSnapshot,
  PortMissionRules,
  PortResilienceConfig,
  PortSandboxMode,
  PortScenarioId,
  PortSelectedEntity,
  PortSimulationState,
  PortTelemetryPoint,
  PortVisualOverlays,
  StackingStrategy,
  StsCrane,
  TractorPoolingMode,
  Vessel,
  YardGroomReport,
  YardStack,
  YardTractor,
} from '../../engine/port/types';
import { portTerminalAudio } from '../../utils/portAudio';
import { loadSoundEnabled, playUiTone, saveSoundEnabled } from '../../utils/sound';
import { PortCanvas, type PortLocatePing } from './PortCanvas';
import { PortControlSidebar, type PortSidebarTab } from './PortControlSidebar';
import { PortKpiStrip } from './PortKpiStrip';
import { PortLeftHudDrawer } from './PortLeftHudDrawer';
import {
  PortMissionDebriefModal,
  PortMissionHudBar,
} from './PortMissionHudBar';
import { PortTopBar, type PortSimSpeed } from './PortTopBar';

const PortOperationalGuideModal = lazy(() =>
  import('./PortOperationalGuideModal').then((m) => ({
    default: m.PortOperationalGuideModal,
  }))
);

interface PortPlayPageProps {
  missionId: number | null;
  onGoHome: () => void;
  onSwitchToWarehouse: () => void;
  onSelectMission: (missionId: number) => void;
  onSwitchToSandbox: () => void;
  onOpenCompare: () => void;
  onOpenManual?: () => void;
  onMissionComplete: (result: PortMissionResult) => void;
}

interface PortUiSnapshot {
  simSeconds: number;
  layoutId: PortLayoutId;
  hasRail: boolean;
  activeScenario: PortScenarioId;
  arrivalRatePerMin: number;
  tos: {
    stackingStrategy: StackingStrategy;
    craneDispatch: CraneDispatchStrategy;
    tractorPooling: TractorPoolingMode;
  };
  chaos: PortChaosConfig;
  resilience: PortResilienceConfig;
  dlq: PortDlqEntry[];
  telemetry: PortTelemetryPoint[];
  metrics: PortMetricsSnapshot;
  events: PortEvent[];
  manualPrompts: PortManualPrompt[];
  groomingsUsed: number;
  lastGroomReport: YardGroomReport | null;
  missionRules: PortMissionRules | null;
  objectives: PortObjectiveStatus[];
  selectedStack: YardStack | null;
  selectedVessel: Vessel | null;
  selectedCrane: StsCrane | null;
  selectedTractor: YardTractor | null;
}

function buildInitial(missionId: number | null): {
  state: PortSimulationState;
  mission: PortMissionDefinition | null;
} {
  if (missionId !== null) {
    return createPortMissionSimulation(missionId);
  }
  return { state: createInitialPortSimulation('INTERMODAL_GATEWAY'), mission: null };
}

function takeSnapshot(
  state: PortSimulationState,
  selected: PortSelectedEntity,
  mission: PortMissionDefinition | null,
  includeEvents = true,
  includeDlq = true
): PortUiSnapshot {
  return {
    simSeconds: state.simSeconds,
    layoutId: state.layoutId,
    hasRail: state.hasRail,
    activeScenario: state.activeScenario,
    arrivalRatePerMin: state.truckArrivalRatePerMin,
    tos: { ...state.tos },
    chaos: { ...state.chaos, faultedCraneIds: [...state.chaos.faultedCraneIds] },
    resilience: { ...state.resilience },
    dlq: includeDlq ? state.dlq.slice(0, 12).map((d) => ({ ...d })) : [],
    telemetry: state.telemetry.slice(),
    metrics: { ...state.metrics },
    events: includeEvents ? state.events.slice(0, 35) : [],
    manualPrompts: state.manualPrompts.map((p) => ({ ...p })),
    groomingsUsed: state.groomingsUsed,
    lastGroomReport: state.lastGroomReport ? { ...state.lastGroomReport } : null,
    missionRules: state.missionRules,
    objectives: mission ? evaluatePortMissionObjectives(state, mission) : [],
    selectedStack:
      selected?.kind === 'STACK' && state.yardStacks[selected.id]
        ? {
            ...state.yardStacks[selected.id],
            tiers: state.yardStacks[selected.id].tiers.map((c) => ({ ...c })),
          }
        : null,
    selectedVessel:
      selected?.kind === 'VESSEL'
        ? state.vessels.find((v) => v.id === selected.id) ?? null
        : null,
    selectedCrane:
      selected?.kind === 'CRANE'
        ? state.stsCranes.find((c) => c.id === selected.id) ?? null
        : null,
    selectedTractor:
      selected?.kind === 'TRACTOR'
        ? state.tractors.find((t) => t.id === selected.id) ?? null
        : null,
  };
}

export function PortPlayPage({
  missionId,
  onGoHome,
  onSwitchToWarehouse,
  onSelectMission,
  onSwitchToSandbox,
  onOpenCompare,
  onOpenManual,
  onMissionComplete,
}: PortPlayPageProps) {
  const initial = buildInitial(missionId);
  const simRef = useRef<PortSimulationState>(initial.state);
  const missionRef = useRef<PortMissionDefinition | null>(initial.mission);
  const firedEventsRef = useRef<Set<string>>(new Set());

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<PortSimSpeed>(1);
  const [sandboxMode, setSandboxMode] = useState<PortSandboxMode>('AUTOPILOT');
  const [overlays, setOverlays] = useState<PortVisualOverlays>({
    stackHeatmap: false,
    rehandleRisk: true,
    itvTrails: true,
    reeferCustoms: true,
  });
  const [selectedEntity, setSelectedEntity] = useState<PortSelectedEntity>(null);
  const [activeTab, setActiveTab] = useState<PortSidebarTab>('TOS');
  const [topHudOpen, setTopHudOpen] = useState(true);
  const [leftHudOpen, setLeftHudOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [rightHudOpen, setRightHudOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [soundEnabled, setSoundEnabled] = useState(() => loadSoundEnabled());
  const [guideOpen, setGuideOpen] = useState(false);
  const [locatePing, setLocatePing] = useState<PortLocatePing | null>(null);
  const [resetViewSignal, setResetViewSignal] = useState(0);
  const [latestAlert, setLatestAlert] = useState<string | null>(null);
  const [missionResult, setMissionResult] = useState<PortMissionResult | null>(null);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const selectedRef = useRef(selectedEntity);
  const resultRef = useRef(missionResult);
  const soundRef = useRef(soundEnabled);
  const onCompleteRef = useRef(onMissionComplete);
  const leftHudOpenRef = useRef(leftHudOpen);
  const rightHudOpenRef = useRef(rightHudOpen);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  selectedRef.current = selectedEntity;
  resultRef.current = missionResult;
  soundRef.current = soundEnabled;
  onCompleteRef.current = onMissionComplete;
  leftHudOpenRef.current = leftHudOpen;
  rightHudOpenRef.current = rightHudOpen;

  const [ui, setUi] = useState<PortUiSnapshot>(() =>
    takeSnapshot(simRef.current, null, missionRef.current, leftHudOpen, rightHudOpen)
  );

  const syncUi = useCallback(() => {
    setUi(
      takeSnapshot(
        simRef.current,
        selectedRef.current,
        missionRef.current,
        leftHudOpenRef.current,
        rightHudOpenRef.current
      )
    );
  }, []);

  useEffect(() => {
    const bundle = buildInitial(missionId);
    simRef.current = bundle.state;
    missionRef.current = bundle.mission;
    firedEventsRef.current = new Set();
    setSelectedEntity(null);
    selectedRef.current = null;
    setLatestAlert(null);
    setMissionResult(null);
    resultRef.current = null;
    setActiveTab('TOS');
    setIsPlaying(true);
    setUi(takeSnapshot(bundle.state, null, bundle.mission));
  }, [missionId]);

  // Drive realistic procedural maritime soundscape & VTS/Captain VHF radio when playing & unmuted
  useEffect(() => {
    const active = soundEnabled && isPlaying && !missionResult;
    portTerminalAudio.setActive(active);
    const onVisibility = () => {
      portTerminalAudio.setActive(active && !document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isPlaying, missionResult, soundEnabled]);

  useEffect(() => {
    return () => {
      portTerminalAudio.dispose();
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accStep = 0;
    let accPrompt = 0;
    let accUi = 0;
    const FIXED = 1 / 60;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current && !resultRef.current) {
        accStep += dt * speedRef.current;
        let sub = 0;
        while (accStep >= FIXED && sub < 10) {
          const m = missionRef.current;
          stepPortSimulation(simRef.current, FIXED, { skipMetrics: true });
          if (m) {
            const alert = processPortMissionTick(simRef.current, m, firedEventsRef.current);
            if (alert) {
              setLatestAlert(alert);
              playUiTone('alert', soundRef.current);
            }
            if (simRef.current.simSeconds >= m.durationSec) {
              recomputePortMetrics(simRef.current);
              const graded = gradePortMissionResult(simRef.current, m);
              resultRef.current = graded;
              setMissionResult(graded);
              setIsPlaying(false);
              playUiTone(graded.passed ? 'success' : 'alert', soundRef.current);
              onCompleteRef.current(graded);
              setUi(
                takeSnapshot(
                  simRef.current,
                  selectedRef.current,
                  missionRef.current,
                  leftHudOpenRef.current,
                  rightHudOpenRef.current
                )
              );
              break;
            }
          }
          accStep -= FIXED;
          sub += 1;
        }

        accPrompt += dt;
        if (accPrompt >= 0.2) {
          accPrompt = 0;
          rebuildManualPrompts(simRef.current);
          portTerminalAudio.syncSimulation(simRef.current);
        }

        accUi += dt;
        if (accUi >= 0.4) {
          accUi = 0;
          recomputePortMetrics(simRef.current);
          setUi(
            takeSnapshot(
              simRef.current,
              selectedRef.current,
              missionRef.current,
              leftHudOpenRef.current,
              rightHudOpenRef.current
            )
          );
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === '1') setSpeed(1);
      else if (e.key === '2') setSpeed(2);
      else if (e.key === '3') setSpeed(5);
      else if (e.key === '[') setLeftHudOpen((o) => !o);
      else if (e.key === ']') setRightHudOpen((o) => !o);
      else if (e.key.toLowerCase() === 't') setTopHudOpen((o) => !o);
      else if (e.key.toLowerCase() === 'r') setResetViewSignal((n) => n + 1);
      else if (e.key === 'Escape') {
        setGuideOpen(false);
        setSelectedEntity(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleReset = useCallback(() => {
    const m = missionRef.current;
    if (m) {
      const bundle = createPortMissionSimulation(m.id);
      simRef.current = bundle.state;
      firedEventsRef.current = new Set();
      setMissionResult(null);
      resultRef.current = null;
      setLatestAlert(null);
    } else {
      simRef.current = applyPortScenario(ui.activeScenario, simRef.current.layoutId, {
        manualOperations: sandboxMode === 'MANUAL',
      });
    }
    setSelectedEntity(null);
    selectedRef.current = null;
    setIsPlaying(true);
    syncUi();
  }, [sandboxMode, syncUi, ui.activeScenario]);

  const handleManualAction = useCallback(
    (kind: PortManualActionKind, targetId: string) => {
      const ok = executePortManualAction(simRef.current, kind, targetId);
      if (ok) playUiTone('action', soundRef.current);
      syncUi();
    },
    [syncUi]
  );

  const handleLocatePrompt = useCallback((p: PortManualPrompt) => {
    setLocatePing({
      x: p.x,
      y: p.y,
      color: p.severity === 'rose' ? '#E11D48' : '#0284C7',
      triggeredAt: performance.now(),
    });
  }, []);

  const safeInsets = useMemo(
    () => ({
      top: 14,
      right: rightHudOpen ? 298 : 16,
      bottom: 44,
      left: leftHudOpen ? 256 : 16,
    }),
    [leftHudOpen, rightHudOpen]
  );

  const handleTogglePlay = useCallback(() => setIsPlaying((p) => !p), []);
  const handleToggleTopHud = useCallback(() => setTopHudOpen((o) => !o), []);
  const handleToggleLeftHud = useCallback(() => setLeftHudOpen((o) => !o), []);
  const handleCloseRightHud = useCallback(() => setRightHudOpen(false), []);
  const handleOpenGuide = useCallback(() => setGuideOpen(true), []);
  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  }, []);
  const handleSelectScenario = useCallback(
    (id: PortScenarioId) => {
      simRef.current = applyPortScenario(id, simRef.current.layoutId, {
        manualOperations: sandboxMode === 'MANUAL',
      });
      setIsPlaying(true);
      if (id === 'TYPHOON_DRILL') setActiveTab('CHAOS');
      syncUi();
    },
    [sandboxMode, syncUi]
  );
  const handleChangeSandboxMode = useCallback(
    (mode: PortSandboxMode) => {
      setSandboxMode(mode);
      setPortSandboxMode(simRef.current, mode);
      syncUi();
    },
    [syncUi]
  );
  const handleSelectEntity = useCallback(
    (ent: PortSelectedEntity) => {
      setSelectedEntity(ent);
      selectedRef.current = ent;
      if (ent) {
        setActiveTab('INSPECTOR');
        setRightHudOpen(true);
      }
      syncUi();
    },
    [syncUi]
  );
  const handleToggleOverlay = useCallback((key: keyof PortVisualOverlays) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);
  const handleChangeLayout = useCallback(
    (id: PortLayoutId) => {
      simRef.current = createInitialPortSimulation(id, {
        manualOperations: sandboxMode === 'MANUAL',
      });
      setSelectedEntity(null);
      selectedRef.current = null;
      syncUi();
    },
    [sandboxMode, syncUi]
  );
  const handleChangeArrivalRate = useCallback(
    (r: number) => {
      setPortArrivalRate(simRef.current, r);
      syncUi();
    },
    [syncUi]
  );
  const handleChangeStacking = useCallback(
    (s: StackingStrategy) => {
      setStackingStrategy(simRef.current, s);
      syncUi();
    },
    [syncUi]
  );
  const handleChangeCraneDispatch = useCallback(
    (c: CraneDispatchStrategy) => {
      setCraneDispatchStrategy(simRef.current, c);
      syncUi();
    },
    [syncUi]
  );
  const handleChangePooling = useCallback(
    (p: TractorPoolingMode) => {
      setTractorPoolingMode(simRef.current, p);
      syncUi();
    },
    [syncUi]
  );
  const handleGroomYard = useCallback(() => {
    runPortYardGrooming(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleScrambleYard = useCallback(() => {
    runPortYardScramble(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleCallVessel = useCallback(() => {
    callNextVesselNow(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleDispatchRail = useCallback(() => {
    dispatchRailNow(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleTriggerCraneFault = useCallback(() => {
    triggerStsCraneFault(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleToggleWind = useCallback(() => {
    toggleHighWind(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleToggleEdi = useCallback(() => {
    toggleCustomsEdiOutage(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleToggleReefer = useCallback(() => {
    toggleReeferPowerOutage(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleToggleSurge = useCallback(() => {
    toggleDrayageSurge(simRef.current);
    syncUi();
  }, [syncUi]);
  const handleToggleResilience = useCallback(
    (k: keyof PortResilienceConfig) => {
      togglePortResilience(simRef.current, k);
      syncUi();
    },
    [syncUi]
  );
  const handleSetAllResilience = useCallback(
    (enabled: boolean) => {
      setAllPortResilience(simRef.current, enabled);
      syncUi();
    },
    [syncUi]
  );
  const handleRetryDlq = useCallback(() => {
    runRetryPortDlq(simRef.current);
    syncUi();
  }, [syncUi]);

  // Refresh snapshot when a drawer is opened so hidden drawers populate instantly
  useEffect(() => {
    if (leftHudOpen || rightHudOpen) syncUi();
  }, [leftHudOpen, rightHudOpen, syncUi]);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
      <PortTopBar
        isPlaying={isPlaying}
        speed={speed}
        simSeconds={ui.simSeconds}
        isCampaignMode={missionId !== null}
        activeScenario={ui.activeScenario}
        sandboxMode={sandboxMode}
        topHudOpen={topHudOpen}
        soundEnabled={soundEnabled}
        onGoHome={onGoHome}
        onSwitchToWarehouse={onSwitchToWarehouse}
        onSelectScenario={handleSelectScenario}
        onChangeSandboxMode={handleChangeSandboxMode}
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        onChangeSpeed={setSpeed}
        onOpenCompare={onOpenCompare}
        onOpenGuide={handleOpenGuide}
        onToggleSound={handleToggleSound}
        onToggleTopHud={handleToggleTopHud}
      />

      {topHudOpen && (
        <div className="relative z-20 shrink-0 border-b border-slate-200 bg-white">
          <PortKpiStrip metrics={ui.metrics} telemetry={ui.telemetry} compact />
        </div>
      )}

      {/* Full-viewport 60fps Canvas with floating Left/Right HUDs */}
      <div className="relative flex-1 overflow-hidden">
        <PortCanvas
          simRef={simRef}
          overlays={overlays}
          selectedEntity={selectedEntity}
          onSelectEntity={handleSelectEntity}
          onExecuteManualAction={handleManualAction}
          safeInsets={safeInsets}
          locatePing={locatePing}
          resetViewSignal={resetViewSignal}
          isPlaying={isPlaying}
        />

        {/* Floating Left HUD (Mission Objectives on top + Terminal Monitor below) */}
        <div className="pointer-events-none absolute inset-y-3 left-3 z-20 flex flex-col gap-2.5">
          {missionRef.current && (
            <div className="pointer-events-auto min-h-0 shrink">
              <PortMissionHudBar
                mission={missionRef.current}
                simSeconds={ui.simSeconds}
                objectives={ui.objectives}
                latestAlert={latestAlert}
              />
            </div>
          )}
          <div className="pointer-events-auto min-h-0 shrink">
            <PortLeftHudDrawer
              open={leftHudOpen}
              onToggle={handleToggleLeftHud}
              overlays={overlays}
              onToggleOverlay={handleToggleOverlay}
              metrics={ui.metrics}
              manualPrompts={ui.manualPrompts}
              events={ui.events}
              onLocatePrompt={handleLocatePrompt}
            />
          </div>
        </div>

        {/* Floating Right HUD */}
        <div className="pointer-events-none absolute inset-y-3 right-3 z-20 flex flex-col items-end">
          {!rightHudOpen && (
            <button
              type="button"
              onClick={() => setRightHudOpen(true)}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md hover:border-cyan-300 hover:bg-cyan-50"
            >
              <PanelRightOpen className="h-3.5 w-3.5 text-cyan-600" />
              TOS Deck
            </button>
          )}
          <div className="pointer-events-auto max-h-full">
            <PortControlSidebar
              open={rightHudOpen}
              onClose={handleCloseRightHud}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              layoutId={ui.layoutId}
              hasRail={ui.hasRail}
              isCampaignMode={missionId !== null}
              missionRules={ui.missionRules}
              groomingsUsed={ui.groomingsUsed}
              lastGroomReport={ui.lastGroomReport}
              arrivalRatePerMin={ui.arrivalRatePerMin}
              tos={ui.tos}
              chaos={ui.chaos}
              resilience={ui.resilience}
              dlq={ui.dlq}
              metrics={ui.metrics}
              selectedEntity={selectedEntity}
              selectedStack={ui.selectedStack}
              selectedVessel={ui.selectedVessel}
              selectedCrane={ui.selectedCrane}
              selectedTractor={ui.selectedTractor}
              onChangeLayout={handleChangeLayout}
              onChangeArrivalRate={handleChangeArrivalRate}
              onChangeStacking={handleChangeStacking}
              onChangeCraneDispatch={handleChangeCraneDispatch}
              onChangePooling={handleChangePooling}
              onGroomYard={handleGroomYard}
              onScrambleYard={handleScrambleYard}
              onCallVessel={handleCallVessel}
              onDispatchRail={handleDispatchRail}
              onTriggerCraneFault={handleTriggerCraneFault}
              onToggleWind={handleToggleWind}
              onToggleEdi={handleToggleEdi}
              onToggleReefer={handleToggleReefer}
              onToggleSurge={handleToggleSurge}
              onToggleResilience={handleToggleResilience}
              onSetAllResilience={handleSetAllResilience}
              onRetryDlq={handleRetryDlq}
            />
          </div>
        </div>
      </div>

      {missionResult && (
        <PortMissionDebriefModal
          result={missionResult}
          hasNextMission={missionResult.missionId < PORT_MISSIONS.length}
          onRetry={handleReset}
          onNext={() => onSelectMission(missionResult.missionId + 1)}
          onGoHome={onGoHome}
        />
      )}

      {guideOpen && (
        <Suspense fallback={null}>
          <PortOperationalGuideModal
            open={guideOpen}
            onClose={() => setGuideOpen(false)}
            onLaunchScenario={handleSelectScenario}
            onLaunchMission={(mId) => {
              setGuideOpen(false);
              onSelectMission(mId);
            }}
            onLaunchSandbox={onSwitchToSandbox}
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
    </div>
  );
}
