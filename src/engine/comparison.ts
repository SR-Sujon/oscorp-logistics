import {
  createInitialSimulation,
  refreshSimulationMetrics,
  runAutoReslot,
  setAllocationStrategy,
  setOrderRate,
  setPickingStrategy,
  setRoutingAlgorithm,
  stepSimulation,
  toggleDockDelay,
  toggleFlashSale,
} from './simulation';
import type {
  AllocationStrategy,
  LayoutId,
  PickingStrategy,
  ResilienceConfig,
  RoutingAlgorithm,
  SimulationState,
} from './types';

export interface CompareConfig {
  label: string;
  pickingStrategy: PickingStrategy;
  allocationStrategy: AllocationStrategy;
  routingAlgorithm: RoutingAlgorithm;
  autoReslot: boolean;
  resilience: ResilienceConfig;
}

const PICKING_LABELS: Record<PickingStrategy, string> = {
  SINGLE: 'Single',
  BATCH: 'Batch',
  WAVE: 'Wave',
  ZONE: 'Zone',
};

const ALLOC_LABELS: Record<AllocationStrategy, string> = {
  FIFO: 'FIFO',
  FEFO: 'FEFO',
  NEAREST: 'Nearest',
};

const ROUTE_LABELS: Record<RoutingAlgorithm, string> = {
  ASTAR: 'A*',
  CONGESTION_ASTAR: 'C-A*',
  SSHAPE: 'S-Shape',
};

export function formatCompareConfigLabel(
  config: Omit<CompareConfig, 'label'> | CompareConfig
): string {
  const parts = [
    PICKING_LABELS[config.pickingStrategy],
    ALLOC_LABELS[config.allocationStrategy],
    ROUTE_LABELS[config.routingAlgorithm],
  ];
  if (config.autoReslot) {
    parts.push('ABC');
  }
  const onCount =
    (config.resilience.waveBackpressure ? 1 : 0) +
    (config.resilience.dynamicRerouting ? 1 : 0) +
    (config.resilience.idempotentRetryDlq ? 1 : 0);
  if (onCount === 0) {
    parts.push('Guardrails OFF');
  } else if (onCount < 3) {
    parts.push(`${onCount}/3 Guardrails`);
  }
  return parts.join(' · ');
}

export interface SharedCompareEnvironment {
  layoutId: LayoutId;
  orderRatePerMin: number;
  flashSaleActive: boolean;
  ghostStockRate: number;
  scannerLatencyMs: number;
  dock1Delayed: boolean;
  seed: number;
}

export type ComparePresetId =
  | 'SLOTTING_PICKING'
  | 'WAVE_VS_ZONE'
  | 'CHAOS_RESILIENCE'
  | 'ALLOCATION_SPEED';

export interface ComparePreset {
  id: ComparePresetId;
  title: string;
  shortTitle: string;
  description: string;
  env: SharedCompareEnvironment;
  configA: CompareConfig;
  configB: CompareConfig;
}

export const COMPARE_PRESETS: ComparePreset[] = [
  {
    id: 'SLOTTING_PICKING',
    title: 'Picking & Slotting Showdown',
    shortTitle: 'Slotting & Picking',
    description:
      'Baseline Single + FIFO + A* vs. Batch + Nearest + Congestion A* + Auto-Reslot on Classic.',
    env: {
      layoutId: 'CLASSIC',
      orderRatePerMin: 24,
      flashSaleActive: false,
      ghostStockRate: 0,
      scannerLatencyMs: 0,
      dock1Delayed: false,
      seed: 491337,
    },
    configA: {
      label: 'Single · FIFO · A*',
      pickingStrategy: 'SINGLE',
      allocationStrategy: 'FIFO',
      routingAlgorithm: 'ASTAR',
      autoReslot: false,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
    configB: {
      label: 'Batch · Nearest · C-A* · ABC',
      pickingStrategy: 'BATCH',
      allocationStrategy: 'NEAREST',
      routingAlgorithm: 'CONGESTION_ASTAR',
      autoReslot: true,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
  },
  {
    id: 'WAVE_VS_ZONE',
    title: 'Wave vs. Zone Architecture',
    shortTitle: 'Wave vs. Zone',
    description:
      'Compare timed Wave batches against parallel Zone A/B/C picking on Split-Wing.',
    env: {
      layoutId: 'SPLIT_WING',
      orderRatePerMin: 26,
      flashSaleActive: false,
      ghostStockRate: 0,
      scannerLatencyMs: 0,
      dock1Delayed: false,
      seed: 774211,
    },
    configA: {
      label: 'Wave · FIFO · A* · ABC',
      pickingStrategy: 'WAVE',
      allocationStrategy: 'FIFO',
      routingAlgorithm: 'ASTAR',
      autoReslot: true,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
    configB: {
      label: 'Zone · Nearest · C-A* · ABC',
      pickingStrategy: 'ZONE',
      allocationStrategy: 'NEAREST',
      routingAlgorithm: 'CONGESTION_ASTAR',
      autoReslot: true,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
  },
  {
    id: 'CHAOS_RESILIENCE',
    title: 'Black Friday 3x + Chaos Survival',
    shortTitle: 'Chaos Survival',
    description:
      'Identical strategy under 3x surge, 25% ghost stock & 2200ms scanner lag — Guardrails OFF vs. ON.',
    env: {
      layoutId: 'CROSS_DOCK',
      orderRatePerMin: 20,
      flashSaleActive: true,
      ghostStockRate: 0.25,
      scannerLatencyMs: 2200,
      dock1Delayed: false,
      seed: 902107,
    },
    configA: {
      label: 'Single · Nearest · A* · ABC · Guardrails OFF',
      pickingStrategy: 'SINGLE',
      allocationStrategy: 'NEAREST',
      routingAlgorithm: 'ASTAR',
      autoReslot: true,
      resilience: {
        waveBackpressure: false,
        dynamicRerouting: false,
        idempotentRetryDlq: false,
      },
    },
    configB: {
      label: 'Single · Nearest · C-A* · ABC',
      pickingStrategy: 'SINGLE',
      allocationStrategy: 'NEAREST',
      routingAlgorithm: 'CONGESTION_ASTAR',
      autoReslot: true,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
  },
  {
    id: 'ALLOCATION_SPEED',
    title: 'FIFO vs. Nearest & Congestion A*',
    shortTitle: 'FIFO vs. Nearest',
    description:
      'Tight Narrow-Aisle corridors testing lot-order FIFO against proximity-first Nearest + ABC Reslot.',
    env: {
      layoutId: 'NARROW_AISLE',
      orderRatePerMin: 24,
      flashSaleActive: false,
      ghostStockRate: 0,
      scannerLatencyMs: 0,
      dock1Delayed: false,
      seed: 314159,
    },
    configA: {
      label: 'Single · FIFO · A*',
      pickingStrategy: 'SINGLE',
      allocationStrategy: 'FIFO',
      routingAlgorithm: 'ASTAR',
      autoReslot: false,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
    configB: {
      label: 'Single · Nearest · C-A* · ABC',
      pickingStrategy: 'SINGLE',
      allocationStrategy: 'NEAREST',
      routingAlgorithm: 'CONGESTION_ASTAR',
      autoReslot: true,
      resilience: {
        waveBackpressure: true,
        dynamicRerouting: true,
        idempotentRetryDlq: true,
      },
    },
  },
];

function applyConfigAndEnv(
  state: SimulationState,
  env: SharedCompareEnvironment,
  config: CompareConfig
): void {
  state.manualOperations = false;
  setOrderRate(state, env.orderRatePerMin);
  setPickingStrategy(state, config.pickingStrategy);
  setAllocationStrategy(state, config.allocationStrategy);
  setRoutingAlgorithm(state, config.routingAlgorithm);
  state.resilience = { ...config.resilience };

  if (env.flashSaleActive && !state.chaos.flashSaleActive) {
    toggleFlashSale(state);
  }
  state.chaos.ghostStockRate = env.ghostStockRate;
  state.chaos.scannerLatencyMs = env.scannerLatencyMs;
  if (env.dock1Delayed) {
    toggleDockDelay(state, 'DOCK-1');
  }
  if (config.autoReslot && !state.isReslotted) {
    runAutoReslot(state);
  }
  refreshSimulationMetrics(state);
}

export function createComparisonPair(
  env: SharedCompareEnvironment,
  configA: CompareConfig,
  configB: CompareConfig
): { stateA: SimulationState; stateB: SimulationState } {
  const stateA = createInitialSimulation(env.layoutId, {
    manualOperations: false,
    seedRestockOpportunities: false,
    seed: env.seed,
  });
  const stateB = createInitialSimulation(env.layoutId, {
    manualOperations: false,
    seedRestockOpportunities: false,
    seed: env.seed,
  });

  applyConfigAndEnv(stateA, env, configA);
  applyConfigAndEnv(stateB, env, configB);

  return { stateA, stateB };
}

export function stepComparisonPair(
  stateA: SimulationState,
  stateB: SimulationState,
  dtSeconds: number,
  options?: { skipMetrics?: boolean }
): void {
  stepSimulation(stateA, dtSeconds, options);
  stepSimulation(stateB, dtSeconds, options);
}

export function fastForwardComparison(
  stateA: SimulationState,
  stateB: SimulationState,
  durationSec: number,
  stepSec = 0.25
): void {
  const steps = Math.max(1, Math.ceil(durationSec / stepSec));
  for (let i = 0; i < steps; i++) {
    const skipMetrics = i < steps - 1;
    stepComparisonPair(stateA, stateB, stepSec, { skipMetrics });
  }
}

export interface ComparisonMetricRow {
  key: 'throughput' | 'sla' | 'cycleTime' | 'travel' | 'fleet' | 'resilience';
  label: string;
  description: string;
  valueA: number;
  valueB: number;
  formattedA: string;
  formattedB: string;
  deltaLabel: string;
  winner: 'A' | 'B' | 'TIE';
  higherIsBetter: boolean;
}

export interface ComparisonVerdict {
  overallWinner: 'A' | 'B' | 'TIE';
  scoreA: number;
  scoreB: number;
  perspectives: ComparisonMetricRow[];
  summary: string;
  bestUseCaseA: string;
  bestUseCaseB: string;
}

function decideWinner(
  a: number,
  b: number,
  higherIsBetter: boolean,
  epsilon = 0.05
): 'A' | 'B' | 'TIE' {
  if (Math.abs(a - b) <= epsilon) return 'TIE';
  if (higherIsBetter) return a > b ? 'A' : 'B';
  return a < b ? 'A' : 'B';
}

function describeConfigStrengths(config: CompareConfig): string {
  const parts: string[] = [];
  if (config.pickingStrategy === 'SINGLE') {
    parts.push('lowest single-order Express latency');
  } else if (config.pickingStrategy === 'BATCH') {
    parts.push('amortized multi-order walking efficiency');
  } else if (config.pickingStrategy === 'WAVE') {
    parts.push('scheduled wave release & dock coordination');
  } else {
    parts.push('parallelized multi-zone throughput');
  }

  if (config.allocationStrategy === 'FEFO') {
    parts.push('expiry-first freshness compliance');
  } else if (config.allocationStrategy === 'NEAREST') {
    parts.push('minimal travel distance');
  } else {
    parts.push('strict FIFO lot rotation');
  }

  if (config.autoReslot) {
    parts.push('ABC-optimized fast-mover placement');
  }
  return parts.join(', ');
}

export function evaluateComparisonVerdict(
  stateA: SimulationState,
  stateB: SimulationState,
  configA: CompareConfig,
  configB: CompareConfig
): ComparisonVerdict {
  const mA = stateA.metrics;
  const mB = stateB.metrics;

  const resilienceScoreA = mA.dlqRecovered * 2 - mA.activeExceptions * 3 - mA.dlqPending * 4;
  const resilienceScoreB = mB.dlqRecovered * 2 - mB.activeExceptions * 3 - mB.dlqPending * 4;

  const fmtPctDelta = (a: number, b: number) => {
    if (Math.abs(a) < 0.01 && Math.abs(b) < 0.01) return '0%';
    if (Math.abs(a) < 0.01) return 'B active';
    const pct = ((b - a) / Math.abs(a)) * 100;
    return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% B vs A`;
  };

  const perspectives: ComparisonMetricRow[] = [
    {
      key: 'throughput',
      label: 'Throughput (UPH)',
      description: 'Units picked per simulated hour & total orders shipped',
      valueA: mA.uph,
      valueB: mB.uph,
      formattedA: `${mA.uph.toLocaleString()} UPH (${mA.ordersShipped} ord)`,
      formattedB: `${mB.uph.toLocaleString()} UPH (${mB.ordersShipped} ord)`,
      deltaLabel: fmtPctDelta(mA.uph, mB.uph),
      winner: decideWinner(mA.uph, mB.uph, true, 15),
      higherIsBetter: true,
    },
    {
      key: 'sla',
      label: 'On-Time SLA %',
      description: 'Share of shipped orders delivered before SLA deadline',
      valueA: mA.slaCompliancePct,
      valueB: mB.slaCompliancePct,
      formattedA: `${mA.slaCompliancePct.toFixed(1)}%`,
      formattedB: `${mB.slaCompliancePct.toFixed(1)}%`,
      deltaLabel: `${(mB.slaCompliancePct - mA.slaCompliancePct >= 0 ? '+' : '')}${(mB.slaCompliancePct - mA.slaCompliancePct).toFixed(1)} pp`,
      winner: decideWinner(mA.slaCompliancePct, mB.slaCompliancePct, true, 0.5),
      higherIsBetter: true,
    },
    {
      key: 'cycleTime',
      label: 'Avg Cycle Time',
      description: 'Average time from order creation to dock dispatch',
      valueA: mA.avgCycleTimeSec,
      valueB: mB.avgCycleTimeSec,
      formattedA:
        mA.avgCycleTimeSec > 0 ? `${mA.avgCycleTimeSec.toFixed(1)}s` : '—',
      formattedB:
        mB.avgCycleTimeSec > 0 ? `${mB.avgCycleTimeSec.toFixed(1)}s` : '—',
      deltaLabel:
        mA.avgCycleTimeSec > 0 && mB.avgCycleTimeSec > 0
          ? `${mB.avgCycleTimeSec - mA.avgCycleTimeSec >= 0 ? '+' : ''}${(mB.avgCycleTimeSec - mA.avgCycleTimeSec).toFixed(1)}s`
          : 'Warming up',
      winner:
        mA.avgCycleTimeSec > 0 && mB.avgCycleTimeSec > 0
          ? decideWinner(mA.avgCycleTimeSec, mB.avgCycleTimeSec, false, 0.5)
          : 'TIE',
      higherIsBetter: false,
    },
    {
      key: 'travel',
      label: 'Avg Pick Travel',
      description: 'Average distance walked per fulfilled order (lower is better)',
      valueA: mA.avgTravelDistanceM,
      valueB: mB.avgTravelDistanceM,
      formattedA:
        mA.avgTravelDistanceM > 0 ? `${mA.avgTravelDistanceM.toFixed(1)}m` : '—',
      formattedB:
        mB.avgTravelDistanceM > 0 ? `${mB.avgTravelDistanceM.toFixed(1)}m` : '—',
      deltaLabel:
        mA.avgTravelDistanceM > 0 && mB.avgTravelDistanceM > 0
          ? `${mB.avgTravelDistanceM - mA.avgTravelDistanceM >= 0 ? '+' : ''}${(mB.avgTravelDistanceM - mA.avgTravelDistanceM).toFixed(1)}m`
          : 'Warming up',
      winner:
        mA.avgTravelDistanceM > 0 && mB.avgTravelDistanceM > 0
          ? decideWinner(
              mA.avgTravelDistanceM,
              mB.avgTravelDistanceM,
              false,
              1.0
            )
          : 'TIE',
      higherIsBetter: false,
    },
    {
      key: 'fleet',
      label: 'Fleet Utilization',
      description: 'Active workforce & MHE balance (higher without blocks wins)',
      valueA: mA.fleetUtilizationPct - mA.blockedAisles * 4,
      valueB: mB.fleetUtilizationPct - mB.blockedAisles * 4,
      formattedA: `${mA.fleetUtilizationPct.toFixed(0)}% (${mA.activeWorkers}/${mA.totalWorkers})`,
      formattedB: `${mB.fleetUtilizationPct.toFixed(0)}% (${mB.activeWorkers}/${mB.totalWorkers})`,
      deltaLabel: `${(mB.fleetUtilizationPct - mA.fleetUtilizationPct >= 0 ? '+' : '')}${(mB.fleetUtilizationPct - mA.fleetUtilizationPct).toFixed(0)}%`,
      winner: decideWinner(
        mA.fleetUtilizationPct - mA.blockedAisles * 4,
        mB.fleetUtilizationPct - mB.blockedAisles * 4,
        true,
        2
      ),
      higherIsBetter: true,
    },
    {
      key: 'resilience',
      label: 'Fault Resilience',
      description: 'DLQ recoveries minus unresolved exceptions & pending retries',
      valueA: resilienceScoreA,
      valueB: resilienceScoreB,
      formattedA: `${mA.dlqRecovered} rec · ${mA.dlqPending} DLQ`,
      formattedB: `${mB.dlqRecovered} rec · ${mB.dlqPending} DLQ`,
      deltaLabel:
        resilienceScoreA === resilienceScoreB
          ? 'Even'
          : resilienceScoreB > resilienceScoreA
            ? 'B healthier'
            : 'A healthier',
      winner: decideWinner(resilienceScoreA, resilienceScoreB, true, 0.5),
      higherIsBetter: true,
    },
  ];

  let scoreA = 0;
  let scoreB = 0;
  const winsA: string[] = [];
  const winsB: string[] = [];
  for (const row of perspectives) {
    if (row.winner === 'A') {
      scoreA += 1;
      winsA.push(row.label);
    } else if (row.winner === 'B') {
      scoreB += 1;
      winsB.push(row.label);
    }
  }

  const overallWinner: 'A' | 'B' | 'TIE' =
    scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'TIE';

  const summary =
    overallWinner === 'TIE'
      ? `Both configurations are currently tied (${scoreA}–${scoreB}). Let the shift run longer or press Fast-Run +60s to amplify strategy divergence.`
      : overallWinner === 'A'
        ? `Twin A (${configA.label}) leads ${scoreA}–${scoreB}, excelling in ${winsA.slice(0, 3).join(', ')}.${winsB.length > 0 ? ` Twin B holds an edge in ${winsB.join(', ')}.` : ''}`
        : `Twin B (${configB.label}) leads ${scoreB}–${scoreA}, excelling in ${winsB.slice(0, 3).join(', ')}.${winsA.length > 0 ? ` Twin A holds an edge in ${winsA.join(', ')}.` : ''}`;

  return {
    overallWinner,
    scoreA,
    scoreB,
    perspectives,
    summary,
    bestUseCaseA: describeConfigStrengths(configA),
    bestUseCaseB: describeConfigStrengths(configB),
  };
}

export function buildComparisonCsv(
  verdict: ComparisonVerdict,
  env: SharedCompareEnvironment,
  configA: CompareConfig,
  configB: CompareConfig,
  simSeconds: number
): string {
  const header = [
    `# Oscorp Logistics A/B Comparison Report`,
    `# Seed: ${env.seed} | Layout: ${env.layoutId} | Order Rate: ${env.orderRatePerMin}/min | Elapsed: ${simSeconds.toFixed(1)}s`,
    `# Twin A: ${configA.label} (${configA.pickingStrategy}/${configA.allocationStrategy}/${configA.routingAlgorithm}/reslot=${configA.autoReslot})`,
    `# Twin B: ${configB.label} (${configB.pickingStrategy}/${configB.allocationStrategy}/${configB.routingAlgorithm}/reslot=${configB.autoReslot})`,
    'Perspective,Twin A,Twin B,Delta,Winner',
  ];
  const rows = verdict.perspectives.map((p) =>
    [p.label, p.formattedA, p.formattedB, p.deltaLabel, p.winner]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',')
  );
  return [...header, ...rows].join('\n');
}

export function buildComparisonJson(
  verdict: ComparisonVerdict,
  env: SharedCompareEnvironment,
  configA: CompareConfig,
  configB: CompareConfig,
  simSeconds: number
): string {
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      simSeconds: Number(simSeconds.toFixed(1)),
      environment: env,
      configA,
      configB,
      verdict,
    },
    null,
    2
  );
}
