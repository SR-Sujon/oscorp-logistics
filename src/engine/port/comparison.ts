import { DEFAULT_SIM_SEED } from '../prng';
import {
  appendPortEvent,
  createInitialPortSimulation,
  runPortYardGrooming,
  stepPortSimulation,
  toggleCustomsEdiOutage,
  toggleDrayageSurge,
  toggleHighWind,
  triggerStsCraneFault,
} from './simulation';
import type {
  CraneDispatchStrategy,
  PortLayoutId,
  PortResilienceConfig,
  PortSimulationState,
  StackingStrategy,
  TractorPoolingMode,
} from './types';

export type PortComparePresetId =
  | 'STACKING_REHANDLES'
  | 'DUAL_CYCLE_POOLING'
  | 'GUARDRAILS_UNDER_SURGE'
  | 'FEEDER_VS_RMG';

export interface PortCompareConfig {
  layoutId: PortLayoutId;
  stackingStrategy: StackingStrategy;
  craneDispatch: CraneDispatchStrategy;
  tractorPooling: TractorPoolingMode;
  groomedOnStart: boolean;
  resilience: PortResilienceConfig;
}

export interface PortComparePreset {
  id: PortComparePresetId;
  title: string;
  subtitle: string;
  arrivalRate: number;
  startSurge: boolean;
  startWind: boolean;
  a: PortCompareConfig;
  b: PortCompareConfig;
}

export interface PortPerspectiveScore {
  id: string;
  label: string;
  aValue: string;
  bValue: string;
  winner: 'A' | 'B' | 'TIE';
  reason: string;
}

export interface PortComparisonVerdict {
  overallWinner: 'A' | 'B' | 'TIE';
  aWins: number;
  bWins: number;
  summary: string;
  perspectives: PortPerspectiveScore[];
}

export const PORT_COMPARE_PRESETS: PortComparePreset[] = [
  {
    id: 'STACKING_REHANDLES',
    title: 'Nearest vs. Departure-Aware Stacking',
    subtitle: 'See how smart 3D stacking slashes rehandles',
    arrivalRate: 7,
    startSurge: false,
    startWind: false,
    a: {
      layoutId: 'FEEDER_PORT',
      stackingStrategy: 'NEAREST',
      craneDispatch: 'FIFO_BERTH',
      tractorPooling: 'DEDICATED',
      groomedOnStart: false,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
    b: {
      layoutId: 'FEEDER_PORT',
      stackingStrategy: 'DEPARTURE_AWARE',
      craneDispatch: 'FIFO_BERTH',
      tractorPooling: 'DEDICATED',
      groomedOnStart: true,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
  },
  {
    id: 'DUAL_CYCLE_POOLING',
    title: 'Single-Cycle vs. Dual-Cycling + Pooled ITVs',
    subtitle: 'Benchmark GMPH & crane throughput',
    arrivalRate: 8,
    startSurge: false,
    startWind: false,
    a: {
      layoutId: 'DEEPWATER_HUB',
      stackingStrategy: 'SEGREGATED',
      craneDispatch: 'FIFO_BERTH',
      tractorPooling: 'DEDICATED',
      groomedOnStart: false,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
    b: {
      layoutId: 'DEEPWATER_HUB',
      stackingStrategy: 'DEPARTURE_AWARE',
      craneDispatch: 'DUAL_CYCLING',
      tractorPooling: 'POOLED',
      groomedOnStart: true,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
  },
  {
    id: 'GUARDRAILS_UNDER_SURGE',
    title: 'Guardrails OFF vs. ON (3× Surge + Wind)',
    subtitle: 'Measure TAS backpressure & dynamic crane rebalancing',
    arrivalRate: 9,
    startSurge: true,
    startWind: true,
    a: {
      layoutId: 'INTERMODAL_GATEWAY',
      stackingStrategy: 'SEGREGATED',
      craneDispatch: 'SHORTEST_TURNAROUND',
      tractorPooling: 'POOLED',
      groomedOnStart: false,
      resilience: {
        dynamicCraneRebalance: false,
        idempotentEdiRetryDlq: false,
        tasAppointmentBackpressure: false,
      },
    },
    b: {
      layoutId: 'INTERMODAL_GATEWAY',
      stackingStrategy: 'DEPARTURE_AWARE',
      craneDispatch: 'DUAL_CYCLING',
      tractorPooling: 'POOLED',
      groomedOnStart: true,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
  },
  {
    id: 'FEEDER_VS_RMG',
    title: 'Feeder Port vs. Automated RMG Hub',
    subtitle: 'Compare classic RTG/ITV vs 5-tier automated RMG/AGV',
    arrivalRate: 8,
    startSurge: false,
    startWind: false,
    a: {
      layoutId: 'FEEDER_PORT',
      stackingStrategy: 'SEGREGATED',
      craneDispatch: 'FIFO_BERTH',
      tractorPooling: 'DEDICATED',
      groomedOnStart: false,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
    b: {
      layoutId: 'AUTOMATED_RMG',
      stackingStrategy: 'DEPARTURE_AWARE',
      craneDispatch: 'DUAL_CYCLING',
      tractorPooling: 'POOLED',
      groomedOnStart: true,
      resilience: {
        dynamicCraneRebalance: true,
        idempotentEdiRetryDlq: true,
        tasAppointmentBackpressure: true,
      },
    },
  },
];

export function formatPortCompareLabel(cfg: PortCompareConfig): string {
  const stackShort =
    cfg.stackingStrategy === 'DEPARTURE_AWARE'
      ? 'Dep-Aware'
      : cfg.stackingStrategy === 'SEGREGATED'
        ? 'Segregated'
        : 'Nearest';
  const craneShort =
    cfg.craneDispatch === 'DUAL_CYCLING'
      ? 'Dual-Cycle'
      : cfg.craneDispatch === 'SHORTEST_TURNAROUND'
        ? 'Short-Turn'
        : 'FIFO';
  const poolShort = cfg.tractorPooling === 'POOLED' ? 'Pooled' : 'Dedicated';
  const guardCount = Object.values(cfg.resilience).filter(Boolean).length;
  return `${stackShort} · ${craneShort} · ${poolShort}${guardCount === 0 ? ' · Guardrails OFF' : ''}`;
}

function buildTwin(
  cfg: PortCompareConfig,
  seed: number,
  arrivalRate: number,
  startSurge: boolean,
  startWind: boolean
): PortSimulationState {
  const sim = createInitialPortSimulation(cfg.layoutId, {
    seed,
    manualOperations: false,
    scrambleYard: !cfg.groomedOnStart,
  });
  sim.truckArrivalRatePerMin = arrivalRate;
  sim.tos.stackingStrategy = cfg.stackingStrategy;
  sim.tos.craneDispatch = cfg.craneDispatch;
  sim.tos.tractorPooling = cfg.tractorPooling;
  sim.resilience = { ...cfg.resilience };
  if (cfg.groomedOnStart) {
    runPortYardGrooming(sim);
  }
  const emit = (t: Parameters<typeof appendPortEvent>[1], m: string, e?: string) =>
    appendPortEvent(sim, t, m, e);
  if (startSurge) toggleDrayageSurge(sim, emit);
  if (startWind) toggleHighWind(sim, emit);
  return sim;
}

export function createPortComparisonPair(
  preset: PortComparePreset,
  seed = DEFAULT_SIM_SEED
): { a: PortSimulationState; b: PortSimulationState; seed: number } {
  return {
    a: buildTwin(preset.a, seed, preset.arrivalRate, preset.startSurge, preset.startWind),
    b: buildTwin(preset.b, seed, preset.arrivalRate, preset.startSurge, preset.startWind),
    seed,
  };
}

export function stepPortComparisonPair(
  a: PortSimulationState,
  b: PortSimulationState,
  dtSec: number,
  options?: { skipMetrics?: boolean }
): void {
  stepPortSimulation(a, dtSec, options);
  stepPortSimulation(b, dtSec, options);
}

export function fastForwardPortComparison(
  a: PortSimulationState,
  b: PortSimulationState,
  seconds = 60
): void {
  const dt = 1 / 15;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    stepPortComparisonPair(a, b, dt, { skipMetrics: i < steps - 1 });
  }
}

export function applySharedPortFault(
  a: PortSimulationState,
  b: PortSimulationState,
  fault: 'WIND' | 'CRANE' | 'EDI' | 'SURGE'
): void {
  const emitA = (t: Parameters<typeof appendPortEvent>[1], m: string, e?: string) =>
    appendPortEvent(a, t, m, e);
  const emitB = (t: Parameters<typeof appendPortEvent>[1], m: string, e?: string) =>
    appendPortEvent(b, t, m, e);
  if (fault === 'WIND') {
    toggleHighWind(a, emitA);
    toggleHighWind(b, emitB);
  } else if (fault === 'CRANE') {
    triggerStsCraneFault(a, undefined, emitA);
    triggerStsCraneFault(b, undefined, emitB);
  } else if (fault === 'EDI') {
    toggleCustomsEdiOutage(a, emitA);
    toggleCustomsEdiOutage(b, emitB);
  } else {
    toggleDrayageSurge(a, emitA);
    toggleDrayageSurge(b, emitB);
  }
}

export function evaluatePortComparisonVerdict(
  a: PortSimulationState,
  b: PortSimulationState
): PortComparisonVerdict {
  const p: PortPerspectiveScore[] = [];

  const cmpHigher = (
    id: string,
    label: string,
    av: number,
    bv: number,
    fmt: (n: number) => string,
    reason: string
  ) => {
    const winner: 'A' | 'B' | 'TIE' = av === bv ? 'TIE' : av > bv ? 'A' : 'B';
    p.push({ id, label, aValue: fmt(av), bValue: fmt(bv), winner, reason });
  };
  const cmpLower = (
    id: string,
    label: string,
    av: number,
    bv: number,
    fmt: (n: number) => string,
    reason: string
  ) => {
    const winner: 'A' | 'B' | 'TIE' = av === bv ? 'TIE' : av < bv ? 'A' : 'B';
    p.push({ id, label, aValue: fmt(av), bValue: fmt(bv), winner, reason });
  };

  cmpHigher(
    'gmph',
    'Throughput (GMPH)',
    a.metrics.gmph,
    b.metrics.gmph,
    (n) => `${n} moves/hr`,
    'Higher gross crane & gate moves per hour'
  );
  cmpHigher(
    'sla',
    'Berth SLA',
    a.metrics.berthSlaPct,
    b.metrics.berthSlaPct,
    (n) => `${n}%`,
    'Share of vessels departing within cutoff window'
  );
  cmpLower(
    'rehandle',
    'Rehandle Rate',
    a.metrics.rehandleRatePct,
    b.metrics.rehandleRatePct,
    (n) => `${n}%`,
    'Lower reshuffle rate means fewer wasted gantry moves'
  );
  cmpLower(
    'ttt',
    'Truck Turn Time',
    a.metrics.avgTruckTurnSec || 999,
    b.metrics.avgTruckTurnSec || 999,
    (n) => (n >= 999 ? '—' : `${n.toFixed(1)}s`),
    'Faster landside gate-in to gate-out turnaround'
  );
  cmpHigher(
    'dual',
    'Dual-Cycle Efficiency',
    a.metrics.dualCyclesCompleted,
    b.metrics.dualCyclesCompleted,
    (n) => `${n} cycles`,
    'Combined import discharge + export load crane swings'
  );
  cmpLower(
    'resilience',
    'Fault Resilience (DLQ)',
    a.metrics.dlqPending + a.metrics.activeExceptions,
    b.metrics.dlqPending + b.metrics.activeExceptions,
    (n) => `${n} open`,
    'Fewer unresolved EDI DLQ messages & active exceptions'
  );

  const aWins = p.filter((x) => x.winner === 'A').length;
  const bWins = p.filter((x) => x.winner === 'B').length;
  const overallWinner: 'A' | 'B' | 'TIE' =
    aWins === bWins ? 'TIE' : aWins > bWins ? 'A' : 'B';

  const summary =
    overallWinner === 'TIE'
      ? `Dead heat (${aWins}–${bWins}) after ${Math.round(a.simSeconds)}s — try Fast-Run +60s or trigger a shared fault.`
      : `Terminal ${overallWinner} leads ${Math.max(aWins, bWins)}–${Math.min(aWins, bWins)} across the 6 maritime KPIs.`;

  return { overallWinner, aWins, bWins, summary, perspectives: p };
}

export function exportPortComparisonCsv(
  a: PortSimulationState,
  b: PortSimulationState,
  verdict: PortComparisonVerdict
): string {
  const rows = [
    ['Metric', 'Terminal A', 'Terminal B', 'Winner'],
    ...verdict.perspectives.map((p) => [p.label, p.aValue, p.bValue, p.winner]),
    ['TEU Handled', String(a.teuHandled), String(b.teuHandled), ''],
    ['Total Rehandles', String(a.totalRehandles), String(b.totalRehandles), ''],
  ];
  return rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
}

export function exportPortComparisonJson(
  a: PortSimulationState,
  b: PortSimulationState,
  verdict: PortComparisonVerdict
): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      simSeconds: Math.round(a.simSeconds),
      verdict,
      terminalA: { layout: a.layoutId, tos: a.tos, metrics: a.metrics },
      terminalB: { layout: b.layoutId, tos: b.tos, metrics: b.metrics },
    },
    null,
    2
  );
}
