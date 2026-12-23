import { setDockDelayed, toggleAisleBlock } from './chaos';
import {
  createInitialSimulation,
  setAllocationStrategy,
  setPickingStrategy,
  setRoutingAlgorithm,
} from './simulation';
import type { LayoutId, ScenarioId, SimulationState, VisualOverlays } from './types';

export interface ScenarioMeta {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  recommendedOverlays: Partial<VisualOverlays>;
}

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'BASELINE',
    label: 'Baseline Shift',
    shortLabel: 'Baseline',
    description:
      'Steady e-commerce fulfillment (18 ord/min) with Single-Order FIFO & A* routing.',
    recommendedOverlays: {
      heatmap: false,
      abcSlotting: false,
      pathTrails: true,
    },
  },
  {
    id: 'BLACK_FRIDAY',
    label: 'Black Friday 3x Surge',
    shortLabel: 'Black Friday 3x',
    description:
      '3x Flash Sale intake with Batch Picking, FEFO allocation, and Heatmap active.',
    recommendedOverlays: {
      heatmap: true,
      abcSlotting: false,
      pathTrails: true,
    },
  },
  {
    id: 'CHAOS_DRILL',
    label: 'Chaos Drill',
    shortLabel: 'Chaos Drill',
    description:
      'Blocked aisles, +2200ms scanner lag, Ghost Stock, & Express dock delay with guardrails OFF.',
    recommendedOverlays: {
      heatmap: true,
      abcSlotting: false,
      pathTrails: true,
    },
  },
];

export function applyScenario(
  scenarioId: ScenarioId,
  layoutId: LayoutId = 'CLASSIC',
  options?: { manualOperations?: boolean; seed?: number }
): SimulationState {
  const state = createInitialSimulation(layoutId, {
    manualOperations: options?.manualOperations ?? false,
    seedRestockOpportunities: options?.manualOperations ?? false,
    seed: options?.seed,
  });
  state.activeScenario = scenarioId;

  if (scenarioId === 'BASELINE') {
    state.events.unshift({
      id: `EVT-${++state.nextEventSeq}`,
      simSec: state.simSeconds,
      type: 'SCENARIO_LOADED',
      message: 'Scenario loaded: Baseline Shift (steady 18 ord/min)',
    });
    return state;
  }

  if (scenarioId === 'BLACK_FRIDAY') {
    state.chaos.flashSaleActive = true;
    setPickingStrategy(state, 'BATCH');
    setAllocationStrategy(state, 'FEFO');
    setRoutingAlgorithm(state, 'CONGESTION_ASTAR');

    // Add 6 extra surge orders immediately on top of the 6 seeded
    state.orderIntakeAccumulator = 6;
    state.events.unshift({
      id: `EVT-${++state.nextEventSeq}`,
      simSec: state.simSeconds,
      type: 'SCENARIO_LOADED',
      message:
        'Scenario loaded: Black Friday 3x Surge (Batch Picking + Congestion A*)',
    });
    return state;
  }

  // CHAOS_DRILL: faults active, resilience initially OFF to demonstrate failure -> recovery
  state.resilience = {
    waveBackpressure: false,
    dynamicRerouting: false,
    idempotentRetryDlq: false,
  };
  state.chaos.scannerLatencyMs = 2200;
  state.chaos.ghostStockRate = 0.25;
  state.chaos.flashSaleActive = false;

  toggleAisleBlock(state, 25, 7);
  toggleAisleBlock(state, 29, 20);
  setDockDelayed(state, 'DOCK-1', true);

  state.events.unshift({
    id: `EVT-${++state.nextEventSeq}`,
    simSec: state.simSeconds,
    type: 'SCENARIO_LOADED',
    message:
      'Scenario loaded: Chaos Drill (2 aisles blocked, scanner lag, ghost stock, DOCK-1 delayed)',
  });

  return state;
}
