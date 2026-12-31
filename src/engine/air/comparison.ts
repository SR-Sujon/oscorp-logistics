import { DEFAULT_SIM_SEED } from '../prng';
import {
  appendAirEvent,
  createInitialAirSimulation,
  runAirBayOptimization,
  stepAirSimulation,
  toggleChillerOutage,
  toggleCustomsEdiOutage,
  toggleExpressSurge,
  toggleFogGroundStop,
  triggerLoaderFault,
} from './simulation';
import type {
  AirLayoutId,
  AirResilienceConfig,
  AirSimulationState,
  BayAllocationStrategy,
  ScreeningPolicy,
  StandDispatchStrategy,
} from './types';

export type AirComparePresetId =
  | 'ZONE_VS_NEAREST'
  | 'SPX_VS_STANDARD'
  | 'GUARDRAILS_UNDER_WAVE'
  | 'REGIONAL_VS_MEGA';

export interface AirCompareConfig {
  layoutId: AirLayoutId;
  standDispatch: StandDispatchStrategy;
  bayAllocation: BayAllocationStrategy;
  screeningPolicy: ScreeningPolicy;
  optimizedOnStart: boolean;
  resilience: AirResilienceConfig;
}

export interface AirComparePreset {
  id: AirComparePresetId;
  title: string;
  subtitle: string;
  arrivalRate: number;
  startSurge: boolean;
  startFog: boolean;
  a: AirCompareConfig;
  b: AirCompareConfig;
}

export interface AirPerspectiveScore {
  id: string;
  label: string;
  aValue: string;
  bValue: string;
  winner: 'A' | 'B' | 'TIE';
  reason: string;
}

export interface AirComparisonVerdict {
  overallWinner: 'A' | 'B' | 'TIE';
  aWins: number;
  bWins: number;
  summary: string;
  perspectives: AirPerspectiveScore[];
}

export const AIR_COMPARE_PRESETS: AirComparePreset[] = [
  {
    id: 'ZONE_VS_NEAREST',
    title: 'Nearest vs. Zone-Segregated ETV Bays',
    subtitle: 'See how proper Pharma & DGR zoning protects cold-chain SLA',
    arrivalRate: 8,
    startSurge: false,
    startFog: false,
    a: {
      layoutId: 'PHARMA_COLD_HUB',
      standDispatch: 'FIFO',
      bayAllocation: 'NEAREST',
      screeningPolicy: 'STANDARD',
      optimizedOnStart: false,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
    b: {
      layoutId: 'PHARMA_COLD_HUB',
      standDispatch: 'EARLIEST_STD',
      bayAllocation: 'ZONE_SEGREGATED',
      screeningPolicy: 'STANDARD',
      optimizedOnStart: true,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
  },
  {
    id: 'SPX_VS_STANDARD',
    title: 'Standard X-Ray vs. SPX Fast-Track',
    subtitle: 'Benchmark screening dwell & export flow under load',
    arrivalRate: 10,
    startSurge: false,
    startFog: false,
    a: {
      layoutId: 'INTL_GATEWAY',
      standDispatch: 'FIFO',
      bayAllocation: 'ZONE_SEGREGATED',
      screeningPolicy: 'STANDARD',
      optimizedOnStart: false,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
    b: {
      layoutId: 'INTL_GATEWAY',
      standDispatch: 'EARLIEST_STD',
      bayAllocation: 'FLIGHT_WAVE',
      screeningPolicy: 'SPX_FAST_TRACK',
      optimizedOnStart: true,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
  },
  {
    id: 'GUARDRAILS_UNDER_WAVE',
    title: 'Guardrails OFF vs. ON (3× Surge + Fog)',
    subtitle: 'Stress-test self-healing resilience under disruptions',
    arrivalRate: 12,
    startSurge: true,
    startFog: true,
    a: {
      layoutId: 'INTL_GATEWAY',
      standDispatch: 'FIFO',
      bayAllocation: 'NEAREST',
      screeningPolicy: 'STANDARD',
      optimizedOnStart: false,
      resilience: {
        dynamicGseEtvRebalance: false,
        idempotentEdiRetryDlq: false,
        tdasDockBackpressure: false,
      },
    },
    b: {
      layoutId: 'INTL_GATEWAY',
      standDispatch: 'PRIORITY_CARGO',
      bayAllocation: 'ZONE_SEGREGATED',
      screeningPolicy: 'SPX_FAST_TRACK',
      optimizedOnStart: true,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
  },
  {
    id: 'REGIONAL_VS_MEGA',
    title: 'Regional Express vs. Mega Express Hub',
    subtitle: 'Compare 1-ETV regional throughput vs. dual high-speed ETVs',
    arrivalRate: 11,
    startSurge: true,
    startFog: false,
    a: {
      layoutId: 'REGIONAL_EXPRESS',
      standDispatch: 'FIFO',
      bayAllocation: 'ZONE_SEGREGATED',
      screeningPolicy: 'LOAD_BALANCED',
      optimizedOnStart: false,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
    b: {
      layoutId: 'MEGA_EXPRESS_HUB',
      standDispatch: 'EARLIEST_STD',
      bayAllocation: 'FLIGHT_WAVE',
      screeningPolicy: 'SPX_FAST_TRACK',
      optimizedOnStart: true,
      resilience: {
        dynamicGseEtvRebalance: true,
        idempotentEdiRetryDlq: true,
        tdasDockBackpressure: true,
      },
    },
  },
];

function buildTwin(
  cfg: AirCompareConfig,
  preset: AirComparePreset,
  seed: number
): AirSimulationState {
  const sim = createInitialAirSimulation(cfg.layoutId, {
    seed,
    scramble: !cfg.optimizedOnStart,
  });
  sim.cms.standDispatch = cfg.standDispatch;
  sim.cms.bayAllocation = cfg.bayAllocation;
  sim.cms.screeningPolicy = cfg.screeningPolicy;
  sim.resilience = { ...cfg.resilience };
  sim.truckArrivalRatePerMin = preset.arrivalRate;
  if (cfg.optimizedOnStart) runAirBayOptimization(sim);
  if (preset.startSurge) {
    toggleExpressSurge(sim, (t, m, e) => appendAirEvent(sim, t, m, e));
  }
  if (preset.startFog) {
    toggleFogGroundStop(sim, (t, m, e) => appendAirEvent(sim, t, m, e));
  }
  return sim;
}

export function createAirComparisonPair(
  preset: AirComparePreset,
  seed: number = DEFAULT_SIM_SEED
): { a: AirSimulationState; b: AirSimulationState } {
  return {
    a: buildTwin(preset.a, preset, seed),
    b: buildTwin(preset.b, preset, seed),
  };
}

export function stepAirComparisonPair(
  a: AirSimulationState,
  b: AirSimulationState,
  dt: number
): void {
  stepAirSimulation(a, dt);
  stepAirSimulation(b, dt);
}

export function fastForwardAirComparison(
  a: AirSimulationState,
  b: AirSimulationState,
  seconds = 60
): void {
  const step = 0.05;
  const ticks = Math.round(seconds / step);
  for (let i = 0; i < ticks; i++) {
    const skip = i < ticks - 1 && i % 20 !== 0;
    stepAirSimulation(a, step, { skipMetrics: skip });
    stepAirSimulation(b, step, { skipMetrics: skip });
  }
}

export function applySharedAirFault(
  a: AirSimulationState,
  b: AirSimulationState,
  fault: 'FOG' | 'LOADER' | 'EDI' | 'CHILLER' | 'SURGE'
): void {
  for (const s of [a, b]) {
    const emit = (t: Parameters<typeof appendAirEvent>[1], m: string, e?: string) =>
      appendAirEvent(s, t, m, e);
    if (fault === 'FOG') toggleFogGroundStop(s, emit);
    else if (fault === 'LOADER') triggerLoaderFault(s, undefined, emit);
    else if (fault === 'EDI') toggleCustomsEdiOutage(s, emit);
    else if (fault === 'CHILLER') toggleChillerOutage(s, emit);
    else if (fault === 'SURGE') toggleExpressSurge(s, emit);
  }
}

export function formatAirCompareLabel(cfg: AirCompareConfig): string {
  return `${cfg.bayAllocation} · ${cfg.screeningPolicy}`;
}

export function evaluateAirComparisonVerdict(
  a: AirSimulationState,
  b: AirSimulationState
): AirComparisonVerdict {
  const cmpHigher = (va: number, vb: number): 'A' | 'B' | 'TIE' =>
    Math.abs(va - vb) <= 0.01 ? 'TIE' : va > vb ? 'A' : 'B';
  const cmpLower = (va: number, vb: number): 'A' | 'B' | 'TIE' =>
    Math.abs(va - vb) <= 0.01 ? 'TIE' : va < vb ? 'A' : 'B';

  const perspectives: AirPerspectiveScore[] = [
    {
      id: 'throughput',
      label: 'Cargo Throughput',
      aValue: `${a.metrics.uldsHandled} ULDs`,
      bValue: `${b.metrics.uldsHandled} ULDs`,
      winner: cmpHigher(a.metrics.uldsHandled, b.metrics.uldsHandled),
      reason: 'Total ULDs moved through loaders & ramp',
    },
    {
      id: 'turnaround',
      label: 'Turnaround SLA',
      aValue: `${a.metrics.turnaroundSlaPct}%`,
      bValue: `${b.metrics.turnaroundSlaPct}%`,
      winner: cmpHigher(a.metrics.turnaroundSlaPct, b.metrics.turnaroundSlaPct),
      reason: 'Flights departing within STD slot',
    },
    {
      id: 'screening',
      label: 'Screening Dwell',
      aValue: `${a.metrics.avgScreeningDwellSec}s`,
      bValue: `${b.metrics.avgScreeningDwellSec}s`,
      winner:
        a.metrics.avgScreeningDwellSec === 0 && b.metrics.avgScreeningDwellSec === 0
          ? 'TIE'
          : cmpLower(a.metrics.avgScreeningDwellSec || 999, b.metrics.avgScreeningDwellSec || 999),
      reason: 'Faster X-Ray / SPX clearance protects build-up',
    },
    {
      id: 'cold',
      label: 'Cold-Chain Integrity',
      aValue: `${a.metrics.coldChainSlaPct}%`,
      bValue: `${b.metrics.coldChainSlaPct}%`,
      winner: cmpHigher(a.metrics.coldChainSlaPct, b.metrics.coldChainSlaPct),
      reason: 'CEIV Pharma RKN bays held ≤ +8.0°C',
    },
    {
      id: 'truck',
      label: 'Truck Turnaround',
      aValue: `${a.metrics.avgTruckTurnSec}s`,
      bValue: `${b.metrics.avgTruckTurnSec}s`,
      winner:
        a.metrics.avgTruckTurnSec === 0 && b.metrics.avgTruckTurnSec === 0
          ? 'TIE'
          : cmpLower(a.metrics.avgTruckTurnSec || 999, b.metrics.avgTruckTurnSec || 999),
      reason: 'Faster TDAS landside dock turn to warehouses',
    },
    {
      id: 'dlq',
      label: 'Customs DLQ Health',
      aValue: `${a.metrics.dlqPending} pending`,
      bValue: `${b.metrics.dlqPending} pending`,
      winner: cmpLower(a.metrics.dlqPending, b.metrics.dlqPending),
      reason: 'Zero stuck e-AWB messages improves release speed',
    },
  ];

  const aWins = perspectives.filter((p) => p.winner === 'A').length;
  const bWins = perspectives.filter((p) => p.winner === 'B').length;
  const overallWinner: 'A' | 'B' | 'TIE' =
    aWins > bWins ? 'A' : bWins > aWins ? 'B' : 'TIE';

  const summary =
    overallWinner === 'TIE'
      ? `Both terminals are tied across ${perspectives.length} air cargo dimensions.`
      : `Terminal ${overallWinner} leads ${overallWinner === 'A' ? aWins : bWins}–${overallWinner === 'A' ? bWins : aWins} across operational KPIs.`;

  return { overallWinner, aWins, bWins, summary, perspectives };
}

export function exportAirComparisonCsv(
  a: AirSimulationState,
  b: AirSimulationState
): string {
  const verdict = evaluateAirComparisonVerdict(a, b);
  const rows = [
    ['Metric', 'Terminal A', 'Terminal B', 'Winner'],
    ...verdict.perspectives.map((p) => [p.label, p.aValue, p.bValue, p.winner]),
  ];
  return rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
}

export function exportAirComparisonJson(
  preset: AirComparePreset,
  a: AirSimulationState,
  b: AirSimulationState
): string {
  return JSON.stringify(
    {
      presetId: preset.id,
      simSeconds: Math.round(a.simSeconds),
      terminalA: { layout: a.layoutId, metrics: a.metrics },
      terminalB: { layout: b.layoutId, metrics: b.metrics },
      verdict: evaluateAirComparisonVerdict(a, b),
    },
    null,
    2
  );
}
