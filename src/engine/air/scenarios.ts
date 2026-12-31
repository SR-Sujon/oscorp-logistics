import {
  appendAirEvent,
  createInitialAirSimulation,
  toggleChillerOutage,
  toggleCustomsEdiOutage,
  toggleExpressSurge,
  toggleFogGroundStop,
  triggerLoaderFault,
} from './simulation';
import type {
  AirLayoutId,
  AirScenarioId,
  AirSimulationState,
} from './types';

export interface AirScenarioMeta {
  id: AirScenarioId;
  name: string;
  subtitle: string;
  badge: string;
}

export const AIR_SCENARIOS: AirScenarioMeta[] = [
  {
    id: 'BASELINE',
    name: 'Baseline',
    subtitle: 'Steady freighter turns & balanced X-Ray flow',
    badge: 'Steady',
  },
  {
    id: 'EXPRESS_WAVE',
    name: 'Express Wave',
    subtitle: '3× overnight sort surge & mixed ULD bays',
    badge: '3× Wave',
  },
  {
    id: 'FOG_PHARMA_DRILL',
    name: 'Fog & Pharma Drill',
    subtitle: 'Fog hold, chiller trip, e-AWB outage & MDL fault',
    badge: 'Chaos',
  },
];

export function applyAirScenario(
  id: AirScenarioId,
  layoutId: AirLayoutId = 'INTL_GATEWAY',
  options?: { manualOperations?: boolean; seed?: number }
): AirSimulationState {
  const sim = createInitialAirSimulation(layoutId, {
    manualOperations: options?.manualOperations,
    seed: options?.seed,
    scramble: id === 'EXPRESS_WAVE',
  });
  sim.activeScenario = id;

  const emit = (
    t: Parameters<typeof appendAirEvent>[1],
    m: string,
    e?: string
  ) => appendAirEvent(sim, t, m, e);

  if (id === 'EXPRESS_WAVE') {
    sim.truckArrivalRatePerMin = 12;
    sim.cms.bayAllocation = 'ZONE_SEGREGATED';
    toggleExpressSurge(sim, emit);
    emit('SCENARIO_LOADED', 'Express Wave active — 3× freighter & truck surge');
  } else if (id === 'FOG_PHARMA_DRILL') {
    sim.truckArrivalRatePerMin = 9;
    sim.resilience = {
      dynamicGseEtvRebalance: false,
      idempotentEdiRetryDlq: false,
      tdasDockBackpressure: false,
    };
    toggleFogGroundStop(sim, emit);
    toggleChillerOutage(sim, emit);
    toggleCustomsEdiOutage(sim, emit);
    triggerLoaderFault(sim, undefined, emit);
    emit(
      'SCENARIO_LOADED',
      'Fog & Pharma Drill active — protect CEIV cold chain & clear DLQ'
    );
  }
  return sim;
}
