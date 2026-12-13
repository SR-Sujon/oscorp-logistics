import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchitectureModal } from './components/ArchitectureModal';
import {
  ControlSidebar,
  type SidebarTab,
} from './components/ControlSidebar';
import { EventStreamBar } from './components/EventStreamBar';
import { KpiStrip } from './components/KpiStrip';
import { OnboardingTour } from './components/OnboardingTour';
import { OperationalGuideModal } from './components/OperationalGuideModal';
import { TopBar, type SimSpeed } from './components/TopBar';
import { WarehouseCanvas } from './components/WarehouseCanvas';
import { TOUR_STORAGE_KEY } from './data/helpContent';
import { applyScenario, SCENARIOS } from './engine/scenarios';
import {
  createInitialSimulation,
  releaseWaveNow,
  runAutoReslot,
  runClearAllHazards,
  runDropRandomHazard,
  runRetryDlq,
  runSimulateDrift,
  runToggleAisleBlock,
  setAllResilience,
  setAllocationStrategy,
  setPickingStrategy,
  setRoutingAlgorithm,
  stepSimulation,
  toggleDockDelay,
  toggleFlashSale,
  toggleGhostStock,
  toggleResilience,
  toggleScannerLatency,
  triggerGhostStockNow,
} from './engine/simulation';
import type {
  AllocationStrategy,
  ChaosConfig,
  DlqEntry,
  MetricsSnapshot,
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
} from './engine/types';

interface UiSnapshot {
  simSeconds: number;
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
}

function takeUiSnapshot(
  state: SimulationState,
  selectedEntity: SelectedEntity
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
  };
}

export function App() {
  const simRef = useRef<SimulationState>(createInitialSimulation());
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
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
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

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const selectedRef = useRef(selectedEntity);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  selectedRef.current = selectedEntity;

  const [uiSnapshot, setUiSnapshot] = useState<UiSnapshot>(() =>
    takeUiSnapshot(simRef.current, null)
  );

  const syncUi = useCallback(() => {
    setUiSnapshot(takeUiSnapshot(simRef.current, selectedRef.current));
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccumulator = 0;
    const FIXED_STEP = 1 / 30;
    let stepAccumulator = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        stepAccumulator += rawDt * speedRef.current;
        let subSteps = 0;
        while (stepAccumulator >= FIXED_STEP && subSteps < 10) {
          stepSimulation(simRef.current, FIXED_STEP);
          stepAccumulator -= FIXED_STEP;
          subSteps += 1;
        }

        uiSyncAccumulator += rawDt;
        if (uiSyncAccumulator >= 0.12) {
          uiSyncAccumulator = 0;
          setUiSnapshot(takeUiSnapshot(simRef.current, selectedRef.current));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleReset = useCallback(() => {
    simRef.current = applyScenario(simRef.current.activeScenario);
    setSelectedEntity(null);
    selectedRef.current = null;
    setBlockAisleMode(false);
    setUiSnapshot(takeUiSnapshot(simRef.current, null));
  }, []);

  const handleSelectScenario = useCallback((id: ScenarioId) => {
    simRef.current = applyScenario(id);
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
    setUiSnapshot(takeUiSnapshot(simRef.current, null));
  }, []);

  const handleSelectEntity = useCallback((entity: SelectedEntity) => {
    setSelectedEntity(entity);
    selectedRef.current = entity;
    if (entity) {
      setActiveTab('INSPECTOR');
    }
    setUiSnapshot(takeUiSnapshot(simRef.current, entity));
  }, []);

  const handleToggleOverlay = useCallback((key: keyof VisualOverlays) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleChangeOrderRate = useCallback(
    (rate: number) => {
      simRef.current.orderRatePerMin = rate;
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

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <TopBar
        isPlaying={isPlaying}
        speed={speed}
        simSeconds={uiSnapshot.simSeconds}
        activeScenario={uiSnapshot.activeScenario}
        onSelectScenario={handleSelectScenario}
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
            onToggleBlockAisleMode={() => setBlockAisleMode((b) => !b)}
            onToggleAisleBlock={handleToggleAisleBlock}
          />

          <ControlSidebar
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            activeScenario={uiSnapshot.activeScenario}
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

      <OnboardingTour open={tourOpen} onClose={handleCloseTour} />
    </div>
  );
}

export default App;
