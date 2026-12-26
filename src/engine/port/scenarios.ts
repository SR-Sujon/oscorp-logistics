import {
  appendPortEvent,
  createInitialPortSimulation,
  toggleCustomsEdiOutage,
  toggleDrayageSurge,
  toggleHighWind,
  toggleReeferPowerOutage,
  triggerStsCraneFault,
} from './simulation';
import type {
  PortLayoutId,
  PortScenarioId,
  PortSimulationState,
} from './types';

export interface PortScenarioMeta {
  id: PortScenarioId;
  name: string;
  subtitle: string;
  badge: string;
}

export const PORT_SCENARIOS: PortScenarioMeta[] = [
  {
    id: 'BASELINE',
    name: 'Baseline',
    subtitle: 'Steady vessel calls & balanced gate arrivals',
    badge: 'Steady',
  },
  {
    id: 'PEAK_SEASON',
    name: 'Peak Season',
    subtitle: '3× drayage surge & high container flow',
    badge: '3× Surge',
  },
  {
    id: 'TYPHOON_DRILL',
    name: 'Typhoon Drill',
    subtitle: 'High wind, crane fault, EDI outage & reefer trip',
    badge: 'Chaos',
  },
];

export function applyPortScenario(
  id: PortScenarioId,
  layoutId: PortLayoutId = 'FEEDER_PORT',
  options?: { manualOperations?: boolean; seed?: number }
): PortSimulationState {
  const sim = createInitialPortSimulation(layoutId, {
    manualOperations: options?.manualOperations,
    seed: options?.seed,
  });
  sim.activeScenario = id;

  const emit = (t: Parameters<typeof appendPortEvent>[1], m: string, e?: string) =>
    appendPortEvent(sim, t, m, e);

  if (id === 'PEAK_SEASON') {
    sim.truckArrivalRatePerMin = 10;
    toggleDrayageSurge(sim, emit);
    sim.tos.stackingStrategy = 'NEAREST';
    emit('SCENARIO_LOADED', 'Peak Season scenario active — 3× gate surge enabled');
  } else if (id === 'TYPHOON_DRILL') {
    sim.truckArrivalRatePerMin = 8;
    sim.resilience = {
      dynamicCraneRebalance: false,
      idempotentEdiRetryDlq: false,
      tasAppointmentBackpressure: false,
    };
    toggleHighWind(sim, emit);
    toggleCustomsEdiOutage(sim, emit);
    toggleReeferPowerOutage(sim, emit);
    triggerStsCraneFault(sim, undefined, emit);
    emit(
      'SCENARIO_LOADED',
      'Typhoon Drill active — guardrails OFF, resolve faults & protect SLA'
    );
  }
  return sim;
}
