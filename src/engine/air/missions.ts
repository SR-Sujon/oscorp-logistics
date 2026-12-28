import {
  appendAirEvent,
  createInitialAirSimulation,
  toggleChillerOutage,
  toggleCustomsEdiOutage,
  toggleExpressSurge,
  toggleFogGroundStop,
  toggleXrayAlarmSpike,
  triggerLoaderFault,
  triggerXrayFault,
} from './simulation';
import type {
  AirLayoutId,
  AirMissionRules,
  AirSimulationState,
} from './types';

export type AirMissionRank = 'S' | 'A' | 'B' | 'C' | 'F';

export interface AirObjectiveDefinition {
  id: string;
  label: string;
  targetText: string;
  check: (state: AirSimulationState) => {
    current: number;
    target: number;
    passed: boolean;
  };
}

export interface AirMissionScriptedEvent {
  id: string;
  atSec: number;
  alertText: string;
  apply: (state: AirSimulationState) => void;
}

export interface AirMissionDefinition {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  difficulty: 'Easy' | 'Easy+' | 'Medium' | 'Hard' | 'Very Hard' | 'Boss';
  durationSec: number;
  layoutId: AirLayoutId;
  scrambleHall?: boolean;
  startSurge?: boolean;
  startGuardrailsOff?: boolean;
  rules: AirMissionRules;
  objectives: AirObjectiveDefinition[];
  scriptedEvents: AirMissionScriptedEvent[];
  lessonLearned: string;
}

export interface AirObjectiveStatus {
  id: string;
  label: string;
  targetText: string;
  current: number;
  target: number;
  passed: boolean;
}

export interface AirMissionResult {
  missionId: number;
  code: string;
  title: string;
  passed: boolean;
  rank: AirMissionRank;
  stars: 0 | 1 | 2 | 3;
  score: number;
  objectives: AirObjectiveStatus[];
  lessonLearned: string;
}

const emitFor =
  (state: AirSimulationState) =>
  (t: Parameters<typeof appendAirEvent>[1], m: string, e?: string) =>
    appendAirEvent(state, t, m, e);

export const AIR_MISSIONS: AirMissionDefinition[] = [
  {
    id: 1,
    code: 'A01',
    title: 'First Freighter Turn',
    subtitle: 'Clear the fog hold, process 10 ULDs & turn a freighter on time',
    difficulty: 'Easy',
    durationSec: 110,
    layoutId: 'REGIONAL_EXPRESS',
    rules: {
      allowChaosTab: false,
      arrivalRateLocked: true,
      minArrivalRate: 5,
      maxArrivalRate: 5,
      allowBayOptimization: true,
      maxOptimizationsPerShift: 2,
      allowCallFlight: false,
      allowedStandDispatch: ['FIFO'],
      allowedBayAllocation: ['ZONE_SEGREGATED'],
      allowedScreeningPolicy: ['STANDARD'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowRetryDlq: false,
    },
    objectives: [
      {
        id: 'ulds',
        label: 'Handle Cargo ULDs',
        targetText: '≥ 10 ULDs',
        check: (s) => ({
          current: s.uldsHandled,
          target: 10,
          passed: s.uldsHandled >= 10,
        }),
      },
      {
        id: 'turn',
        label: 'Turn Freighter On Time',
        targetText: '≥ 1 flight',
        check: (s) => ({
          current: s.flightsTurned,
          target: 1,
          passed: s.flightsTurned >= 1,
        }),
      },
      {
        id: 'incident',
        label: 'Resolve Fog Hold',
        targetText: '≥ 1 resolved',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 1,
          passed: s.incidentsResolvedCount >= 1,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'a1-fog',
        atSec: 18,
        alertText: 'Low-visibility fog hold active — click Clear Fog Hold on taxiway!',
        apply: (s) => toggleFogGroundStop(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'Air cargo stands run against rigid STD departure slots—fast ramp unloading and proactive ATC hold clearance protect turnaround SLA.',
  },
  {
    id: 2,
    code: 'A02',
    title: 'Screening Bottleneck',
    subtitle: 'Enable SPX Fast-Track, repair an X-Ray fault & clear the queue',
    difficulty: 'Easy+',
    durationSec: 135,
    layoutId: 'REGIONAL_EXPRESS',
    rules: {
      allowChaosTab: false,
      arrivalRateLocked: true,
      minArrivalRate: 7,
      maxArrivalRate: 7,
      allowBayOptimization: true,
      maxOptimizationsPerShift: 2,
      allowCallFlight: false,
      allowedStandDispatch: ['FIFO'],
      allowedBayAllocation: ['NEAREST', 'ZONE_SEGREGATED'],
      allowedScreeningPolicy: ['STANDARD', 'SPX_FAST_TRACK'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowRetryDlq: false,
    },
    objectives: [
      {
        id: 'spx',
        label: 'Enable SPX Fast-Track',
        targetText: 'Active',
        check: (s) => ({
          current: s.cms.screeningPolicy === 'SPX_FAST_TRACK' ? 1 : 0,
          target: 1,
          passed: s.cms.screeningPolicy === 'SPX_FAST_TRACK',
        }),
      },
      {
        id: 'ulds',
        label: 'Process Cargo Volume',
        targetText: '≥ 12 ULDs',
        check: (s) => ({
          current: s.uldsHandled,
          target: 12,
          passed: s.uldsHandled >= 12,
        }),
      },
      {
        id: 'repair',
        label: 'Resolve Scanner Fault',
        targetText: '≥ 1 resolved',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 1,
          passed: s.incidentsResolvedCount >= 1,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'a2-xr',
        atSec: 16,
        alertText: 'X-Ray 1 scanner fault! Click Repair X-Ray inside the cargo hall.',
        apply: (s) => triggerXrayFault(s, 'XR-1', emitFor(s)),
      },
    ],
    lessonLearned:
      'Known-Consignor SPX fast-tracking prevents vetting backlogs from starving widebody build-up lanes during peak screening faults.',
  },
  {
    id: 3,
    code: 'A03',
    title: 'Widebody Wave',
    subtitle: 'Coordinate 3 stands with Earliest STD dispatch & Zone-Segregated ETV',
    difficulty: 'Medium',
    durationSec: 160,
    layoutId: 'INTL_GATEWAY',
    scrambleHall: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: false,
      minArrivalRate: 6,
      maxArrivalRate: 12,
      allowBayOptimization: true,
      maxOptimizationsPerShift: 3,
      allowCallFlight: true,
      allowedStandDispatch: ['FIFO', 'EARLIEST_STD', 'PRIORITY_CARGO'],
      allowedBayAllocation: ['NEAREST', 'ZONE_SEGREGATED', 'FLIGHT_WAVE'],
      allowedScreeningPolicy: ['STANDARD', 'SPX_FAST_TRACK', 'LOAD_BALANCED'],
      allowedGuardrails: ['dynamicGseEtvRebalance'],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'opt',
        label: 'Optimize Hall Bays',
        targetText: '≥ 1 run',
        check: (s) => ({
          current: s.optimizationsUsed,
          target: 1,
          passed: s.optimizationsUsed >= 1,
        }),
      },
      {
        id: 'ulds',
        label: 'Handle Widebody ULDs',
        targetText: '≥ 18 ULDs',
        check: (s) => ({
          current: s.uldsHandled,
          target: 18,
          passed: s.uldsHandled >= 18,
        }),
      },
      {
        id: 'turn',
        label: 'Turn Freighters',
        targetText: '≥ 2 flights',
        check: (s) => ({
          current: s.flightsTurned,
          target: 2,
          passed: s.flightsTurned >= 2,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'a3-spike',
        atSec: 28,
        alertText: 'X-Ray alarm spike detected — monitor Secondary ETD holds!',
        apply: (s) => toggleXrayAlarmSpike(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'Dual-ETV widebody hubs rely on zoned bay assignment so urgent export ULDs and cold-chain RKN units never block each other.',
  },
  {
    id: 4,
    code: 'A04',
    title: 'CEIV Cold-Chain Alert',
    subtitle: 'Survive a chiller trip & e-AWB outage with zero pending DLQ entries',
    difficulty: 'Hard',
    durationSec: 180,
    layoutId: 'PHARMA_COLD_HUB',
    scrambleHall: true,
    startGuardrailsOff: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: false,
      minArrivalRate: 5,
      maxArrivalRate: 12,
      allowBayOptimization: true,
      maxOptimizationsPerShift: 3,
      allowCallFlight: true,
      allowedStandDispatch: ['FIFO', 'EARLIEST_STD', 'PRIORITY_CARGO'],
      allowedBayAllocation: ['NEAREST', 'ZONE_SEGREGATED', 'FLIGHT_WAVE'],
      allowedScreeningPolicy: ['STANDARD', 'SPX_FAST_TRACK', 'LOAD_BALANCED'],
      allowedGuardrails: ['dynamicGseEtvRebalance', 'idempotentEdiRetryDlq'],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'cold',
        label: 'CEIV Cold-Chain SLA',
        targetText: '≥ 80%',
        check: (s) => ({
          current: s.metrics.coldChainSlaPct,
          target: 80,
          passed: s.metrics.coldChainSlaPct >= 80,
        }),
      },
      {
        id: 'dlq',
        label: 'Clear e-AWB DLQ',
        targetText: '0 pending',
        check: (s) => ({
          current: s.dlq.length,
          target: 0,
          passed: s.dlq.length === 0 && s.incidentsResolvedCount >= 1,
        }),
      },
      {
        id: 'inc',
        label: 'Resolve Incidents',
        targetText: '≥ 2 resolved',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 2,
          passed: s.incidentsResolvedCount >= 2,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'a4-chiller',
        atSec: 14,
        alertText: 'CEIV Pharma chiller trip! Restore chiller & optimize RKN bays.',
        apply: (s) => toggleChillerOutage(s, emitFor(s)),
      },
      {
        id: 'a4-edi',
        atSec: 36,
        alertText: 'e-AWB / Customs EDI outage — enable Idempotent Retry & flush DLQ.',
        apply: (s) => toggleCustomsEdiOutage(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'Active pharma containers tolerate narrow thermal windows; fast chiller recovery plus idempotent e-AWB retries prevent cargo spoilage.',
  },
  {
    id: 5,
    code: 'A05',
    title: 'Fog & Landside Gridlock',
    subtitle: 'Absorb a 3× surge, repair MDL-1 fault & keep forwarder trucks moving',
    difficulty: 'Very Hard',
    durationSec: 205,
    layoutId: 'INTL_GATEWAY',
    startSurge: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: false,
      minArrivalRate: 6,
      maxArrivalRate: 16,
      allowBayOptimization: true,
      maxOptimizationsPerShift: 3,
      allowCallFlight: true,
      allowedStandDispatch: ['FIFO', 'EARLIEST_STD', 'PRIORITY_CARGO'],
      allowedBayAllocation: ['NEAREST', 'ZONE_SEGREGATED', 'FLIGHT_WAVE'],
      allowedScreeningPolicy: ['STANDARD', 'SPX_FAST_TRACK', 'LOAD_BALANCED'],
      allowedGuardrails: [
        'dynamicGseEtvRebalance',
        'idempotentEdiRetryDlq',
        'tdasDockBackpressure',
      ],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'trucks',
        label: 'Serve Forwarder Trucks',
        targetText: '≥ 4 trucks',
        check: (s) => ({
          current: s.trucksCompleted,
          target: 4,
          passed: s.trucksCompleted >= 4,
        }),
      },
      {
        id: 'ulds',
        label: 'Handle Cargo Volume',
        targetText: '≥ 20 ULDs',
        check: (s) => ({
          current: s.uldsHandled,
          target: 20,
          passed: s.uldsHandled >= 20,
        }),
      },
      {
        id: 'repair',
        label: 'Resolve Faults',
        targetText: '≥ 2 resolved',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 2,
          passed: s.incidentsResolvedCount >= 2,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'a5-mdl',
        atSec: 15,
        alertText: 'MDL-1 hydraulic fault on Stand 1 — click Repair MDL-1!',
        apply: (s) => triggerLoaderFault(s, 'MDL-1', emitFor(s)),
      },
      {
        id: 'a5-fog',
        atSec: 40,
        alertText: 'Dense fog ATC hold active — clear hold to restore ramp speed.',
        apply: (s) => toggleFogGroundStop(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'TDAS appointment backpressure shields landside docks from surge saturation while ramp crews keep widebody loaders turning.',
  },
  {
    id: 6,
    code: 'A06',
    title: 'Global Express Peak',
    subtitle: 'Command a Mega Express Sort Hub through full multi-fault storm',
    difficulty: 'Boss',
    durationSec: 240,
    layoutId: 'MEGA_EXPRESS_HUB',
    scrambleHall: true,
    startSurge: true,
    startGuardrailsOff: true,
    rules: {
      allowChaosTab: true,
      arrivalRateLocked: false,
      minArrivalRate: 8,
      maxArrivalRate: 18,
      allowBayOptimization: true,
      maxOptimizationsPerShift: 4,
      allowCallFlight: true,
      allowedStandDispatch: ['FIFO', 'EARLIEST_STD', 'PRIORITY_CARGO'],
      allowedBayAllocation: ['NEAREST', 'ZONE_SEGREGATED', 'FLIGHT_WAVE'],
      allowedScreeningPolicy: ['STANDARD', 'SPX_FAST_TRACK', 'LOAD_BALANCED'],
      allowedGuardrails: [
        'dynamicGseEtvRebalance',
        'idempotentEdiRetryDlq',
        'tdasDockBackpressure',
      ],
      allowManualFaultInjection: false,
      allowRetryDlq: true,
    },
    objectives: [
      {
        id: 'ulds',
        label: 'Peak ULD Throughput',
        targetText: '≥ 28 ULDs',
        check: (s) => ({
          current: s.uldsHandled,
          target: 28,
          passed: s.uldsHandled >= 28,
        }),
      },
      {
        id: 'turn',
        label: 'Turn Widebody Flights',
        targetText: '≥ 2 flights',
        check: (s) => ({
          current: s.flightsTurned,
          target: 2,
          passed: s.flightsTurned >= 2,
        }),
      },
      {
        id: 'inc',
        label: 'Resolve Storm Incidents',
        targetText: '≥ 3 resolved',
        check: (s) => ({
          current: s.incidentsResolvedCount,
          target: 3,
          passed: s.incidentsResolvedCount >= 3,
        }),
      },
      {
        id: 'dlq',
        label: 'Zero Pending DLQ',
        targetText: '0 pending',
        check: (s) => ({
          current: s.dlq.length,
          target: 0,
          passed: s.dlq.length === 0,
        }),
      },
    ],
    scriptedEvents: [
      {
        id: 'a6-mdl',
        atSec: 18,
        alertText: 'MDL-1 hydraulic fault!',
        apply: (s) => triggerLoaderFault(s, 'MDL-1', emitFor(s)),
      },
      {
        id: 'a6-chiller',
        atSec: 36,
        alertText: 'CEIV Cold-Room chiller trip!',
        apply: (s) => toggleChillerOutage(s, emitFor(s)),
      },
      {
        id: 'a6-edi',
        atSec: 58,
        alertText: 'e-AWB Customs EDI outage!',
        apply: (s) => toggleCustomsEdiOutage(s, emitFor(s)),
      },
      {
        id: 'a6-xr',
        atSec: 78,
        alertText: 'X-Ray alarm spike across screening lanes!',
        apply: (s) => toggleXrayAlarmSpike(s, emitFor(s)),
      },
    ],
    lessonLearned:
      'Resilient global air hubs combine self-healing guardrails, zoned ETV automation, and disciplined operator escalation.',
  },
];

export function createAirMissionSimulation(missionId: number): {
  state: AirSimulationState;
  mission: AirMissionDefinition;
} {
  const mission =
    AIR_MISSIONS.find((m) => m.id === missionId) ?? AIR_MISSIONS[0];
  const state = createInitialAirSimulation(mission.layoutId, {
    manualOperations: true,
    scramble: Boolean(mission.scrambleHall),
    seed: 202600 + mission.id * 97,
  });
  state.missionRules = { ...mission.rules };
  state.truckArrivalRatePerMin = mission.rules.minArrivalRate;

  if (mission.startGuardrailsOff) {
    state.resilience = {
      dynamicGseEtvRebalance: false,
      idempotentEdiRetryDlq: false,
      tdasDockBackpressure: false,
    };
  }
  if (mission.startSurge) {
    toggleExpressSurge(state, emitFor(state));
  }
  return { state, mission };
}

export function processAirMissionTick(
  state: AirSimulationState,
  mission: AirMissionDefinition,
  firedEventIds: Set<string>
): string | null {
  let latestAlert: string | null = null;
  for (const evt of mission.scriptedEvents) {
    if (!firedEventIds.has(evt.id) && state.simSeconds >= evt.atSec) {
      firedEventIds.add(evt.id);
      evt.apply(state);
      latestAlert = evt.alertText;
    }
  }
  return latestAlert;
}

export function evaluateAirMissionObjectives(
  state: AirSimulationState,
  mission: AirMissionDefinition
): AirObjectiveStatus[] {
  return mission.objectives.map((o) => {
    const res = o.check(state);
    return {
      id: o.id,
      label: o.label,
      targetText: o.targetText,
      current: res.current,
      target: res.target,
      passed: res.passed,
    };
  });
}

export function gradeAirMissionResult(
  state: AirSimulationState,
  mission: AirMissionDefinition
): AirMissionResult {
  const objectives = evaluateAirMissionObjectives(state, mission);
  const passedCount = objectives.filter((o) => o.passed).length;
  const allPassed = passedCount === objectives.length;

  // Anti-AFK guarantee: doing zero actions yields F / 0 pts
  if (state.manualActionsCount === 0 && !allPassed) {
    return {
      missionId: mission.id,
      code: mission.code,
      title: mission.title,
      passed: false,
      rank: 'F',
      stars: 0,
      score: 0,
      objectives,
      lessonLearned: mission.lessonLearned,
    };
  }

  const ratio = passedCount / Math.max(1, objectives.length);
  const baseScore = Math.round(ratio * 700);
  const bonus = Math.min(300, state.uldsHandled * 5 + state.incidentsResolvedCount * 40);
  const score = Math.min(1000, baseScore + bonus);

  let rank: AirMissionRank = 'F';
  let stars: 0 | 1 | 2 | 3 = 0;
  if (allPassed) {
    if (score >= 900) {
      rank = 'S';
      stars = 3;
    } else if (score >= 800) {
      rank = 'A';
      stars = 3;
    } else if (score >= 700) {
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
    passed: allPassed,
    rank,
    stars,
    score: allPassed ? score : Math.min(490, score),
    objectives,
    lessonLearned: mission.lessonLearned,
  };
}
