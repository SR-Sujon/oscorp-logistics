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
  AIR_MISSIONS,
  createAirMissionSimulation,
  evaluateAirMissionObjectives,
  gradeAirMissionResult,
  processAirMissionTick,
  type AirMissionDefinition,
  type AirMissionResult,
  type AirObjectiveStatus,
} from '../../engine/air/missions';
import { applyAirScenario } from '../../engine/air/scenarios';
import {
  appendAirEvent,
  callNextFreighterNow,
  createInitialAirSimulation,
  executeAirManualAction,
  rebuildAirManualPrompts,
  recomputeAirMetrics,
  runAirBayOptimization,
  runAirHallScramble,
  runRetryAirDlq,
  setAirArrivalRate,
  setAirSandboxMode,
  setAllAirResilience,
  setBayAllocationStrategy,
  setScreeningPolicy,
  setStandDispatchStrategy,
  stepAirSimulation,
  toggleAirResilience,
  toggleChillerOutage,
  toggleCustomsEdiOutage,
  toggleExpressSurge,
  toggleFogGroundStop,
  toggleXrayAlarmSpike,
  triggerLoaderFault,
  triggerXrayFault,
} from '../../engine/air/simulation';
import type {
  AircraftLoader,
  AirChaosConfig,
  AirDlqEntry,
  AirEvent,
  AirLayoutId,
  AirManualActionKind,
  AirMetricsSnapshot,
  AirMissionRules,
  AirOptimizationReport,
  AirResilienceConfig,
  AirSandboxMode,
  AirScenarioId,
  AirSelectedEntity,
  AirSimulationState,
  AirTelemetryPoint,
  AirVisualOverlays,
  BayAllocationStrategy,
  DollyTrain,
  EtvShuttle,
  ForwarderTruck,
  Freighter,
  HallForklift,
  ScreeningPolicy,
  StandDispatchStrategy,
  UldRackBay,
  XRayTunnel,
} from '../../engine/air/types';
import { airCargoAudio } from '../../utils/airAudio';
import { loadSoundEnabled, playUiTone, saveSoundEnabled } from '../../utils/sound';
import { AirCanvas } from './AirCanvas';
import { AirControlSidebar, type AirSidebarTab } from './AirControlSidebar';
import { AirKpiStrip } from './AirKpiStrip';
import { AirLeftHudDrawer } from './AirLeftHudDrawer';
import { AirMissionDebriefModal, AirMissionHudBar } from './AirMissionHudBar';
import { AirTopBar, type AirSimSpeed } from './AirTopBar';

const AirOperationalGuideModal = lazy(() =>
  import('./AirOperationalGuideModal').then((m) => ({
    default: m.AirOperationalGuideModal,
  }))
);

interface AirPlayPageProps {
  missionId: number | null;
  onGoHome: () => void;
  onSwitchToPort: () => void;
  onSwitchToWarehouse: () => void;
  onSelectMission: (missionId: number) => void;
  onSwitchToSandbox: () => void;
  onOpenCompare: () => void;
  onOpenManual?: () => void;
  onMissionComplete: (result: AirMissionResult) => void;
}

interface AirUiSnapshot {
  simSeconds: number;
  layoutId: AirLayoutId;
  activeScenario: AirScenarioId;
  arrivalRatePerMin: number;
  cms: {
    standDispatch: StandDispatchStrategy;
    bayAllocation: BayAllocationStrategy;
    screeningPolicy: ScreeningPolicy;
  };
  chaos: AirChaosConfig;
  resilience: AirResilienceConfig;
  dlq: AirDlqEntry[];
  telemetry: AirTelemetryPoint[];
  metrics: AirMetricsSnapshot;
  events: AirEvent[];
  optimizationsUsed: number;
  lastOptimizationReport: AirOptimizationReport | null;
  missionRules: AirMissionRules | null;
  objectives: AirObjectiveStatus[];
  selectedBay: UldRackBay | null;
  selectedFreighter: Freighter | null;
  selectedXray: XRayTunnel | null;
  selectedDolly: DollyTrain | null;
  selectedLoader: AircraftLoader | null;
  selectedForklift: HallForklift | null;
  selectedTruck: ForwarderTruck | null;
  selectedEtv: EtvShuttle | null;
}

function buildInitial(missionId: number | null): {
  state: AirSimulationState;
  mission: AirMissionDefinition | null;
} {
  if (missionId !== null) return createAirMissionSimulation(missionId);
  return {
    state: createInitialAirSimulation('INTL_GATEWAY'),
    mission: null,
  };
}

function takeSnapshot(
  state: AirSimulationState,
  selected: AirSelectedEntity,
  mission: AirMissionDefinition | null
): AirUiSnapshot {
  return {
    simSeconds: state.simSeconds,
    layoutId: state.layoutId,
    activeScenario: state.activeScenario,
    arrivalRatePerMin: state.truckArrivalRatePerMin,
    cms: { ...state.cms },
    chaos: {
      ...state.chaos,
      faultedLoaderIds: [...state.chaos.faultedLoaderIds],
      faultedXrayIds: [...state.chaos.faultedXrayIds],
    },
    resilience: { ...state.resilience },
    dlq: state.dlq.slice(0, 12).map((d) => ({ ...d })),
    telemetry: state.telemetry.slice(),
    metrics: { ...state.metrics },
    events: state.events.slice(0, 25),
    optimizationsUsed: state.optimizationsUsed,
    lastOptimizationReport: state.lastOptimizationReport
      ? { ...state.lastOptimizationReport }
      : null,
    missionRules: state.missionRules,
    objectives: mission ? evaluateAirMissionObjectives(state, mission) : [],
    selectedBay:
      selected?.kind === 'BAY' && state.rackBays[selected.id]
        ? { ...state.rackBays[selected.id] }
        : null,
    selectedFreighter:
      selected?.kind === 'FREIGHTER'
        ? state.freighters.find((f) => f.id === selected.id) ?? null
        : null,
    selectedXray:
      selected?.kind === 'XRAY'
        ? state.xrayTunnels.find((x) => x.id === selected.id) ?? null
        : null,
    selectedDolly:
      selected?.kind === 'DOLLY'
        ? state.dollyTrains.find((d) => d.id === selected.id) ?? null
        : null,
    selectedLoader:
      selected?.kind === 'LOADER'
        ? state.loaders.find((l) => l.id === selected.id) ?? null
        : null,
    selectedForklift:
      selected?.kind === 'FORKLIFT'
        ? state.forklifts.find((f) => f.id === selected.id) ?? null
        : null,
    selectedTruck:
      selected?.kind === 'TRUCK'
        ? state.trucks.find((t) => t.id === selected.id) ?? null
        : null,
    selectedEtv:
      selected?.kind === 'ETV'
        ? state.etvs.find((e) => e.id === selected.id) ?? null
        : null,
  };
}

export function AirPlayPage({
  missionId,
  onGoHome,
  onSwitchToPort,
  onSwitchToWarehouse,
  onSelectMission,
  onSwitchToSandbox,
  onOpenCompare,
  onOpenManual,
  onMissionComplete,
}: AirPlayPageProps) {
  const initial = useMemo(() => buildInitial(missionId), [missionId]);
  const simRef = useRef<AirSimulationState>(initial.state);
  const missionRef = useRef<AirMissionDefinition | null>(initial.mission);
  const firedEventsRef = useRef<Set<string>>(new Set());

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<AirSimSpeed>(1);
  const [sandboxMode, setSandboxMode] = useState<AirSandboxMode>('AUTOPILOT');
  const [topHudOpen, setTopHudOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<AirSidebarTab>('CMS');
  const [guideOpen, setGuideOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => loadSoundEnabled());
  const [selectedEntity, setSelectedEntity] = useState<AirSelectedEntity>(null);
  const [latestAlert, setLatestAlert] = useState<string | null>(null);
  const [missionResult, setMissionResult] = useState<AirMissionResult | null>(null);

  const [overlays] = useState<AirVisualOverlays>({
    gseLanes: true,
    coldChainHeatmap: true,
    securityStatus: true,
    flowVectors: true,
  });

  const [snapshot, setSnapshot] = useState<AirUiSnapshot>(() =>
    takeSnapshot(initial.state, null, initial.mission)
  );

  const syncUi = useCallback(() => {
    setSnapshot(takeSnapshot(simRef.current, selectedEntity, missionRef.current));
  }, [selectedEntity]);

  useEffect(() => {
    const next = buildInitial(missionId);
    simRef.current = next.state;
    missionRef.current = next.mission;
    firedEventsRef.current = new Set();
    setMissionResult(null);
    setLatestAlert(null);
    setSelectedEntity(null);
    setIsPlaying(true);
    setSnapshot(takeSnapshot(next.state, null, next.mission));
  }, [missionId]);

  // Drive realistic procedural airport soundscape when playing & unmuted
  useEffect(() => {
    const active = soundEnabled && isPlaying && !missionResult;
    airCargoAudio.setActive(active);
    const onVisibility = () => {
      airCargoAudio.setActive(active && !document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isPlaying, missionResult, soundEnabled]);

  useEffect(() => {
    return () => {
      airCargoAudio.dispose();
    };
  }, []);

  // 60Hz fixed-step loop with throttled 0.4s React HUD sync
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let acc = 0;
    let uiAcc = 0;
    const FIXED_DT = 1 / 60;

    const tick = (now: number) => {
      const elapsed = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlaying && !document.hidden && !missionResult) {
        acc += elapsed * speed;
        let substeps = 0;
        while (acc >= FIXED_DT && substeps < 8) {
          acc -= FIXED_DT;
          substeps++;
          stepAirSimulation(simRef.current, FIXED_DT, { skipMetrics: acc >= FIXED_DT });
          if (missionRef.current) {
            const alert = processAirMissionTick(
              simRef.current,
              missionRef.current,
              firedEventsRef.current
            );
            if (alert) setLatestAlert(alert);
            if (simRef.current.simSeconds >= missionRef.current.durationSec) {
              const res = gradeAirMissionResult(simRef.current, missionRef.current);
              setMissionResult(res);
              onMissionComplete(res);
              setIsPlaying(false);
              break;
            }
          }
        }
        uiAcc += elapsed;
        if (uiAcc >= 0.4) {
          uiAcc = 0;
          airCargoAudio.syncSimulation(simRef.current);
          setSnapshot(takeSnapshot(simRef.current, selectedEntity, missionRef.current));
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, missionResult, onMissionComplete, selectedEntity, speed]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === '1') setSpeed(1);
      else if (e.key === '2') setSpeed(2);
      else if (e.key === '5') setSpeed(5);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSelectEntity = useCallback((entity: AirSelectedEntity) => {
    setSelectedEntity(entity);
    if (entity) setSidebarTab('INSPECTOR');
    setSnapshot(takeSnapshot(simRef.current, entity, missionRef.current));
  }, []);

  const handleManualAction = useCallback(
    (kind: AirManualActionKind, targetId: string) => {
      const ok = executeAirManualAction(simRef.current, kind, targetId);
      if (ok) playUiTone('action', soundEnabled);
      syncUi();
    },
    [soundEnabled, syncUi]
  );

  const handleReset = useCallback(() => {
    const next = buildInitial(missionId);
    simRef.current = next.state;
    missionRef.current = next.mission;
    firedEventsRef.current = new Set();
    setMissionResult(null);
    setLatestAlert(null);
    setIsPlaying(true);
    syncUi();
  }, [missionId, syncUi]);

  const handleSelectScenario = useCallback(
    (id: AirScenarioId) => {
      simRef.current = applyAirScenario(id, simRef.current.layoutId, {
        manualOperations: sandboxMode === 'MANUAL',
      });
      syncUi();
    },
    [sandboxMode, syncUi]
  );

  const handleChangeLayout = useCallback(
    (id: AirLayoutId) => {
      simRef.current = createInitialAirSimulation(id, {
        manualOperations: sandboxMode === 'MANUAL',
      });
      syncUi();
    },
    [sandboxMode, syncUi]
  );

  const handleChangeSandboxMode = useCallback(
    (mode: AirSandboxMode) => {
      setSandboxMode(mode);
      setAirSandboxMode(simRef.current, mode);
      syncUi();
    },
    [syncUi]
  );

  const emit = (t: Parameters<typeof appendAirEvent>[1], m: string, e?: string) =>
    appendAirEvent(simRef.current, t, m, e);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50">
      <AirTopBar
        isPlaying={isPlaying}
        speed={speed}
        simSeconds={snapshot.simSeconds}
        isCampaignMode={missionId !== null}
        activeScenario={snapshot.activeScenario}
        sandboxMode={sandboxMode}
        topHudOpen={topHudOpen}
        soundEnabled={soundEnabled}
        onGoHome={onGoHome}
        onSwitchToPort={onSwitchToPort}
        onSwitchToWarehouse={onSwitchToWarehouse}
        onSelectScenario={handleSelectScenario}
        onChangeSandboxMode={handleChangeSandboxMode}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onReset={handleReset}
        onChangeSpeed={setSpeed}
        onOpenCompare={onOpenCompare}
        onOpenGuide={() => setGuideOpen(true)}
        onToggleSound={() => {
          const next = !soundEnabled;
          setSoundEnabled(next);
          saveSoundEnabled(next);
        }}
        onToggleTopHud={() => setTopHudOpen((v) => !v)}
      />

      {topHudOpen && (
        <div className="shrink-0 border-b border-slate-200 bg-slate-50 px-3 py-1.5 sm:px-4">
          <AirKpiStrip metrics={snapshot.metrics} telemetry={snapshot.telemetry} compact />
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative min-w-0 flex-1">
          <AirCanvas
            simRef={simRef}
            overlays={overlays}
            selectedEntity={selectedEntity}
            onSelectEntity={handleSelectEntity}
            onExecuteManualAction={handleManualAction}
            isPlaying={isPlaying}
          />

          {/* Top-left overlays (Mission HUD / Feed drawer) */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-2">
            <div className="pointer-events-auto">
              {missionRef.current && (
                <AirMissionHudBar
                  mission={missionRef.current}
                  simSeconds={snapshot.simSeconds}
                  objectives={snapshot.objectives}
                  latestAlert={latestAlert}
                />
              )}
            </div>
            <div className="pointer-events-auto">
              <AirLeftHudDrawer
                open={leftOpen}
                onToggle={() => setLeftOpen((v) => !v)}
                events={snapshot.events}
                dlq={snapshot.dlq}
                onRetryDlq={() => {
                  runRetryAirDlq(simRef.current);
                  syncUi();
                }}
              />
            </div>
          </div>

          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <PanelRightOpen className="h-4 w-4 text-indigo-600" />
              Controls
            </button>
          )}
        </div>

        <AirControlSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeTab={sidebarTab}
          onChangeTab={setSidebarTab}
          layoutId={snapshot.layoutId}
          isCampaignMode={missionId !== null}
          missionRules={snapshot.missionRules}
          optimizationsUsed={snapshot.optimizationsUsed}
          lastOptimizationReport={snapshot.lastOptimizationReport}
          arrivalRatePerMin={snapshot.arrivalRatePerMin}
          cms={snapshot.cms}
          chaos={snapshot.chaos}
          resilience={snapshot.resilience}
          dlq={snapshot.dlq}
          metrics={snapshot.metrics}
          selectedEntity={selectedEntity}
          selectedBay={snapshot.selectedBay}
          selectedFreighter={snapshot.selectedFreighter}
          selectedXray={snapshot.selectedXray}
          selectedDolly={snapshot.selectedDolly}
          selectedLoader={snapshot.selectedLoader}
          selectedForklift={snapshot.selectedForklift}
          selectedTruck={snapshot.selectedTruck}
          selectedEtv={snapshot.selectedEtv}
          onChangeLayout={handleChangeLayout}
          onChangeArrivalRate={(r) => {
            setAirArrivalRate(simRef.current, r);
            syncUi();
          }}
          onChangeStandDispatch={(s) => {
            setStandDispatchStrategy(simRef.current, s);
            syncUi();
          }}
          onChangeBayAllocation={(b) => {
            setBayAllocationStrategy(simRef.current, b);
            syncUi();
          }}
          onChangeScreening={(p) => {
            setScreeningPolicy(simRef.current, p);
            syncUi();
          }}
          onOptimizeBays={() => {
            runAirBayOptimization(simRef.current);
            syncUi();
          }}
          onScrambleHall={() => {
            runAirHallScramble(simRef.current);
            syncUi();
          }}
          onCallFlight={() => {
            callNextFreighterNow(simRef.current);
            syncUi();
          }}
          onTriggerLoaderFault={() => {
            triggerLoaderFault(simRef.current, undefined, emit);
            rebuildAirManualPrompts(simRef.current);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onTriggerXrayFault={() => {
            triggerXrayFault(simRef.current, undefined, emit);
            rebuildAirManualPrompts(simRef.current);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onToggleFog={() => {
            toggleFogGroundStop(simRef.current, emit);
            rebuildAirManualPrompts(simRef.current);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onToggleEdi={() => {
            toggleCustomsEdiOutage(simRef.current, emit);
            rebuildAirManualPrompts(simRef.current);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onToggleChiller={() => {
            toggleChillerOutage(simRef.current, emit);
            rebuildAirManualPrompts(simRef.current);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onToggleXraySpike={() => {
            toggleXrayAlarmSpike(simRef.current, emit);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onToggleSurge={() => {
            toggleExpressSurge(simRef.current, emit);
            recomputeAirMetrics(simRef.current);
            syncUi();
          }}
          onToggleResilience={(k) => {
            toggleAirResilience(simRef.current, k);
            syncUi();
          }}
          onSetAllResilience={(enabled) => {
            setAllAirResilience(simRef.current, enabled);
            syncUi();
          }}
          onRetryDlq={() => {
            runRetryAirDlq(simRef.current);
            syncUi();
          }}
        />
      </div>

      <AirMissionDebriefModal
        result={missionResult}
        hasNextMission={missionId !== null && missionId < AIR_MISSIONS.length}
        onRetry={handleReset}
        onNextMission={() => {
          if (missionId !== null && missionId < AIR_MISSIONS.length) {
            onSelectMission(missionId + 1);
          } else {
            onSwitchToSandbox();
          }
        }}
        onGoHome={onGoHome}
      />

      {guideOpen && (
        <Suspense fallback={null}>
          <AirOperationalGuideModal
            open={guideOpen}
            onClose={() => setGuideOpen(false)}
            onLaunchScenario={(id) => handleSelectScenario(id)}
            onOpenManual={onOpenManual}
          />
        </Suspense>
      )}
    </div>
  );
}
