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
  PortMissionRules,
  PortSimulationState,
} from './types';

export type PortMissionRank = 'S' | 'A' | 'B' | 'C' | 'F';

export interface PortObjectiveDefinition {
  id: string;
  label: string;
  targetText: string;
  check: (state: PortSimulationState) => { current: number; target: number; passed: boolean };
}

export interface PortMissionScriptedEvent {
  id: string;
  atSec: number;
  alertText: string;
  apply: (state: PortSimulationState) => void;
}

export interface PortMissionDefinition {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  difficulty: 'Easy' | 'Easy+' | 'Medium' | 'Hard' | 'Very Hard' | 'Boss';
  durationSec: number;
  layoutId: PortLayoutId;
  scrambleYard?: boolean;
  startSurge?: boolean;
  startGuardrailsOff?: boolean;
  rules: PortMissionRules;
  objectives: PortObjectiveDefinition[];
  scriptedEvents: PortMissionScriptedEvent[];
  lessonLearned: string;
}

export interface PortObjectiveStatus {
  id: string;
  label: string;
  targetText: string;
  current: number;
  target: number;
  passed: boolean;
}

export interface PortMissionResult {
  missionId: number;
  code: string;
  title: string;
  passed: boolean;
  rank: PortMissionRank;
  stars: 0 | 1 | 2 | 3;
  score: number;
  objectives: PortObjectiveStatus[];
  lessonLearned: string;
}

const emitFor = (state: PortSimulationState) => (
  t: Parameters<typeof appendPortEvent>[1],
  m: string,
  e?: string
) => appendPortEvent(state, t, m, e);

export const PORT_MISSIONS: PortMissionDefinition[] = [
  {
    id: 1,
    code: 'P01',
    title: 'First Vessel Call',
    subtitle: 'Berth the feeder ship, discharge imports & clear gate trucks',
    difficulty: 'Easy',
    durationSec: 90,
    layoutId: 'FEEDER_PORT',
    rules: {
      allowChaosTab: false,
      arrivalRateLocked: true,
      minArrivalRate: 5,
      maxArrivalRate: 5,
      allowYardGrooming: true,
      maxGroomingsPerShift: 2,
      allowCallVessel: false,
      allowedStacking: ['SEGREGATED'],
      allowedCraneDispatch: ['FIFO_BERTH'],
      allowedPooling: ['DEDICATED'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowRetryDlq: false,
    },
    objectives: [
      {
        id: 'teu',
        label: 'Handle Container Volume',
        targetText: '≥ 10 TEU',
        check: (s) => ({ current: s.teuHandled, target: 10, passed: s.teuHandled >= 10 }),
      },
      {
        id: 'trucks',
        label: 'Serve Gate Trucks',
        targetText: '≥ 2 trucks',
        check: (s) => ({ current: s.trucksServed, target: 2, passed: s.trucksServed >= 2 }),
      },
      {
        id: 'sla',
        label: 'Berth SLA Compliance',
        targetText: '≥ 85%',
        check: (s) => ({
          current: s.metrics.berthSlaPct,
          target: 85,
          passed: s.teuHandled >= 10 && s.metrics.berthSlaPct >= 85,
        }),
      },
    ],
    scriptedEvents: [],
    lessonLearned:
      'Every vessel call coordinates three synchronized loops: STS quay cranes, ITV yard haulage, and landside gatehouse trucks.',
  },
  {
    id: 2,
    code: 'P02',
    title: 'The Rehandle Trap',
    subtitle: 'Fix scrambled stacks with Departure-Aware stacking & Yard Grooming',
    difficulty: 'Easy+',
    durationSec: 120,
    layoutId: 'FEEDER_PORT',
    scrambleYard: true,
    rules: {
      allowChaosTab: false,
      arrivalRateLocked: true,
      minArrivalRate: 6,
      maxArrivalRate: 6,
      allowYardGrooming: true,
      maxGroomingsPerShift: 3,
      allowCallVessel: true,
      allowedStacking: ['NEAREST', 'SEGREGATED', 'DEPARTURE_AWARE'],
      allowedCraneDispatch: ['FIFO_BERTH'],
      allowedPooling: ['DEDICATED'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowRetryDlq: false,
    },
    objectives: [
      {
        id: 'groom',
        label: 'Run Yard Grooming',
        targetText: '≥ 1×',
        check: (s) => ({ current: s.groomingsUsed, target: 1, passed: s.groomingsUsed >= 1 }),
      },
      {
        id: 'teu',
        label: 'Handle Container Volume',
        targetText: '≥ 16 TEU',
        check: (s) => ({ current: s.teuHandled, target: 16, passed: s.teuHandled >= 16 }),
      },
      {
        id: 'rehandle',
        label: 'Keep Rehandle Rate Low',
        targetText: '≤ 18%',
        check: (s) => ({
          current: s.metrics.rehandleRatePct,
          target: 18,
          passed: s.grossMoves > 0 && s.metrics.rehandleRatePct <= 18,
        }),
      },
    ],
    scriptedEvents: [],
    lessonLearned:
      'Burying an urgent container under a later-departure box forces costly reshuffles. Departure-Aware stacking and off-peak grooming eliminate wasted gantry moves.',
  },
  {
    id: 3,
    code: 'P03',
    title: 'Dual-Cycle Express',
    subtitle: 'Unlock Dual-Cycling STS cranes & Pooled ITVs across 3 berths',
    difficulty: 'Medium',
    durationSec: 150,
    layoutId: 'DEEPWATER_HUB',
    rules: {
      allowChaosTab: false,
      arrivalRateLocked: true,
      minArrivalRate: 7,
      maxArrivalRate: 7,
      allowYardGrooming: true,
      maxGroomingsPerShift: 3,
      allowCallVessel: true,
      allowedStacking: ['NEAREST', 'SEGREGATED', 'DEPARTURE_AWARE'],
      allowedCraneDispatch: ['FIFO_BERTH', 'SHORTEST_TURNAROUND', 'DUAL_CYCLING'],
      allowedPooling: ['DEDICATED', 'POOLED'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowRetryDlq: false,
    },
    objectives: [
      {
        id: 'dual',
        label: 'Execute Dual-Cycles',
        targetText: '≥ 2',
        check: (s) => ({
          current: s.dualCyclesCompleted,
          target: 2,
          passed: s.dualCyclesCompleted >= 2,
        }),
      },
      {
        id: 'teu',
        label: 'Handle Container Volume',
        targetText: '≥ 24 TEU',
        check: (s) => ({ current: s.teuHandled, target: 24, passed: s.teuHandled >= 24 }),
      },
      {
        id: 'sla',
        label: 'Berth SLA Compliance',
        targetText: '≥ 85%',
        check: (s) => ({
          current: s.metrics.berthSlaPct,
          target: 85,
          passed: s.teuHandled >= 24 && s.metrics.berthSlaPct >= 85,
        }),
      },
    ],
    scriptedEvents: [],
    lessonLearned:
      'Dual-cycling turns empty crane return swings into productive export loads, dramatically lifting Gross Moves Per Hour (GMPH).',
  },
  {
    id: 4,
    code: 'P04',
    title: 'Cold Chain & Customs',
    subtitle: 'Survive a Reefer power trip & Customs EDI outage with DLQ retry',
    difficulty: 'Hard',
    durationSec: 170,
    layoutId: 'DEEPWATER_HUB',
    startGuardrailsOff: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: true,
      minArrivalRate: 7,
      maxArrivalRate: 7,
      allowYardGrooming: true,
      maxGroomingsPerShift: 3,
      allowCallVessel: true,
      allowedStacking: ['NEAREST', 'SEGREGATED', 'DEPARTURE_AWARE'],
      allowedCraneDispatch: ['FIFO_BERTH', 'SHORTEST_TURNAROUND', 'DUAL_CYCLING'],
      allowedPooling: ['DEDICATED', 'POOLED'],
      allowedGuardrails: ['idempotentEdiRetryDlq'],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'resolve',
        label: 'Resolve Incidents',
        targetText: '≥ 2',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 2,
          passed: s.incidentsResolvedCount >= 2,
        }),
      },
      {
        id: 'dlq',
        label: 'Clear Pending EDI DLQ',
        targetText: '0 pending',
        check: (s) => ({
          current: s.metrics.dlqPending,
          target: 0,
          passed: s.incidentsResolvedCount >= 1 && s.metrics.dlqPending === 0,
        }),
      },
      {
        id: 'reefer',
        label: 'Reefer Cold-Chain SLA',
        targetText: '≥ 85%',
        check: (s) => ({
          current: s.metrics.reeferCompliancePct,
          target: 85,
          passed: s.teuHandled >= 12 && s.metrics.reeferCompliancePct >= 85,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'p4-reefer',
        atSec: 16,
        alertText: 'ALERT: Reefer block shore power tripped! Click RESTORE PWR on map.',
        apply: (s) => toggleReeferPowerOutage(s, emitFor(s)),
      },
      {
        id: 'p4-edi',
        atSec: 36,
        alertText: 'ALERT: Customs EDI gateway offline! Enable Retry + click RESTORE EDI.',
        apply: (s) => toggleCustomsEdiOutage(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'Idempotent Dead-Letter Queue (DLQ) retries guarantee zero lost customs clearances during EDI outages while protecting cold-chain SLAs.',
  },
  {
    id: 5,
    code: 'P05',
    title: 'Intermodal Gridlock',
    subtitle: 'Absorb a 3× drayage surge & crane fault using TAS backpressure',
    difficulty: 'Very Hard',
    durationSec: 200,
    layoutId: 'INTERMODAL_GATEWAY',
    startSurge: true,
    startGuardrailsOff: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: true,
      minArrivalRate: 8,
      maxArrivalRate: 8,
      allowYardGrooming: true,
      maxGroomingsPerShift: 4,
      allowCallVessel: true,
      allowedStacking: ['NEAREST', 'SEGREGATED', 'DEPARTURE_AWARE'],
      allowedCraneDispatch: ['FIFO_BERTH', 'SHORTEST_TURNAROUND', 'DUAL_CYCLING'],
      allowedPooling: ['DEDICATED', 'POOLED'],
      allowedGuardrails: ['dynamicCraneRebalance', 'tasAppointmentBackpressure'],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'repair',
        label: 'Repair Faulted STS Crane',
        targetText: '≥ 1',
        check: (s) => ({
          current: s.cranesRepairedCount,
          target: 1,
          passed: s.cranesRepairedCount >= 1,
        }),
      },
      {
        id: 'teu',
        label: 'Handle Container Volume',
        targetText: '≥ 30 TEU',
        check: (s) => ({ current: s.teuHandled, target: 30, passed: s.teuHandled >= 30 }),
      },
      {
        id: 'ttt',
        label: 'Keep Avg Truck Turn ≤ 35s',
        targetText: '≤ 35s',
        check: (s) => ({
          current: s.metrics.avgTruckTurnSec,
          target: 35,
          passed: s.trucksServed >= 2 && s.metrics.avgTruckTurnSec <= 35,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'p5-crane',
        atSec: 18,
        alertText: 'ALERT: STS crane drive fault! Click REPAIR CRANE on the quay wall.',
        apply: (s) => triggerStsCraneFault(s, undefined, emitFor(s)),
      },
    ],
    lessonLearned:
      'Truck Appointment System (TAS) backpressure keeps landside gates fluid during 3× surges—exactly like API rate-limiting in distributed systems.',
  },
  {
    id: 6,
    code: 'P06',
    title: 'Typhoon Mega-Call',
    subtitle: 'Command an Automated RMG hub through wind, faults & EDI storm',
    difficulty: 'Boss',
    durationSec: 240,
    layoutId: 'AUTOMATED_RMG',
    scrambleYard: true,
    startSurge: true,
    startGuardrailsOff: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: true,
      minArrivalRate: 8,
      maxArrivalRate: 8,
      allowYardGrooming: true,
      maxGroomingsPerShift: 4,
      allowCallVessel: true,
      allowedStacking: ['NEAREST', 'SEGREGATED', 'DEPARTURE_AWARE'],
      allowedCraneDispatch: ['FIFO_BERTH', 'SHORTEST_TURNAROUND', 'DUAL_CYCLING'],
      allowedPooling: ['DEDICATED', 'POOLED'],
      allowedGuardrails: [
        'dynamicCraneRebalance',
        'idempotentEdiRetryDlq',
        'tasAppointmentBackpressure',
      ],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'teu',
        label: 'Handle Container Volume',
        targetText: '≥ 38 TEU',
        check: (s) => ({ current: s.teuHandled, target: 38, passed: s.teuHandled >= 38 }),
      },
      {
        id: 'resolve',
        label: 'Resolve Storm Incidents',
        targetText: '≥ 3',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 3,
          passed: s.incidentsResolvedCount >= 3,
        }),
      },
      {
        id: 'rehandle',
        label: 'Keep Rehandle Rate Low',
        targetText: '≤ 20%',
        check: (s) => ({
          current: s.metrics.rehandleRatePct,
          target: 20,
          passed: s.grossMoves >= 10 && s.metrics.rehandleRatePct <= 20,
        }),
      },
      {
        id: 'dlq',
        label: 'Zero Pending EDI DLQ',
        targetText: '0 pending',
        check: (s) => ({
          current: s.metrics.dlqPending,
          target: 0,
          passed: s.incidentsResolvedCount >= 1 && s.metrics.dlqPending === 0,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'p6-wind',
        atSec: 12,
        alertText: 'TYPHOON: High-wind berth alert! Enable Crane Rebalance + CLEAR WIND.',
        apply: (s) => toggleHighWind(s, emitFor(s)),
      },
      {
        id: 'p6-crane',
        atSec: 32,
        alertText: 'ALERT: STS crane fault during storm! Dispatch repair crew.',
        apply: (s) => triggerStsCraneFault(s, undefined, emitFor(s)),
      },
      {
        id: 'p6-edi',
        atSec: 52,
        alertText: 'ALERT: Customs EDI timeout! Enable Retry + restore EDI hub.',
        apply: (s) => toggleCustomsEdiOutage(s, emitFor(s)),
      },
      {
        id: 'p6-reefer',
        atSec: 70,
        alertText: 'ALERT: Reefer power trip! Restore shore power immediately.',
        apply: (s) => toggleReeferPowerOutage(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'Resilient mega-terminals combine automated RMG stacking discipline, dual-cycling STS cranes, dynamic rebalancing, backpressure, and DLQ recovery.',
  },
];

export function createPortMissionSimulation(missionId: number): {
  state: PortSimulationState;
  mission: PortMissionDefinition;
} {
  const mission =
    PORT_MISSIONS.find((m) => m.id === missionId) ?? PORT_MISSIONS[0];
  const state = createInitialPortSimulation(mission.layoutId, {
    manualOperations: true,
    scrambleYard: mission.scrambleYard,
    missionId: mission.id,
    missionRules: mission.rules,
    startWithBerthedVessel: false,
  });
  state.truckArrivalRatePerMin = mission.rules.minArrivalRate;
  if (mission.startGuardrailsOff) {
    state.resilience = {
      dynamicCraneRebalance: false,
      idempotentEdiRetryDlq: false,
      tasAppointmentBackpressure: false,
    };
  }
  if (mission.startSurge) {
    toggleDrayageSurge(state, emitFor(state));
  }
  appendPortEvent(
    state,
    'MISSION_EVENT',
    `${mission.code} · ${mission.title} started (${mission.durationSec}s shift)`
  );
  return { state, mission };
}

export function processPortMissionTick(
  state: PortSimulationState,
  mission: PortMissionDefinition,
  firedEvents: Set<string>
): string | null {
  let latestAlert: string | null = null;
  for (const ev of mission.scriptedEvents) {
    if (state.simSeconds >= ev.atSec && !firedEvents.has(ev.id)) {
      firedEvents.add(ev.id);
      ev.apply(state);
      latestAlert = ev.alertText;
      appendPortEvent(state, 'MISSION_EVENT', ev.alertText);
    }
  }
  return latestAlert;
}

export function evaluatePortMissionObjectives(
  state: PortSimulationState,
  mission: PortMissionDefinition
): PortObjectiveStatus[] {
  return mission.objectives.map((obj) => {
    const res = obj.check(state);
    return {
      id: obj.id,
      label: obj.label,
      targetText: obj.targetText,
      current: res.current,
      target: res.target,
      passed: res.passed,
    };
  });
}

export function gradePortMissionResult(
  state: PortSimulationState,
  mission: PortMissionDefinition
): PortMissionResult {
  const objectives = evaluatePortMissionObjectives(state, mission);
  const passedCount = objectives.filter((o) => o.passed).length;
  const total = objectives.length;
  const passed = passedCount === total;

  // Strict zero score if no meaningful activity occurred (anti-AFK)
  const score =
    passedCount === 0 && state.teuHandled === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            (passedCount / total) * 70 +
              Math.min(20, state.teuHandled * 0.6) +
              (state.metrics.rehandleRatePct <= 15 && state.grossMoves > 0
                ? 10
                : 0)
          )
        );

  let rank: PortMissionRank = 'F';
  let stars: 0 | 1 | 2 | 3 = 0;
  if (passed) {
    if (score >= 92) {
      rank = 'S';
      stars = 3;
    } else if (score >= 82) {
      rank = 'A';
      stars = 3;
    } else if (score >= 70) {
      rank = 'B';
      stars = 2;
    } else {
      rank = 'C';
      stars = 1;
    }
  }

  return {
    missionId: mission.id,
    code: mission.code,
    title: mission.title,
    passed,
    rank,
    stars,
    score,
    objectives,
    lessonLearned: mission.lessonLearned,
  };
}
