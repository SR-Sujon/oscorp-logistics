import {
  Ban,
  FastForward,
  Flame,
  GitCompareArrows,
  Home,
  Layers,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Truck,
  Wifi,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  COMPARE_PRESETS,
  createComparisonPair,
  evaluateComparisonVerdict,
  fastForwardComparison,
  formatCompareConfigLabel,
  stepComparisonPair,
  type CompareConfig,
  type ComparePresetId,
  type SharedCompareEnvironment,
} from '../engine/comparison';
import { LAYOUT_META } from '../engine/layout';
import { generateRandomSeed } from '../engine/prng';
import {
  runAutoReslot,
  runDropRandomHazard,
  setAllocationStrategy,
  setOrderRate,
  setPickingStrategy,
  setRoutingAlgorithm,
  toggleDockDelay,
  toggleFlashSale,
  toggleResilience,
} from '../engine/simulation';
import type {
  AllocationStrategy,
  LayoutId,
  MetricsSnapshot,
  PickingStrategy,
  ResilienceConfig,
  RoutingAlgorithm,
  SimulationState,
  VisualOverlays,
} from '../engine/types';
import { ComparisonAnalyticsPanel } from './ComparisonAnalyticsPanel';
import { WarehouseCanvas } from './WarehouseCanvas';

interface DualComparePageProps {
  onGoHome: () => void;
  onSwitchToSandbox: () => void;
}

type SimSpeed = 1 | 2 | 5;

const LAYOUT_OPTIONS: LayoutId[] = [
  'CLASSIC',
  'NARROW_AISLE',
  'SPLIT_WING',
  'CROSS_DOCK',
  'MEGA_HUB',
];
const PICK_OPTIONS: PickingStrategy[] = ['SINGLE', 'BATCH', 'WAVE', 'ZONE'];
const ALLOC_OPTIONS: AllocationStrategy[] = ['FIFO', 'FEFO', 'NEAREST'];
const ROUTE_OPTIONS: RoutingAlgorithm[] = [
  'ASTAR',
  'CONGESTION_ASTAR',
  'SSHAPE',
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface TwinPaneConfigBarProps {
  accent: 'blue' | 'emerald';
  tag: string;
  config: CompareConfig;
  metrics: MetricsSnapshot;
  isReslotted: boolean;
  onChangePicking: (p: PickingStrategy) => void;
  onChangeAllocation: (a: AllocationStrategy) => void;
  onChangeRouting: (r: RoutingAlgorithm) => void;
  onAutoReslot: () => void;
  onToggleGuardrail: (key: keyof ResilienceConfig) => void;
}

function TwinPaneHeader({
  accent,
  tag,
  config,
  metrics,
  isReslotted,
  onChangePicking,
  onChangeAllocation,
  onChangeRouting,
  onAutoReslot,
  onToggleGuardrail,
}: TwinPaneConfigBarProps) {
  const isBlue = accent === 'blue';
  const activeBtn = isBlue
    ? 'bg-blue-600 text-white'
    : 'bg-emerald-600 text-white';

  return (
    <div
      className={`border-b px-3 py-2.5 ${
        isBlue
          ? 'border-blue-100 bg-blue-50/50'
          : 'border-emerald-100 bg-emerald-50/50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-5 w-5 items-center justify-center rounded-md font-mono text-[11px] font-bold text-white ${
              isBlue ? 'bg-blue-600' : 'bg-emerald-600'
            }`}
          >
            {tag}
          </span>
          <span className="text-xs font-bold text-slate-900">
            {config.label}
          </span>
        </div>
        <button
          type="button"
          disabled={isReslotted}
          onClick={onAutoReslot}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
            isReslotted
              ? 'cursor-default border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="h-3 w-3" />
          {isReslotted ? 'ABC Slotted' : 'Auto-Reslot'}
        </button>
      </div>

      {/* Compact Strategy Controls */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
        <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
          {PICK_OPTIONS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChangePicking(p)}
              className={`rounded px-1.5 py-0.5 font-mono font-semibold transition-colors ${
                config.pickingStrategy === p
                  ? activeBtn
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
          {ALLOC_OPTIONS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => onChangeAllocation(a)}
              className={`rounded px-1.5 py-0.5 font-mono font-semibold transition-colors ${
                config.allocationStrategy === a
                  ? activeBtn
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {a === 'NEAREST' ? 'NEAR' : a}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5">
          {ROUTE_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChangeRouting(r)}
              className={`rounded px-1.5 py-0.5 font-mono font-semibold transition-colors ${
                config.routingAlgorithm === r
                  ? activeBtn
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r === 'CONGESTION_ASTAR'
                ? 'C-A*'
                : r === 'SSHAPE'
                  ? 'S-SHP'
                  : 'A*'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              ['waveBackpressure', 'BP'],
              ['dynamicRerouting', 'RER'],
              ['idempotentRetryDlq', 'DLQ'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onToggleGuardrail(key)}
              title={`Toggle ${key}`}
              className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold transition-colors ${
                config.resilience[key]
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <ShieldCheck className="h-2.5 w-2.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Live 5-KPI Mini Strip */}
      <div className="mt-2 grid grid-cols-5 gap-1 font-mono text-[10px]">
        <div className="rounded-md border border-slate-200/80 bg-white px-1.5 py-1 text-center">
          <div className="text-[9px] text-slate-400">SHIP</div>
          <div className="font-bold text-slate-900 tabular-nums">
            {metrics.ordersShipped}
          </div>
        </div>
        <div className="rounded-md border border-slate-200/80 bg-white px-1.5 py-1 text-center">
          <div className="text-[9px] text-slate-400">UPH</div>
          <div className="font-bold text-slate-900 tabular-nums">
            {metrics.uph}
          </div>
        </div>
        <div className="rounded-md border border-slate-200/80 bg-white px-1.5 py-1 text-center">
          <div className="text-[9px] text-slate-400">SLA</div>
          <div
            className={`font-bold tabular-nums ${
              metrics.slaCompliancePct >= 90
                ? 'text-emerald-700'
                : metrics.slaCompliancePct >= 80
                  ? 'text-amber-700'
                  : 'text-rose-700'
            }`}
          >
            {metrics.slaCompliancePct.toFixed(0)}%
          </div>
        </div>
        <div className="rounded-md border border-slate-200/80 bg-white px-1.5 py-1 text-center">
          <div className="text-[9px] text-slate-400">CYCLE</div>
          <div className="font-bold text-slate-900 tabular-nums">
            {metrics.avgCycleTimeSec > 0
              ? `${metrics.avgCycleTimeSec.toFixed(0)}s`
              : '—'}
          </div>
        </div>
        <div className="rounded-md border border-slate-200/80 bg-white px-1.5 py-1 text-center">
          <div className="text-[9px] text-slate-400">TRVL</div>
          <div className="font-bold text-slate-900 tabular-nums">
            {metrics.avgTravelDistanceM > 0
              ? `${metrics.avgTravelDistanceM.toFixed(0)}m`
              : '—'}
          </div>
        </div>
      </div>
    </div>
  );
}

const COMPARE_INSETS = { top: 8, right: 8, bottom: 38, left: 8 };
const NOOP = () => {};

export function DualComparePage({
  onGoHome,
  onSwitchToSandbox,
}: DualComparePageProps) {
  const defaultPreset = COMPARE_PRESETS[0];
  const [presetId, setPresetId] = useState<ComparePresetId | null>(
    defaultPreset.id
  );
  const [modifiedMidRun, setModifiedMidRun] = useState(false);
  const [env, setEnv] = useState<SharedCompareEnvironment>(() => ({
    ...defaultPreset.env,
  }));
  const [configA, setConfigA] = useState<CompareConfig>(() => ({
    ...defaultPreset.configA,
    resilience: { ...defaultPreset.configA.resilience },
  }));
  const [configB, setConfigB] = useState<CompareConfig>(() => ({
    ...defaultPreset.configB,
    resilience: { ...defaultPreset.configB.resilience },
  }));

  const initialPair = useMemo(
    () =>
      createComparisonPair(
        defaultPreset.env,
        defaultPreset.configA,
        defaultPreset.configB
      ),
    [defaultPreset]
  );

  const simARef = useRef<SimulationState>(initialPair.stateA);
  const simBRef = useRef<SimulationState>(initialPair.stateB);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<SimSpeed>(2);
  const [overlays, setOverlays] = useState<VisualOverlays>({
    heatmap: true,
    abcSlotting: false,
    pathTrails: true,
    conveyors: true,
  });
  const [, setTickVersion] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;

  const rebuildPair = useCallback(
    (
      nextEnv: SharedCompareEnvironment,
      nextA: CompareConfig,
      nextB: CompareConfig
    ) => {
      const pair = createComparisonPair(nextEnv, nextA, nextB);
      simARef.current = pair.stateA;
      simBRef.current = pair.stateB;
      setEnv(nextEnv);
      setConfigA(nextA);
      setConfigB(nextB);
      setModifiedMidRun(false);
      setTickVersion((v) => v + 1);
    },
    []
  );

  const handleLoadPreset = (id: ComparePresetId) => {
    const preset = COMPARE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(id);
    rebuildPair(
      { ...preset.env },
      { ...preset.configA, resilience: { ...preset.configA.resilience } },
      { ...preset.configB, resilience: { ...preset.configB.resilience } }
    );
    setIsPlaying(true);
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAcc = 0;
    let stepAcc = 0;
    const FIXED = 1 / 30;

    const loop = (now: number) => {
      const rawDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        stepAcc += rawDt * speedRef.current;
        let sub = 0;
        while (stepAcc >= FIXED && sub < 8) {
          const skipMetrics = stepAcc - FIXED >= FIXED && sub < 7;
          stepComparisonPair(simARef.current, simBRef.current, FIXED, {
            skipMetrics,
          });
          stepAcc -= FIXED;
          sub += 1;
        }

        uiAcc += rawDt;
        if (uiAcc >= 0.25) {
          uiAcc = 0;
          setTickVersion((v) => v + 1);
        }
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleFastForward = () => {
    fastForwardComparison(simARef.current, simBRef.current, 60, 0.25);
    setTickVersion((v) => v + 1);
  };

  const handleSharedEnvChange = (patch: Partial<SharedCompareEnvironment>) => {
    const nextEnv = { ...env, ...patch };
    setEnv(nextEnv);
    setPresetId(null);
    if (patch.layoutId !== undefined) {
      rebuildPair(nextEnv, configA, configB);
      return;
    }
    if (simARef.current.simSeconds >= 5) {
      setModifiedMidRun(true);
    }
    if (patch.orderRatePerMin !== undefined) {
      setOrderRate(simARef.current, patch.orderRatePerMin);
      setOrderRate(simBRef.current, patch.orderRatePerMin);
    }
    if (patch.flashSaleActive !== undefined) {
      if (simARef.current.chaos.flashSaleActive !== patch.flashSaleActive) {
        toggleFlashSale(simARef.current);
      }
      if (simBRef.current.chaos.flashSaleActive !== patch.flashSaleActive) {
        toggleFlashSale(simBRef.current);
      }
    }
    if (patch.ghostStockRate !== undefined) {
      simARef.current.chaos.ghostStockRate = patch.ghostStockRate;
      simBRef.current.chaos.ghostStockRate = patch.ghostStockRate;
    }
    if (patch.scannerLatencyMs !== undefined) {
      simARef.current.chaos.scannerLatencyMs = patch.scannerLatencyMs;
      simBRef.current.chaos.scannerLatencyMs = patch.scannerLatencyMs;
    }
    if (patch.dock1Delayed !== undefined) {
      const aDelayed = simARef.current.chaos.delayedDockIds.includes('DOCK-1');
      if (aDelayed !== patch.dock1Delayed) {
        toggleDockDelay(simARef.current, 'DOCK-1');
      }
      const bDelayed = simBRef.current.chaos.delayedDockIds.includes('DOCK-1');
      if (bDelayed !== patch.dock1Delayed) {
        toggleDockDelay(simBRef.current, 'DOCK-1');
      }
    }
    setTickVersion((v) => v + 1);
  };

  const handleDropSyncedHazard = () => {
    runDropRandomHazard(simARef.current);
    runDropRandomHazard(simBRef.current);
    setTickVersion((v) => v + 1);
  };

  const updateTwin = (
    which: 'A' | 'B',
    updater: (state: SimulationState, cfg: CompareConfig) => CompareConfig
  ) => {
    setPresetId(null);
    if (simARef.current.simSeconds >= 5) {
      setModifiedMidRun(true);
    }
    if (which === 'A') {
      setConfigA((prev) => {
        const next = updater(simARef.current, prev);
        return { ...next, label: formatCompareConfigLabel(next) };
      });
    } else {
      setConfigB((prev) => {
        const next = updater(simBRef.current, prev);
        return { ...next, label: formatCompareConfigLabel(next) };
      });
    }
    setTickVersion((v) => v + 1);
  };

  const verdict = evaluateComparisonVerdict(
    simARef.current,
    simBRef.current,
    configA,
    configB
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-3 py-2 shadow-2xs backdrop-blur-xs sm:px-4">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToSandbox}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <Sliders className="h-3.5 w-3.5 text-slate-500" />
              <span>Single Sandbox</span>
            </button>
            <div className="flex items-center gap-1.5 pl-1">
              <GitCompareArrows className="h-4 w-4 text-indigo-600" />
              <h1 className="text-xs font-bold tracking-tight text-slate-900 sm:text-sm">
                Dual Comparison Mode (A vs B)
              </h1>
              <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 md:inline">
                Autopilot · Seed #{env.seed}
              </span>
            </div>
          </div>

          {/* Playback & Benchmark Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
              {formatTimer(simARef.current.simSeconds)}
            </span>

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {([1, 2, 5] as SimSpeed[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                    speed === s
                      ? 'bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold shadow-2xs ${
                isPlaying
                  ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3 w-3" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" /> Resume
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleFastForward}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-slate-800"
            >
              <FastForward className="h-3 w-3" />
              Fast-Run +60s
            </button>

            <button
              type="button"
              onClick={() => rebuildPair(env, configA, configB)}
              title="Restart both twins from 00:00 with the exact same seed"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden xl:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={() =>
                rebuildPair(
                  { ...env, seed: generateRandomSeed() },
                  configA,
                  configB
                )
              }
              title="Restart both twins with a fresh random demand seed"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3 w-3" />
              <span className="hidden xl:inline">New Seed</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 px-3 py-4 sm:px-4">
        {/* Preset Selector + Shared Environment Bar */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              Benchmark Presets:
            </span>
            {COMPARE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset.id)}
                title={preset.description}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  presetId === preset.id
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {preset.shortTitle}
              </button>
            ))}
            {presetId === null && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                Custom Config
              </span>
            )}
          </div>

          {modifiedMidRun && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-[11px] text-amber-900">
              <span>
                Configs changed mid-run — cumulative KPIs blend results before
                and after your changes.
              </span>
              <button
                type="button"
                onClick={() => rebuildPair(env, configA, configB)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 transition-colors hover:bg-amber-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset from 00:00
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5 text-[11px]">
            {/* Shared Layout & Order Rate */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                <span>Layout</span>
                <select
                  value={env.layoutId}
                  onChange={(e) =>
                    handleSharedEnvChange({
                      layoutId: e.target.value as LayoutId,
                    })
                  }
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800"
                >
                  {LAYOUT_OPTIONS.map((id) => (
                    <option key={id} value={id}>
                      {LAYOUT_META[id].name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                <span>Order Rate</span>
                <input
                  type="range"
                  min={6}
                  max={40}
                  step={1}
                  value={env.orderRatePerMin}
                  onChange={(e) =>
                    handleSharedEnvChange({
                      orderRatePerMin: Number(e.target.value),
                    })
                  }
                  className="h-1.5 w-24 accent-indigo-600"
                />
                <span className="w-16 font-mono font-semibold text-indigo-700 tabular-nums">
                  {env.orderRatePerMin}
                  {env.flashSaleActive ? ' (3x)' : ''}/min
                </span>
              </label>
            </div>

            {/* Shared Chaos Injectors */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  handleSharedEnvChange({
                    flashSaleActive: !env.flashSaleActive,
                  })
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                  env.flashSaleActive
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flame className="h-3 w-3" />
                3x Surge
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSharedEnvChange({
                    ghostStockRate: env.ghostStockRate > 0 ? 0 : 0.25,
                  })
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                  env.ghostStockRate > 0
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Zap className="h-3 w-3" />
                Ghost 25%
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSharedEnvChange({
                    scannerLatencyMs: env.scannerLatencyMs > 0 ? 0 : 2200,
                  })
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                  env.scannerLatencyMs > 0
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Wifi className="h-3 w-3" />
                Scanner Lag
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSharedEnvChange({
                    dock1Delayed: !env.dock1Delayed,
                  })
                }
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                  env.dock1Delayed
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Truck className="h-3 w-3" />
                DOCK-1 Hold
              </button>

              <button
                type="button"
                onClick={handleDropSyncedHazard}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
              >
                <Ban className="h-3 w-3" />
                + Spill Both
              </button>

              <div className="mx-1 hidden h-4 w-px bg-slate-200 sm:block" />

              {(
                [
                  ['heatmap', 'Heatmap'],
                  ['abcSlotting', 'ABC'],
                  ['pathTrails', 'Trails'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`rounded-md border px-1.5 py-1 text-[10px] font-semibold ${
                    overlays[key]
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Side-by-Side Live Digital Twins */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Twin A */}
          <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm">
            <TwinPaneHeader
              accent="blue"
              tag="A"
              config={configA}
              metrics={simARef.current.metrics}
              isReslotted={simARef.current.isReslotted}
              onChangePicking={(p) =>
                updateTwin('A', (s, c) => {
                  setPickingStrategy(s, p);
                  return { ...c, pickingStrategy: p };
                })
              }
              onChangeAllocation={(a) =>
                updateTwin('A', (s, c) => {
                  setAllocationStrategy(s, a);
                  return { ...c, allocationStrategy: a };
                })
              }
              onChangeRouting={(r) =>
                updateTwin('A', (s, c) => {
                  setRoutingAlgorithm(s, r);
                  return { ...c, routingAlgorithm: r };
                })
              }
              onAutoReslot={() =>
                updateTwin('A', (s, c) => {
                  runAutoReslot(s);
                  return { ...c, autoReslot: true };
                })
              }
              onToggleGuardrail={(key) =>
                updateTwin('A', (s, c) => {
                  toggleResilience(s, key);
                  return { ...c, resilience: { ...s.resilience } };
                })
              }
            />
            <div className="h-[340px] w-full xl:h-[390px]">
              <WarehouseCanvas
                simRef={simARef}
                overlays={overlays}
                selectedEntity={null}
                onSelectEntity={NOOP}
                blockAisleMode={false}
                safeInsets={COMPARE_INSETS}
                onToggleAisleBlock={NOOP}
                isPlaying={isPlaying}
                maxDpr={1.5}
              />
            </div>
          </div>

          {/* Twin B */}
          <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
            <TwinPaneHeader
              accent="emerald"
              tag="B"
              config={configB}
              metrics={simBRef.current.metrics}
              isReslotted={simBRef.current.isReslotted}
              onChangePicking={(p) =>
                updateTwin('B', (s, c) => {
                  setPickingStrategy(s, p);
                  return { ...c, pickingStrategy: p };
                })
              }
              onChangeAllocation={(a) =>
                updateTwin('B', (s, c) => {
                  setAllocationStrategy(s, a);
                  return { ...c, allocationStrategy: a };
                })
              }
              onChangeRouting={(r) =>
                updateTwin('B', (s, c) => {
                  setRoutingAlgorithm(s, r);
                  return { ...c, routingAlgorithm: r };
                })
              }
              onAutoReslot={() =>
                updateTwin('B', (s, c) => {
                  runAutoReslot(s);
                  return { ...c, autoReslot: true };
                })
              }
              onToggleGuardrail={(key) =>
                updateTwin('B', (s, c) => {
                  toggleResilience(s, key);
                  return { ...c, resilience: { ...s.resilience } };
                })
              }
            />
            <div className="h-[340px] w-full xl:h-[390px]">
              <WarehouseCanvas
                simRef={simBRef}
                overlays={overlays}
                selectedEntity={null}
                onSelectEntity={NOOP}
                blockAisleMode={false}
                safeInsets={COMPARE_INSETS}
                onToggleAisleBlock={NOOP}
                isPlaying={isPlaying}
                maxDpr={1.5}
              />
            </div>
          </div>
        </div>

        {/* Multi-Perspective Analytics Verdict & Export */}
        <ComparisonAnalyticsPanel
          verdict={verdict}
          env={env}
          configA={configA}
          configB={configB}
          simSeconds={simARef.current.simSeconds}
        />
      </main>
    </div>
  );
}
