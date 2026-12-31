import { DEFAULT_SIM_SEED, nextSeededRandom } from '../prng';
import {
  enqueuePortDlq,
  repairStsCraneImmediate,
  runRetryPortDlq,
  startCraneRepair,
  stepPortIncidents,
  toggleCustomsEdiOutage,
  toggleDrayageSurge,
  toggleHighWind,
  toggleReeferPowerOutage,
  triggerStsCraneFault,
} from './chaos';
import {
  BERTH_POCKET_Y,
  buildPortBlueprint,
  CRANE_LOAD_Y,
  FAIRWAY_Y,
  getBerthVesselLength,
  HIGHWAY_Y,
  ITV_APRON_Y,
  PORT_LAYOUT_META,
  QUAY_WALL_Y,
  RAIL_TRACK_Y,
  TRACTOR_STANDBY_Y,
  TRUCK_TRANSFER_Y,
  WAITING_BERTH_Y,
} from './layout';
import {
  countBuriedUrgentContainers,
  extractContainerFromStack,
  findReadyContainerForFlow,
  placeContainerInStack,
  refreshStackRiskFlags,
  runYardHousekeeping,
  selectYardStackForContainer,
  simulateYardScramble,
} from './tos';
import type {
  Berth,
  Container,
  ContainerCargoType,
  ContainerFlow,
  CraneDispatchStrategy,
  DrayageTruck,
  PortEvent,
  PortEventType,
  PortLayoutId,
  PortManualActionKind,
  PortManualPrompt,
  PortMetricsSnapshot,
  PortMissionRules,
  PortResilienceConfig,
  PortSandboxMode,
  PortSimulationState,
  StackingStrategy,
  StsCrane,
  TractorPoolingMode,
  Vessel,
} from './types';

const VESSEL_NAMES = [
  { name: 'MV Horizon Star', line: 'Maersk' },
  { name: 'MSC Pacific Queen', line: 'MSC' },
  { name: 'CMA CGM Aurora', line: 'CMA CGM' },
  { name: 'ONE Crimson Wave', line: 'ONE' },
  { name: 'Ever Meridian', line: 'Evergreen' },
  { name: 'Hapag Nordic', line: 'Hapag-Lloyd' },
];

const CARRIER_PREFIXES = ['MSCU', 'MAEU', 'CMAU', 'ONEU', 'EGHU', 'HLXU'];
const MAX_PORT_EVENTS = 140;
const MAX_PORT_TELEMETRY = 40;
const TELEMETRY_INTERVAL_SEC = 2.0;
const TAS_MAX_ACTIVE_TRUCKS = 4;
const VESSEL_FAIRWAY_GAP = 2.6;
const VESSEL_UNDOCK_CLEARANCE = 3.2;
const FAIRWAY_COMMIT_Y = 3.55;
const UNDOCK_HOLD_MIN_Y = 3.55;
const UNDOCK_HOLD_MAX_Y = 4.05;
const VESSEL_UPSTREAM_APPROACH_BUFFER = 4.2;
const DRAY_MERGE_COMMIT_Y = HIGHWAY_Y - 1.75;
const DRAY_MERGE_HOLD_MIN_Y = HIGHWAY_Y - 2.15;
const DRAY_HIGHWAY_MIN_GAP = 2.95;
const DRAY_GATE_IN_SPEED = 2.6;
const DRAY_GATE_OUT_SPEED = 3.0;

export function appendPortEvent(
  state: PortSimulationState,
  type: PortEventType,
  message: string,
  entityId?: string
): void {
  state.nextEventSeq += 1;
  const ev: PortEvent = {
    id: `PEVT-${state.nextEventSeq}`,
    simSec: state.simSeconds,
    type,
    message,
    entityId,
  };
  state.events.unshift(ev);
  if (state.events.length > MAX_PORT_EVENTS) {
    state.events.length = MAX_PORT_EVENTS;
  }
}

function makeContainer(
  state: PortSimulationState,
  flow: ContainerFlow,
  cargoOverride?: ContainerCargoType,
  dueOffsetSec?: number,
  vesselId?: string
): Container {
  state.nextContainerSeq += 1;
  const prefix =
    CARRIER_PREFIXES[state.nextContainerSeq % CARRIER_PREFIXES.length];
  const serial = 100000 + ((state.nextContainerSeq * 7919) % 899999);
  const rCargo = nextSeededRandom(state);
  const cargoType: ContainerCargoType =
    cargoOverride ??
    (rCargo < 0.16
      ? 'REEFER'
      : rCargo < 0.25
        ? 'HAZMAT'
        : rCargo < 0.34
          ? 'EMPTY'
          : 'DRY');
  const size = nextSeededRandom(state) < 0.58 ? '40FT' : '20FT';
  const offset =
    dueOffsetSec ?? 35 + Math.floor(nextSeededRandom(state) * 140);

  return {
    id: `${prefix}-${serial}`,
    size,
    teu: size === '40FT' ? 2 : 1,
    flow,
    cargoType,
    weightTons:
      size === '40FT'
        ? 24 + Math.round(nextSeededRandom(state) * 10)
        : 14 + Math.round(nextSeededRandom(state) * 8),
    customsStatus:
      flow === 'EXPORT'
        ? 'CLEARED'
        : nextSeededRandom(state) < 0.72
          ? 'CLEARED'
          : 'PENDING',
    vesselId,
    departureDueSec: state.simSeconds + offset,
    createdAtSec: state.simSeconds,
    reeferTempC:
      cargoType === 'REEFER' ? -18.5 + nextSeededRandom(state) * 1.2 : 20,
    reeferAlarm: false,
    rehandleCount: 0,
  };
}

const TRACTOR_VERT_INNER_OFFSET = 0.55;
const TRACTOR_VERT_OUTER_OFFSET = 1.1;
const APRON_WEST_FAST_Y = 11.0;
const APRON_WEST_LOCAL_Y = 11.8;
const APRON_EAST_LOCAL_Y = 13.0;
const APRON_EAST_FAST_Y = 13.8;
const UPPER_ACCESS_WEST_Y = 14.9;
const UPPER_ACCESS_EAST_Y = 15.7;
const BOULEVARD_WEST_Y = 21.4;
const BOULEVARD_EAST_Y = 22.3;
const RAIL_APRON_WEST_Y = 26.75;
const RAIL_APRON_EAST_Y = 27.55;

function getRoadBand(y: number): number {
  if (y < 10.4) return 0; // Crane Loading Bay (9.7)
  if (y < 14.35) return 1; // 4-Lane Quay Apron Highway (W: 11.0/11.8, E: 13.0/13.8)
  if (y < 16.4) return 2; // Upper Yard Access (W: 14.9, E: 15.7)
  if (y < 23.0) return 3; // Central Boulevard & Lower Yard Access (W: 21.4, E: 22.3; standby 20.3)
  return 4; // 2-Lane Rail Apron (W: 26.75, E: 27.55)
}

function getDirectionalLaneY(
  baseY: number,
  goingEast: boolean,
  useExpressLane = false
): number {
  const band = getRoadBand(baseY);
  if (band === 0) return CRANE_LOAD_Y;
  if (band === 1) {
    if (goingEast) return useExpressLane ? APRON_EAST_FAST_Y : APRON_EAST_LOCAL_Y;
    return useExpressLane ? APRON_WEST_FAST_Y : APRON_WEST_LOCAL_Y;
  }
  if (band === 2) return goingEast ? UPPER_ACCESS_EAST_Y : UPPER_ACCESS_WEST_Y;
  if (band === 3) return goingEast ? BOULEVARD_EAST_Y : BOULEVARD_WEST_Y;
  return goingEast ? RAIL_APRON_EAST_Y : RAIL_APRON_WEST_Y;
}

/**
 * Computes an axis-aligned multi-lane road path strictly along paved horizontal lanes
 * and wide vertical cross-avenues so tractors spread across express/local lanes, never
 * cut across yard stacks, never drive through the parked staging bay, and turn cleanly
 * underneath STS cranes.
 */
export function buildOrthogonalRoadPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  avenues: number[],
  useExpressLane = false
): Array<{ x: number; y: number }> {
  const waypoints: Array<{ x: number; y: number }> = [];
  const startIsCrane = fromY < 10.4;
  const endIsCrane = toY < 10.4;
  const startIsStandby = Math.abs(fromY - TRACTOR_STANDBY_Y) < 0.35;
  const endIsStandby = Math.abs(toY - TRACTOR_STANDBY_Y) < 0.35;

  // Treat crane-bay departures/arrivals via the Quay Apron Local lanes (Band 1)
  // and staging-bay departures/arrivals via the Central Boulevard lanes (Band 3).
  const effFromY = startIsCrane
    ? ITV_APRON_Y
    : startIsStandby
      ? BOULEVARD_WEST_Y
      : fromY;
  const effToY = endIsCrane
    ? ITV_APRON_Y
    : endIsStandby
      ? BOULEVARD_WEST_Y
      : toY;

  const startBand = getRoadBand(effFromY);
  const endBand = getRoadBand(effToY);
  const expressH = useExpressLane && !startIsCrane && !endIsCrane;

  if (startBand === endBand) {
    const laneY = getDirectionalLaneY(effToY, toX >= fromX, expressH);
    if (startIsCrane || startIsStandby || Math.abs(fromY - laneY) > 0.15) {
      waypoints.push({ x: fromX, y: laneY });
    }
    if (Math.abs(toX - fromX) > 0.1 || !endIsCrane) {
      waypoints.push({ x: toX, y: laneY });
    }
    if (endIsCrane) {
      waypoints.push({ x: toX, y: CRANE_LOAD_Y });
    } else if (endIsStandby) {
      waypoints.push({ x: toX, y: TRACTOR_STANDBY_Y });
    }
    return waypoints;
  }

  // Pick nearest clear vertical avenue minimizing total Manhattan detour
  let bestAve = avenues[0] ?? 2.4;
  let bestCost = Infinity;
  for (const ax of avenues) {
    const cost = Math.abs(fromX - ax) + Math.abs(toX - ax);
    if (cost < bestCost) {
      bestCost = cost;
      bestAve = ax;
    }
  }

  const goingSouth = effToY > effFromY;
  const vertOffset = useExpressLane
    ? TRACTOR_VERT_OUTER_OFFSET
    : TRACTOR_VERT_INNER_OFFSET;
  const aveLaneX = bestAve + (goingSouth ? -vertOffset : vertOffset);
  const startLaneY = getDirectionalLaneY(
    effFromY,
    aveLaneX >= fromX,
    useExpressLane && !startIsCrane
  );
  const endLaneY = getDirectionalLaneY(
    effToY,
    toX >= aveLaneX,
    useExpressLane && !endIsCrane
  );

  if (startIsCrane || startIsStandby || Math.abs(fromY - startLaneY) > 0.15) {
    waypoints.push({ x: fromX, y: startLaneY });
  }
  if (Math.abs(fromX - aveLaneX) > 0.25) {
    waypoints.push({ x: aveLaneX, y: startLaneY });
  }
  waypoints.push({ x: aveLaneX, y: endLaneY });
  if (Math.abs(toX - aveLaneX) > 0.25) {
    waypoints.push({ x: toX, y: endLaneY });
  }
  if (endIsCrane) {
    waypoints.push({ x: toX, y: CRANE_LOAD_Y });
  } else if (endIsStandby) {
    waypoints.push({ x: toX, y: TRACTOR_STANDBY_Y });
  }
  return waypoints;
}

function isFairwayEntryClear(
  state: PortSimulationState,
  vesselLength: number
): boolean {
  const spawnX = -vesselLength / 2 - 1.5;
  for (const other of state.vessels) {
    if (other.y < FAIRWAY_COMMIT_Y) {
      const minDist = (vesselLength + other.lengthCells) / 2 + VESSEL_FAIRWAY_GAP;
      if (other.x - spawnX < minDist + 1.5 && other.x > spawnX - minDist) {
        return false;
      }
    }
  }
  return true;
}

function spawnVesselForBerth(
  state: PortSimulationState,
  berth: Berth,
  mode: 'BERTHED' | 'WAITING' | 'FAIRWAY'
): Vessel | null {
  const berthCenterX = (berth.xStart + berth.xEnd) / 2;
  const lengthCells = getBerthVesselLength(berth.xEnd - berth.xStart);

  if (mode === 'FAIRWAY' && !isFairwayEntryClear(state, lengthCells)) {
    return null;
  }

  state.nextVesselSeq += 1;
  const meta = VESSEL_NAMES[(state.nextVesselSeq - 1) % VESSEL_NAMES.length];
  const isMissionOpeningCall =
    state.missionId !== null && state.nextVesselSeq === 1;
  const manifestCount = isMissionOpeningCall
    ? 4
    : 6 + Math.floor(nextSeededRandom(state) * 4);
  const vesselId = `VSL-${String(state.nextVesselSeq).padStart(2, '0')}`;
  const manifest: Container[] = [];
  for (let i = 0; i < manifestCount; i++) {
    manifest.push(makeContainer(state, 'IMPORT', undefined, 40 + i * 14, vesselId));
  }
  const exportTargetCount = isMissionOpeningCall
    ? 2
    : 4 + Math.floor(nextSeededRandom(state) * 3);

  const vessel: Vessel = {
    id: vesselId,
    name: meta.name,
    line: meta.line,
    berthId: berth.id,
    x: mode === 'FAIRWAY' ? -lengthCells / 2 - 1.5 : berthCenterX,
    targetX: berthCenterX,
    y:
      mode === 'BERTHED'
        ? BERTH_POCKET_Y
        : mode === 'WAITING'
          ? WAITING_BERTH_Y
          : FAIRWAY_Y,
    lengthCells,
    phase:
      mode === 'BERTHED'
        ? 'BERTHED'
        : mode === 'WAITING'
          ? 'DOCKING'
          : 'APPROACHING',
    importManifest: manifest,
    exportTargetCount,
    exportLoadedCount: 0,
    dischargeTotal: manifest.length,
    dischargedCount: 0,
    arrivalSec: state.simSeconds,
    cutoffSec: isMissionOpeningCall
      ? state.simSeconds + 95
      : state.simSeconds + 100 + manifestCount * 8,
    awaitingAction: mode === 'WAITING' ? 'BERTH' : null,
  };

  berth.vesselId = vessel.id;
  state.vessels.push(vessel);
  appendPortEvent(
    state,
    mode === 'BERTHED' ? 'VESSEL_BERTHED' : 'VESSEL_ARRIVED',
    `${vessel.name} (${vessel.line}) ${
      mode === 'BERTHED'
        ? 'berthed'
        : mode === 'WAITING'
          ? 'holding off'
          : 'entering fairway for'
    } ${berth.label} · ${manifestCount} imp / ${exportTargetCount} exp`,
    vessel.id
  );
  return vessel;
}

export function createInitialPortSimulation(
  layoutId: PortLayoutId = 'FEEDER_PORT',
  options?: {
    seed?: number;
    manualOperations?: boolean;
    scrambleYard?: boolean;
    missionId?: number | null;
    missionRules?: PortMissionRules | null;
    startWithBerthedVessel?: boolean;
  }
): PortSimulationState {
  const seed = options?.seed ?? DEFAULT_SIM_SEED;
  const bp = buildPortBlueprint(layoutId);
  const startWithBerthed =
    options?.startWithBerthedVessel ?? !options?.manualOperations;

  const state: PortSimulationState = {
    tick: 0,
    simSeconds: 0,
    rngSeed: seed,
    rngState: seed,
    layoutId,
    width: bp.width,
    height: bp.height,
    hasRail: bp.hasRail,
    missionId: options?.missionId ?? null,
    missionRules: options?.missionRules ?? null,
    activeScenario: 'BASELINE',
    manualOperations: Boolean(options?.manualOperations),
    truckArrivalRatePerMin: 4,
    truckSpawnAccumulator: 0,
    nextVesselSeq: 0,
    nextContainerSeq: 0,
    nextTruckSeq: 0,
    nextEventSeq: 0,
    nextDlqSeq: 0,
    nextIncidentSeq: 0,
    berths: bp.berths,
    vessels: [],
    stsCranes: bp.stsCranes,
    yardBlocks: bp.yardBlocks,
    yardStacks: bp.yardStacks,
    yardStackList: bp.yardStackList,
    yardCranes: bp.yardCranes,
    landsideCranes: bp.landsideCranes,
    tractors: bp.tractors,
    verticalAvenues: bp.verticalAvenues,
    gateLanes: bp.gateLanes,
    trucks: [],
    railTrain: null,
    railTimerSec: bp.hasRail ? 6 : 9999,
    ediHub: bp.ediHub,
    tos: {
      stackingStrategy: 'SEGREGATED',
      craneDispatch: 'FIFO_BERTH',
      tractorPooling: 'DEDICATED',
    },
    chaos: {
      highWindActive: false,
      customsEdiOutage: false,
      reeferPowerOutage: false,
      drayageSurgeActive: false,
      faultedCraneIds: [],
    },
    resilience: {
      dynamicCraneRebalance: true,
      idempotentEdiRetryDlq: true,
      tasAppointmentBackpressure: true,
    },
    dlq: [],
    incidents: [],
    manualPrompts: [],
    groomingsUsed: 0,
    isYardGroomed: false,
    lastGroomReport: null,
    grossMoves: 0,
    teuHandled: 0,
    dualCyclesCompleted: 0,
    totalRehandles: 0,
    vesselsTurned: 0,
    vesselsOnTime: 0,
    trucksServed: 0,
    truckTurnTimesSec: [],
    reeferChecksTotal: 0,
    reeferChecksMet: 0,
    railTeuLoaded: 0,
    cranesRepairedCount: 0,
    incidentsResolvedCount: 0,
    manualActionsCount: 0,
    ediRetryAccumulatorSec: 0,
    telemetry: [],
    telemetryAccumulatorSec: 0,
    events: [],
    metrics: computePortMetricsEmpty(),
    vesselSpawnCooldownSec: 5,
  };

  // Seed realistic initial yard containers (mostly well-ordered so Baseline isn't flooded red)
  for (let i = 0; i < state.yardStackList.length; i++) {
    const stack = state.yardStackList[i];
    const seedCount = i % 3 === 0 ? 3 : i % 2 === 0 ? 2 : 1;
    for (let t = 0; t < Math.min(seedCount, stack.maxTiers - 1); t++) {
      const flow: ContainerFlow =
        stack.blockKind === 'IMPORT'
          ? 'IMPORT'
          : stack.blockKind === 'EXPORT' || stack.blockKind === 'RAIL_BUFFER'
            ? 'EXPORT'
            : t % 2 === 0
              ? 'IMPORT'
              : 'EXPORT';
      const cargo: ContainerCargoType =
        stack.blockKind === 'REEFER'
          ? 'REEFER'
          : stack.blockKind === 'HAZMAT'
            ? 'HAZMAT'
            : 'DRY';
      const c = makeContainer(state, flow, cargo, 25 + ((i * 11 + t * 27) % 120));
      c.customsStatus = 'CLEARED';
      stack.tiers.push(c);
    }

    if (stack.tiers.length >= 2) {
      // Earliest-departure box on TOP (end of array) by default
      stack.tiers.sort((a, b) => b.departureDueSec - a.departureDueSec);
      // Leave ~12% naturally buried stacks for realistic terminal operations
      if (i % 8 === 0) {
        stack.tiers.reverse();
      }
    }
  }

  if (options?.scrambleYard) {
    simulateYardScramble(state);
  }

  // Spawn initial vessels cleanly without overlapping
  if (state.berths[0]) {
    spawnVesselForBerth(
      state,
      state.berths[0],
      startWithBerthed ? 'BERTHED' : 'WAITING'
    );
  }
  if (state.berths[1] && !options?.manualOperations) {
    spawnVesselForBerth(state, state.berths[1], 'FAIRWAY');
  }

  // Seed 2 spaced drayage trucks
  if (!options?.manualOperations) {
    spawnDrayageTruck(state);
  }

  appendPortEvent(
    state,
    'SCENARIO_LOADED',
    `${PORT_LAYOUT_META[layoutId].name} online (${state.berths.length} berths, ${state.stsCranes.length} STS, ${state.tractors.length} ${state.tractors[0]?.kind ?? 'ITV'}s)`
  );

  recomputePortMetrics(state);
  pushTelemetryPoint(state);
  rebuildManualPrompts(state);
  return state;
}

function computePortMetricsEmpty(): PortMetricsSnapshot {
  return {
    gmph: 0,
    grossMoves: 0,
    teuHandled: 0,
    dualCyclesCompleted: 0,
    berthSlaPct: 100,
    vesselsTurned: 0,
    vesselsOnTime: 0,
    rehandleRatePct: 0,
    totalRehandles: 0,
    buriedUrgentCount: 0,
    avgTruckTurnSec: 0,
    trucksServed: 0,
    activeGateTrucks: 0,
    yardUtilizationPct: 0,
    reeferCompliancePct: 100,
    craneUtilizationPct: 0,
    activeExceptions: 0,
    dlqPending: 0,
    dlqRecovered: 0,
    backpressureActive: false,
    railTeuLoaded: 0,
    pendingManualActions: 0,
  };
}

function spawnDrayageTruck(state: PortSimulationState): boolean {
  const activeCount = state.trucks.length;
  if (
    state.resilience.tasAppointmentBackpressure &&
    activeCount >= TAS_MAX_ACTIVE_TRUCKS
  ) {
    return false;
  }
  if (activeCount >= 7) return false;

  // Don't spawn directly on top of another truck near west highway entry
  if (state.trucks.some((t) => t.y > DRAY_MERGE_COMMIT_Y && t.x < 1.8)) {
    return false;
  }

  const freeLane = state.gateLanes.find((l) => !l.activeTruckId);
  if (!freeLane) return false;

  state.nextTruckSeq += 1;
  const flow: DrayageTruck['flow'] =
    freeLane.direction === 'IN' ? 'DROP_EXPORT' : 'PICKUP_IMPORT';
  const truck: DrayageTruck = {
    id: `TRK-${String(state.nextTruckSeq).padStart(3, '0')}`,
    label: `DRAY-${state.nextTruckSeq}`,
    x: -2.2,
    y: HIGHWAY_Y,
    targetX: freeLane.x,
    targetY: TRUCK_TRANSFER_Y,
    headingRad: 0,
    renderHeadingRad: 0,
    waypoints: [
      { x: freeLane.x, y: HIGHWAY_Y },
      { x: freeLane.x, y: TRUCK_TRANSFER_Y },
    ],
    laneId: freeLane.id,
    flow,
    phase: 'GATE_IN',
    container:
      flow === 'DROP_EXPORT'
        ? makeContainer(
            state,
            'EXPORT',
            undefined,
            50 + Math.floor(nextSeededRandom(state) * 90)
          )
        : null,
    arrivedAtSec: state.simSeconds,
    dwellTimerSec: 2.6,
  };
  freeLane.activeTruckId = truck.id;
  state.trucks.push(truck);
  appendPortEvent(
    state,
    'TRUCK_GATE_IN',
    `${truck.label} arrived at ${freeLane.label} (${flow === 'DROP_EXPORT' ? 'Export drop-off' : 'Import pickup'})`,
    truck.id
  );
  return true;
}

function getEffectiveStsCycleSec(
  state: PortSimulationState,
  crane: StsCrane
): number {
  let base = 2.6;
  if (state.tos.craneDispatch === 'SHORTEST_TURNAROUND') base = 2.2;
  if (state.tos.craneDispatch === 'DUAL_CYCLING') base = 2.0;

  if (state.chaos.highWindActive) {
    const mult = state.resilience.dynamicCraneRebalance ? 1.45 : 2.35;
    base *= mult;
  }
  const berthFaults = state.stsCranes.filter(
    (c) =>
      c.berthId === crane.berthId &&
      c.id !== crane.id &&
      (c.state === 'FAULTED' || c.state === 'REPAIRING')
  ).length;
  if (berthFaults > 0 && state.resilience.dynamicCraneRebalance) {
    base *= 0.85;
  }
  return base;
}

function hasFairwayShipAhead(
  state: PortSimulationState,
  vessel: Vessel,
  gap: number
): boolean {
  for (const other of state.vessels) {
    if (other.id === vessel.id) continue;
    // Only yield to vessels strictly inside the committed fairway zone
    if (other.y >= FAIRWAY_COMMIT_Y) continue;
    const isAhead =
      other.x > vessel.x || (other.x === vessel.x && other.id > vessel.id);
    if (isAhead) {
      const minSep = (vessel.lengthCells + other.lengthCells) / 2 + gap;
      if (other.x - vessel.x < minSep) return true;
    }
  }
  return false;
}

function isFairwaySlotClearForUndock(
  state: PortSimulationState,
  vessel: Vessel
): boolean {
  for (const other of state.vessels) {
    if (other.id === vessel.id) continue;
    if (other.y >= FAIRWAY_COMMIT_Y) continue;
    let minSep =
      (vessel.lengthCells + other.lengthCells) / 2 + VESSEL_UNDOCK_CLEARANCE;
    if (
      other.x < vessel.x &&
      (other.phase === 'APPROACHING' || other.phase === 'DEPARTING')
    ) {
      minSep += VESSEL_UPSTREAM_APPROACH_BUFFER;
    }
    if (Math.abs(other.x - vessel.x) < minSep) return false;
  }
  return true;
}

function stepVessels(state: PortSimulationState, dtSec: number): void {
  for (let i = state.vessels.length - 1; i >= 0; i--) {
    const v = state.vessels[i];
    const berth = state.berths.find((b) => b.id === v.berthId);
    if (!berth) continue;

    if (v.phase === 'APPROACHING') {
      // One-way west -> east outer fairway with collision-free spacing
      if (hasFairwayShipAhead(state, v, VESSEL_FAIRWAY_GAP)) {
        continue;
      }
      const speed = 3.2;
      const dx = v.targetX - v.x;
      if (Math.abs(dx) <= speed * dtSec) {
        v.x = v.targetX;
        v.phase = 'DOCKING';
        v.dockHoldSec = 0.6;
      } else {
        v.x += Math.sign(dx) * speed * dtSec;
      }
      continue;
    }

    if (v.phase === 'DOCKING') {
      // Wait for Port Control Tower docking approval (extended & released by VTS audio on approval)
      if ((v.dockHoldSec ?? 0) > 0) {
        v.dockHoldSec = Math.max(0, (v.dockHoldSec ?? 0) - dtSec);
        continue;
      }
      if (state.manualOperations && v.awaitingAction === 'BERTH') {
        if (!v.overdueWarned && state.simSeconds - v.arrivalSec > 35) {
          v.overdueWarned = true;
          appendPortEvent(
            state,
            'MISSION_EVENT',
            `SLA BREACH: ${v.name} overdue awaiting berth clearance — click BERTH VESSEL!`,
            v.id
          );
        }
        continue;
      }
      const dockSpeed = 0.82;
      const nextY = v.y + dockSpeed * dtSec;
      if (
        state.manualOperations &&
        v.y < WAITING_BERTH_Y &&
        nextY >= WAITING_BERTH_Y
      ) {
        v.y = WAITING_BERTH_Y;
        v.awaitingAction = 'BERTH';
        continue;
      }
      if (nextY >= BERTH_POCKET_Y) {
        v.y = BERTH_POCKET_Y;
        v.phase = 'BERTHED';
        appendPortEvent(
          state,
          'VESSEL_BERTHED',
          `${v.name} moored at ${berth.label}`,
          v.id
        );
      } else {
        v.y = nextY;
      }
      continue;
    }

    if (v.phase === 'BERTHED') {
      const done =
        v.importManifest.length === 0 &&
        v.exportLoadedCount >= v.exportTargetCount;
      const cutoffExpired = state.simSeconds >= v.cutoffSec;

      if (done || (cutoffExpired && !state.manualOperations)) {
        if (state.manualOperations && !v.awaitingAction) {
          v.awaitingAction = 'DISPATCH';
        } else if (!state.manualOperations) {
          departVessel(state, v, berth);
        }
      } else if (
        state.manualOperations &&
        v.cutoffSec - state.simSeconds <= 18 &&
        !v.awaitingAction
      ) {
        v.awaitingAction = 'DISPATCH';
      }
      if (state.manualOperations && cutoffExpired && !v.overdueWarned) {
        v.overdueWarned = true;
        appendPortEvent(
          state,
          'MISSION_EVENT',
          `SLA BREACH: ${v.name} missed cutoff window — dispatch immediately!`,
          v.id
        );
      }
      continue;
    }

    if (v.phase === 'UNDOCKING') {
      // Hold moored until Port Control Tower undocking approval finishes (released immediately on approval)
      if ((v.undockHoldSec ?? 0) > 0) {
        v.undockHoldSec = Math.max(0, (v.undockHoldSec ?? 0) - dtSec);
        continue;
      }
      // Hold strictly south of FAIRWAY_COMMIT_Y until the fairway slot is clear.
      // Once cleared past FAIRWAY_COMMIT_Y, the vessel is committed and never stops mid-channel.
      if (
        v.y >= UNDOCK_HOLD_MIN_Y &&
        v.y <= UNDOCK_HOLD_MAX_Y &&
        !isFairwaySlotClearForUndock(state, v)
      ) {
        v.y = Math.max(3.75, v.y);
        continue;
      }
      const undockSpeed = 0.82;
      const nextY = v.y - undockSpeed * dtSec;
      if (
        v.y >= UNDOCK_HOLD_MIN_Y &&
        nextY < UNDOCK_HOLD_MIN_Y &&
        !isFairwaySlotClearForUndock(state, v)
      ) {
        v.y = Math.max(3.75, v.y);
        continue;
      }
      if (nextY <= FAIRWAY_Y) {
        v.y = FAIRWAY_Y;
        v.phase = 'DEPARTING';
      } else {
        v.y = nextY;
      }
      continue;
    }

    // DEPARTING along open outer fairway (west -> east)
    if (hasFairwayShipAhead(state, v, VESSEL_FAIRWAY_GAP)) {
      continue;
    }
    v.x += 3.1 * dtSec;
    if (v.x > state.width + v.lengthCells / 2 + 2.5) {
      berth.vesselId = null;
      state.vessels.splice(i, 1);
    }
  }

  // Spawn replacement vessel cleanly via west fairway entry
  state.vesselSpawnCooldownSec -= dtSec;
  if (state.vesselSpawnCooldownSec <= 0) {
    const emptyBerth = state.berths.find((b) => !b.vesselId);
    if (emptyBerth) {
      const spawned = spawnVesselForBerth(state, emptyBerth, 'FAIRWAY');
      state.vesselSpawnCooldownSec = spawned ? 10 : 3;
    } else {
      state.vesselSpawnCooldownSec = 4;
    }
  }
}

function departVessel(
  state: PortSimulationState,
  vessel: Vessel,
  berth: Berth
): void {
  // Conserve any mid-cycle containers held by STS cranes on this berth
  for (const crane of state.stsCranes) {
    if (crane.berthId !== berth.id) continue;
    if (crane.activeContainer) {
      const c = crane.activeContainer;
      if (
        crane.state === 'DISCHARGING' ||
        crane.state === 'DUAL_CYCLING'
      ) {
        vessel.importManifest.unshift(c);
      } else {
        const stack = selectYardStackForContainer(state, c, crane.x);
        if (stack) placeContainerInStack(state, stack.id, c);
      }
      crane.activeContainer = null;
    }
    crane.cycleTimerSec = 0;
    if (crane.state !== 'FAULTED' && crane.state !== 'REPAIRING') {
      crane.state = 'IDLE';
    }
    releaseTractorsForCrane(state, crane.id);
  }

  const onTime =
    state.simSeconds <= vessel.cutoffSec &&
    vessel.importManifest.length === 0;
  vessel.phase = 'UNDOCKING';
  vessel.undockHoldSec = 0.6;
  vessel.awaitingAction = null;
  state.vesselsTurned += 1;
  if (onTime) state.vesselsOnTime += 1;

  appendPortEvent(
    state,
    'VESSEL_DEPARTED',
    `${vessel.name} undocking from ${berth.label} (${vessel.dischargedCount}/${vessel.dischargeTotal} imp, ${vessel.exportLoadedCount}/${vessel.exportTargetCount} exp) · ${onTime ? 'ON TIME' : 'LATE'}`,
    vessel.id
  );
}

function requestYardCraneForTractor(
  state: PortSimulationState,
  tractorId: string,
  stack: { id: string; blockId: string; x: number }
): void {
  const yc = state.yardCranes.find((c) => c.blockId === stack.blockId);
  if (!yc) return;
  if (yc.timerSec > 0) return;
  // Pre-position idle crane smoothly along rails while tractor is approaching
  if (!yc.assignedTractorId || yc.assignedTractorId === tractorId) {
    yc.assignedTractorId = tractorId;
    yc.targetX = Math.max(yc.minX, Math.min(yc.maxX, stack.x));
  } else {
    // Allow a tractor already parked waiting at this block to preempt a distant approaching tractor
    const currentOwner = state.tractors.find((t) => t.id === yc.assignedTractorId);
    const requester = state.tractors.find((t) => t.id === tractorId);
    if (
      requester?.state === 'WAITING_YARD_CRANE' &&
      (!currentOwner || currentOwner.state !== 'WAITING_YARD_CRANE')
    ) {
      yc.assignedTractorId = tractorId;
      yc.targetX = Math.max(yc.minX, Math.min(yc.maxX, stack.x));
    }
  }
}

function releaseTractorsForCrane(
  state: PortSimulationState,
  craneId: string
): void {
  for (const t of state.tractors) {
    if (
      t.targetCraneId === craneId &&
      t.taskKind !== 'RAIL_HAUL' &&
      (t.state === 'TO_QUAY' ||
        t.state === 'WAITING_CRANE' ||
        t.state === 'TO_YARD_PICKUP' ||
        t.state === 'WAITING_YARD_CRANE')
    ) {
      if (t.carrying) {
        // Re-stack carried export container back in the yard instead of losing it
        const alt = selectYardStackForContainer(state, t.carrying, t.x);
        if (alt) {
          t.state = 'TO_YARD';
          t.taskKind = 'IMPORT_HAUL';
          t.targetCraneId = undefined;
          t.targetStackId = alt.id;
          t.targetX = alt.x;
          t.targetY = alt.accessY;
          t.dwellTimerSec = 0;
          t.dwellTotalSec = undefined;
          t.waypoints = buildOrthogonalRoadPath(
            t.x,
            t.y,
            alt.x,
            alt.accessY,
            state.verticalAvenues
          );
          requestYardCraneForTractor(state, t.id, alt);
          continue;
        }
        t.carrying = null;
      }
      if (t.pendingPickupContainer) {
        const stack =
          (t.targetStackId ? state.yardStacks[t.targetStackId] : null) ??
          selectYardStackForContainer(state, t.pendingPickupContainer, t.x);
        if (stack) placeContainerInStack(state, stack.id, t.pendingPickupContainer);
        t.pendingPickupContainer = null;
      }
      t.state = 'IDLE';
      t.targetCraneId = undefined;
      t.targetStackId = undefined;
      t.dwellTimerSec = 0;
      t.dwellTotalSec = undefined;
      t.waypoints = routeHomeToStandby(state, t);
    }
  }
}

function findIdleTractorForBerth(
  state: PortSimulationState,
  crane: StsCrane
) {
  const pooling = state.tos.tractorPooling;
  const idleTractors = state.tractors.filter((t) => {
    if (t.state !== 'IDLE') return false;
    if (pooling === 'DEDICATED' && t.assignedBerthId !== crane.berthId) {
      if (!state.resilience.dynamicCraneRebalance) return false;
    }
    return true;
  });
  if (idleTractors.length === 0) return null;
  idleTractors.sort(
    (a, b) =>
      Math.hypot(a.x - crane.x, a.y - CRANE_LOAD_Y) -
      Math.hypot(b.x - crane.x, b.y - CRANE_LOAD_Y)
  );
  return idleTractors[0];
}

function dispatchTractorToCrane(
  state: PortSimulationState,
  crane: StsCrane
): boolean {
  // Don't double-dispatch if an import tractor is already en route or waiting under this crane
  const existing = state.tractors.find(
    (t) =>
      t.targetCraneId === crane.id &&
      t.taskKind === 'IMPORT_HAUL' &&
      (t.state === 'TO_QUAY' || t.state === 'WAITING_CRANE') &&
      !t.carrying
  );
  if (existing) return true;

  const tractor = findIdleTractorForBerth(state, crane);
  if (!tractor) return false;

  tractor.state = 'TO_QUAY';
  tractor.carrying = null;
  tractor.pendingPickupContainer = null;
  tractor.taskKind = 'IMPORT_HAUL';
  tractor.targetStackId = undefined;
  tractor.targetCraneId = crane.id;
  tractor.targetX = crane.x;
  tractor.targetY = CRANE_LOAD_Y;
  tractor.waypoints = buildOrthogonalRoadPath(
    tractor.x,
    tractor.y,
    crane.x,
    CRANE_LOAD_Y,
    state.verticalAvenues,
    true
  );
  return true;
}

function dispatchTractorForExport(
  state: PortSimulationState,
  crane: StsCrane
): boolean {
  const existing = state.tractors.find(
    (t) =>
      t.targetCraneId === crane.id &&
      t.taskKind === 'EXPORT_HAUL' &&
      (t.state === 'TO_YARD_PICKUP' ||
        t.state === 'WAITING_YARD_CRANE' ||
        t.state === 'TO_QUAY' ||
        t.state === 'WAITING_CRANE')
  );
  if (existing) return true;

  const tractor = findIdleTractorForBerth(state, crane);
  if (!tractor) return false;

  const readyExp = findReadyContainerForFlow(state, 'EXPORT', false);
  if (!readyExp) return false;

  const { container } = extractContainerFromStack(
    state,
    readyExp.stack.id,
    readyExp.container.id,
    (t, m, e) => appendPortEvent(state, t, m, e)
  );
  if (!container) return false;

  tractor.state = 'TO_YARD_PICKUP';
  tractor.carrying = null;
  tractor.pendingPickupContainer = container;
  tractor.taskKind = 'EXPORT_HAUL';
  tractor.targetStackId = readyExp.stack.id;
  tractor.targetCraneId = crane.id;
  tractor.targetX = readyExp.stack.x;
  tractor.targetY = readyExp.stack.accessY;
  tractor.waypoints = buildOrthogonalRoadPath(
    tractor.x,
    tractor.y,
    readyExp.stack.x,
    readyExp.stack.accessY,
    state.verticalAvenues,
    true
  );
  requestYardCraneForTractor(state, tractor.id, readyExp.stack);
  return true;
}

function stepStsCranes(state: PortSimulationState, dtSec: number): void {
  const emit = (t: PortEventType, m: string, e?: string) =>
    appendPortEvent(state, t, m, e);

  for (const crane of state.stsCranes) {
    if (crane.state === 'FAULTED' || crane.state === 'REPAIRING') {
      continue;
    }

    const berth = state.berths.find((b) => b.id === crane.berthId);
    const vessel = berth?.vesselId
      ? state.vessels.find(
          (v) => v.id === berth.vesselId && v.phase === 'BERTHED'
        )
      : null;

    if (!vessel) {
      crane.state = state.chaos.highWindActive ? 'WIND_PAUSED' : 'IDLE';
      crane.activeContainer = null;
      crane.cycleTimerSec = 0;
      crane.cycleTotalSec = 0;
      crane.trolleyY = Math.min(QUAY_WALL_Y - 0.5, crane.trolleyY + dtSec * 1.4);
      releaseTractorsForCrane(state, crane.id);
      continue;
    }

    if (crane.cycleTimerSec > 0) {
      crane.cycleTimerSec -= dtSec;
      const total = Math.max(0.1, crane.cycleTotalSec ?? 2.4);
      const p = Math.max(0, Math.min(1, 1 - crane.cycleTimerSec / total));
      const shipY = BERTH_POCKET_Y - 0.3;
      const truckY = CRANE_LOAD_Y;
      if (crane.state === 'DISCHARGING') {
        crane.trolleyY = shipY + (truckY - shipY) * p;
      } else if (crane.state === 'LOADING') {
        crane.trolleyY = truckY + (shipY - truckY) * p;
      } else if (crane.state === 'DUAL_CYCLING') {
        // First half: ship -> truck (import); second half: truck -> ship (export)
        crane.trolleyY =
          p < 0.5
            ? shipY + (truckY - shipY) * (p * 2)
            : truckY + (shipY - truckY) * ((p - 0.5) * 2);
      }

      if (crane.cycleTimerSec <= 0 && crane.activeContainer) {
        const c = crane.activeContainer;
        const completedState = crane.state;

        if (completedState === 'DISCHARGING' || completedState === 'DUAL_CYCLING') {
          const waitingTractor = state.tractors.find(
            (t) =>
              t.targetCraneId === crane.id &&
              t.state === 'WAITING_CRANE' &&
              !t.carrying
          );
          if (!waitingTractor) {
            // Keep container safely suspended on spreader until a tractor pulls under
            crane.cycleTimerSec = 0.05;
            dispatchTractorToCrane(state, crane);
            continue;
          }

          crane.activeContainer = null;
          crane.movesCompleted += 1;
          state.grossMoves += 1;
          state.teuHandled += c.teu;
          vessel.dischargedCount += 1;

          const destStack = selectYardStackForContainer(state, c, crane.x);
          waitingTractor.taskKind = 'IMPORT_HAUL';
          waitingTractor.carrying = c;
          waitingTractor.pendingPickupContainer = null;
          waitingTractor.targetStackId = destStack?.id;
          const dwell = waitingTractor.kind === 'AGV' ? 0.85 : 1.1;
          waitingTractor.dwellTimerSec = dwell;
          waitingTractor.dwellTotalSec = dwell;

          if (completedState === 'DUAL_CYCLING') {
            vessel.exportLoadedCount += 1;
            crane.movesCompleted += 1;
            state.grossMoves += 1;
            state.dualCyclesCompleted += 1;
          }

          emit(
            completedState === 'DUAL_CYCLING' ? 'DUAL_CYCLE' : 'CONTAINER_DISCHARGED',
            completedState === 'DUAL_CYCLING'
              ? `${crane.label} dual-cycled ${c.id} off & export onto ${vessel.name}`
              : `${crane.label} discharged ${c.id} (${c.size} ${c.cargoType}) onto ${waitingTractor.label}`,
            c.id
          );
        } else if (completedState === 'LOADING') {
          crane.activeContainer = null;
          crane.movesCompleted += 1;
          state.grossMoves += 1;
          state.teuHandled += c.teu;
          vessel.exportLoadedCount += 1;
          emit(
            'CONTAINER_LOADED',
            `${crane.label} loaded export ${c.id} onto ${vessel.name}`,
            c.id
          );
        }

        crane.state = 'IDLE';
        crane.cycleTotalSec = 0;

        // Subtle bay repositioning within this crane's own disjoint rail zone (every 2 moves)
        if (crane.movesCompleted > 0 && crane.movesCompleted % 2 === 0) {
          const span = Math.max(0, crane.maxX - crane.minX);
          const frac = 0.15 + ((crane.movesCompleted * 0.37) % 0.7);
          crane.targetX = Math.max(
            crane.minX,
            Math.min(crane.maxX, crane.minX + span * frac)
          );
        }

        // Immediately summon the next tractor for remaining imports or exports
        if (
          vessel.importManifest.length > 0 &&
          vessel.exportLoadedCount < vessel.exportTargetCount &&
          state.tos.craneDispatch === 'DUAL_CYCLING'
        ) {
          dispatchTractorForExport(state, crane);
        } else if (vessel.importManifest.length > 0) {
          dispatchTractorToCrane(state, crane);
        } else if (vessel.exportLoadedCount < vessel.exportTargetCount) {
          dispatchTractorForExport(state, crane);
        }
      }
      continue;
    }

    // Subtle smooth gantry repositioning only when no tractor is locked to current X
    // and physical rail-bumper separation (>= 2.0 cells) is strictly maintained.
    const STS_MIN_SEPARATION = 2.0;
    const craneHasTractor = state.tractors.some(
      (t) =>
        t.targetCraneId === crane.id &&
        (t.state === 'TO_QUAY' || t.state === 'WAITING_CRANE')
    );
    if (
      !craneHasTractor &&
      crane.targetX !== undefined &&
      Math.abs(crane.targetX - crane.x) > 0.05
    ) {
      const clampedTarget = Math.max(
        crane.minX,
        Math.min(crane.maxX, crane.targetX)
      );
      const step = 1.4 * dtSec;
      const dx = clampedTarget - crane.x;
      const candidateX =
        Math.abs(dx) <= step ? clampedTarget : crane.x + Math.sign(dx) * step;
      const blockedByNeighbor = state.stsCranes.some(
        (other) =>
          other.id !== crane.id &&
          Math.abs(other.x - candidateX) < STS_MIN_SEPARATION
      );
      if (!blockedByNeighbor) {
        crane.x = candidateX;
      }
    }

    const hasImport = vessel.importManifest.length > 0;
    const needsExport = vessel.exportLoadedCount < vessel.exportTargetCount;

    if (hasImport) {
      // True synchronized Dual-Cycling when an export-carrying tractor arrives under the crane!
      const exportTractorUnder = state.tractors.find(
        (t) =>
          t.targetCraneId === crane.id &&
          t.state === 'WAITING_CRANE' &&
          t.taskKind === 'EXPORT_HAUL' &&
          Boolean(t.carrying)
      );
      if (
        exportTractorUnder &&
        needsExport &&
        state.tos.craneDispatch === 'DUAL_CYCLING'
      ) {
        exportTractorUnder.carrying = null;
        const nextImp = vessel.importManifest.shift()!;
        crane.activeContainer = nextImp;
        crane.state = 'DUAL_CYCLING';
        const dur = getEffectiveStsCycleSec(state, crane) * 1.24;
        crane.cycleTimerSec = dur;
        crane.cycleTotalSec = dur;
        crane.targetVesselId = vessel.id;
        continue;
      }

      // Standard synchronized import discharge waits for an empty tractor physically underneath
      const emptyTractorUnder = state.tractors.find(
        (t) =>
          t.targetCraneId === crane.id &&
          t.state === 'WAITING_CRANE' &&
          !t.carrying
      );
      if (!emptyTractorUnder) {
        if (needsExport && state.tos.craneDispatch === 'DUAL_CYCLING') {
          dispatchTractorForExport(state, crane);
        } else {
          dispatchTractorToCrane(state, crane);
        }
        crane.state = 'IDLE';
        crane.trolleyY = Math.max(
          BERTH_POCKET_Y - 0.3,
          Math.min(QUAY_WALL_Y - 0.6, crane.trolleyY - dtSec * 1.1)
        );
        continue;
      }

      const nextImp = vessel.importManifest.shift()!;
      crane.activeContainer = nextImp;
      crane.state = 'DISCHARGING';
      const dur = getEffectiveStsCycleSec(state, crane);
      crane.cycleTimerSec = dur;
      crane.cycleTotalSec = dur;
      crane.targetVesselId = vessel.id;
    } else if (needsExport) {
      // Wait for an EXPORT_HAUL tractor to physically bring the export box from the yard!
      const exportTractorUnder = state.tractors.find(
        (t) =>
          t.targetCraneId === crane.id &&
          t.state === 'WAITING_CRANE' &&
          t.taskKind === 'EXPORT_HAUL' &&
          Boolean(t.carrying)
      );
      if (!exportTractorUnder) {
        dispatchTractorForExport(state, crane);
        crane.state = 'IDLE';
        crane.trolleyY = Math.max(
          BERTH_POCKET_Y - 0.3,
          Math.min(QUAY_WALL_Y - 0.6, crane.trolleyY - dtSec * 1.1)
        );
        continue;
      }

      const expBox = exportTractorUnder.carrying!;
      exportTractorUnder.carrying = null;
      const unlatch = exportTractorUnder.kind === 'AGV' ? 0.65 : 0.85;
      exportTractorUnder.dwellTimerSec = unlatch;
      exportTractorUnder.dwellTotalSec = unlatch;

      crane.activeContainer = expBox;
      crane.state = 'LOADING';
      const dur = getEffectiveStsCycleSec(state, crane);
      crane.cycleTimerSec = dur;
      crane.cycleTotalSec = dur;
      crane.targetVesselId = vessel.id;
    }
  }
}

function stepYardCranes(state: PortSimulationState, dtSec: number): void {
  for (const yc of state.yardCranes) {
    if (yc.timerSec > 0) {
      yc.timerSec = Math.max(0, yc.timerSec - dtSec);
      const total = Math.max(0.1, yc.totalTimerSec ?? 1.2);
      const p = Math.max(0, Math.min(1, 1 - yc.timerSec / total));
      const laneOff = (yc.transferLaneY ?? yc.y - 1.2) - yc.y;
      const stackOff = (yc.targetStackY ?? yc.y) - yc.y;
      if (yc.state === 'STACKING') {
        // Carry box smoothly from truck lane over yard rows to target stack
        yc.trolleyOffsetY = laneOff + (stackOff - laneOff) * p;
      } else if (yc.state === 'RETRIEVING') {
        // Lift box smoothly from target stack out to truck transfer lane
        yc.trolleyOffsetY = stackOff + (laneOff - stackOff) * p;
      } else {
        yc.trolleyOffsetY = Math.sin(p * Math.PI) * 0.65;
      }
      if (yc.timerSec === 0) {
        yc.state = 'IDLE';
        yc.activeContainer = null;
        yc.assignedTractorId = undefined;
        yc.totalTimerSec = 0;
        yc.movesCompleted += 1;
      }
      continue;
    }

    // Smoothly roll gantry along yard block rails toward targetX (no teleporting!)
    const speed = yc.gantrySpeed ?? (yc.kind === 'RMG' ? 3.4 : 2.2);
    if (yc.targetX !== undefined && Math.abs(yc.targetX - yc.x) > 0.01) {
      const dx = yc.targetX - yc.x;
      const maxStep = speed * dtSec;
      yc.x = Math.abs(dx) <= maxStep ? yc.targetX : yc.x + Math.sign(dx) * maxStep;
    }

    // Gently re-center trolley when idle
    if (Math.abs(yc.trolleyOffsetY) > 0.01) {
      const recenter = 2.0 * dtSec;
      yc.trolleyOffsetY =
        Math.abs(yc.trolleyOffsetY) <= recenter
          ? 0
          : yc.trolleyOffsetY - Math.sign(yc.trolleyOffsetY) * recenter;
    }
  }
}

function requestRailRmg(
  state: PortSimulationState,
  tractorId: string,
  targetX: number
): void {
  const rmg = state.landsideCranes.find((c) => c.kind === 'RAIL_RMG');
  if (!rmg || rmg.timerSec > 0) return;
  const clampedX = Math.max(rmg.minX, Math.min(rmg.maxX, targetX));
  if (!rmg.assignedEntityId || rmg.assignedEntityId === tractorId) {
    rmg.assignedEntityId = tractorId;
    rmg.targetX = clampedX;
  } else {
    const owner = state.tractors.find((t) => t.id === rmg.assignedEntityId);
    const requester = state.tractors.find((t) => t.id === tractorId);
    if (
      requester?.state === 'WAITING_RAIL_CRANE' &&
      (!owner || owner.state !== 'WAITING_RAIL_CRANE')
    ) {
      rmg.assignedEntityId = tractorId;
      rmg.targetX = clampedX;
    }
  }
}

function findReachStackerForX(
  state: PortSimulationState,
  x: number
) {
  const stackers = state.landsideCranes.filter((c) => c.kind === 'REACH_STACKER');
  if (stackers.length === 0) return null;
  const inZone = stackers.find((c) => x >= c.minX && x <= c.maxX);
  if (inZone) return inZone;
  return stackers.reduce((best, c) =>
    Math.abs(c.x - x) < Math.abs(best.x - x) ? c : best
  );
}

function stepLandsideCranes(state: PortSimulationState, dtSec: number): void {
  for (const lc of state.landsideCranes) {
    if (lc.timerSec > 0) {
      lc.timerSec = Math.max(0, lc.timerSec - dtSec);
      const total = Math.max(0.1, lc.totalTimerSec || 1.2);
      const p = Math.max(0, Math.min(1, 1 - lc.timerSec / total));
      lc.trolleyY = lc.fromY + (lc.toY - lc.fromY) * p;
      if (lc.timerSec === 0) {
        lc.state = 'IDLE';
        lc.activeContainer = null;
        lc.assignedEntityId = undefined;
        lc.totalTimerSec = 0;
        lc.movesCompleted += 1;
      }
      continue;
    }

    // Smoothly travel along rail spur or landside transfer apron (zero teleporting!)
    if (Math.abs(lc.targetX - lc.x) > 0.01) {
      const dx = lc.targetX - lc.x;
      const maxStep = lc.speed * dtSec;
      lc.x = Math.abs(dx) <= maxStep ? lc.targetX : lc.x + Math.sign(dx) * maxStep;
      lc.state = 'MOVING';
    } else if (lc.state === 'MOVING') {
      lc.state = 'IDLE';
    }

    // Gently retract trolley/boom toward home position when idle
    if (Math.abs(lc.trolleyY - lc.y) > 0.01) {
      const recenter = 2.4 * dtSec;
      lc.trolleyY =
        Math.abs(lc.trolleyY - lc.y) <= recenter
          ? lc.y
          : lc.trolleyY - Math.sign(lc.trolleyY - lc.y) * recenter;
    }
  }
}

function lerpAngle(curr: number, target: number, alpha: number): number {
  let diff = target - curr;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return curr + diff * alpha;
}

function updateSmoothHeading(
  entity: { headingRad: number; renderHeadingRad?: number },
  dtSec: number
): void {
  const alpha = Math.min(1, 1 - Math.exp(-8 * dtSec));
  entity.renderHeadingRad = lerpAngle(
    entity.renderHeadingRad ?? entity.headingRad,
    entity.headingRad,
    alpha
  );
}

function moveAlongWaypoints(
  entity: {
    x: number;
    y: number;
    headingRad: number;
    renderHeadingRad?: number;
    waypoints: Array<{ x: number; y: number }>;
  },
  speed: number,
  dtSec: number
): boolean {
  let effectiveSpeed = speed;
  if (entity.waypoints.length >= 2) {
    const wp0 = entity.waypoints[0];
    const wp1 = entity.waypoints[1];
    const distToCorner = Math.hypot(wp0.x - entity.x, wp0.y - entity.y);
    if (distToCorner < 0.9) {
      const seg1Heading = Math.atan2(wp0.y - entity.y, wp0.x - entity.x);
      const seg2Heading = Math.atan2(wp1.y - wp0.y, wp1.x - wp0.x);
      if (Math.abs(Math.sin(seg2Heading - seg1Heading)) > 0.35) {
        effectiveSpeed *= 0.62;
      }
    }
  }

  let remaining = effectiveSpeed * dtSec;
  while (entity.waypoints.length > 0 && remaining > 0) {
    const wp = entity.waypoints[0];
    const dx = wp.x - entity.x;
    const dy = wp.y - entity.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.01) {
      entity.x = wp.x;
      entity.y = wp.y;
      entity.waypoints.shift();
      continue;
    }
    entity.headingRad = Math.atan2(dy, dx);
    if (dist <= remaining) {
      entity.x = wp.x;
      entity.y = wp.y;
      remaining -= dist;
      entity.waypoints.shift();
    } else {
      entity.x += (dx / dist) * remaining;
      entity.y += (dy / dist) * remaining;
      remaining = 0;
    }
  }
  updateSmoothHeading(entity, dtSec);
  return entity.waypoints.length === 0;
}

function tractorPriorityBeats(
  a: { carrying?: Container | null; headingRad: number; id: string },
  b: { carrying?: Container | null; headingRad: number; id: string }
): boolean {
  const aLoaded = Boolean(a.carrying);
  const bLoaded = Boolean(b.carrying);
  if (aLoaded !== bLoaded) return aLoaded;

  const aHoriz = Math.abs(Math.cos(a.headingRad)) > Math.abs(Math.sin(a.headingRad));
  const bHoriz = Math.abs(Math.cos(b.headingRad)) > Math.abs(Math.sin(b.headingRad));
  if (aHoriz !== bHoriz) return aHoriz;

  return a.id < b.id;
}

function routeHomeToStandby(
  state: PortSimulationState,
  t: { x: number; y: number; homeX: number }
): Array<{ x: number; y: number }> {
  return buildOrthogonalRoadPath(
    t.x,
    t.y,
    t.homeX,
    TRACTOR_STANDBY_Y,
    state.verticalAvenues,
    true
  );
}

function stepTractors(state: PortSimulationState, dtSec: number): void {
  const n = state.tractors.length;
  const speedMult: number[] = new Array(n).fill(1.0);
  const blockedBy: number[] = new Array(n).fill(-1);

  for (let i = 0; i < n; i++) {
    state.tractors[i].laneOffsetX = 0;
    state.tractors[i].laneOffsetY = 0;
  }

  // Rule 1: Simple same-lane following & polite 90-degree intersection yield
  for (let i = 0; i < n; i++) {
    const t = state.tractors[i];
    if (t.waypoints.length === 0 || (t.dwellTimerSec ?? 0) > 0) continue;

    const h = t.headingRad;
    const fx = Math.cos(h);
    const fy = Math.sin(h);
    const rx = -fy;
    const ry = fx;

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const other = state.tractors[j];
      if (other.waypoints.length === 0 || (other.dwellTimerSec ?? 0) > 0) continue;

      const odx = other.x - t.x;
      const ody = other.y - t.y;
      const fwd = odx * fx + ody * fy;
      const lat = odx * rx + ody * ry;
      const cosA = Math.cos(other.headingRad - h);

      // Same-lane following (polite physical headway)
      if (cosA > 0.7 && Math.abs(lat) < 0.65) {
        if (fwd > 0 || (Math.abs(fwd) < 0.05 && other.id > t.id)) {
          if (fwd <= 1.95) {
            speedMult[i] = 0;
            blockedBy[i] = j;
            break;
          } else if (fwd < 2.8) {
            speedMult[i] = Math.min(speedMult[i], (fwd - 1.95) / 0.85);
          }
        }
      } else if (
        // Polite 90-degree intersection yield (lower priority pauses outside intersection)
        Math.abs(cosA) < 0.5 &&
        fwd > 0.05 &&
        fwd < 2.25 &&
        Math.abs(lat) < 1.35 &&
        tractorPriorityBeats(other, t)
      ) {
        speedMult[i] = 0;
        blockedBy[i] = j;
        break;
      }
    }
  }

  // Rule 2: Exact wait-graph cycle breaker (eliminates 2/3/4-way pinwheels instantly)
  for (let i = 0; i < n; i++) {
    if (blockedBy[i] === -1) continue;
    const visited = new Map<number, number>();
    const chain: number[] = [];
    let cur = i;
    while (cur !== -1 && !visited.has(cur) && chain.length <= n) {
      visited.set(cur, chain.length);
      chain.push(cur);
      cur = blockedBy[cur];
    }
    if (cur !== -1 && visited.has(cur)) {
      const cycleStart = visited.get(cur)!;
      const cycle = chain.slice(cycleStart);
      let winner = cycle[0];
      for (let k = 1; k < cycle.length; k++) {
        if (tractorPriorityBeats(state.tractors[cycle[k]], state.tractors[winner])) {
          winner = cycle[k];
        }
      }
      blockedBy[winner] = -1;
      speedMult[winner] = 1.0;
    }
  }

  // Rule 3: 2.4s polite deadlock watchdog so trucks yield genuinely before crawling free
  for (let i = 0; i < n; i++) {
    const t = state.tractors[i];
    if (t.waypoints.length === 0) {
      t.waitSec = 0;
      continue;
    }
    if (speedMult[i] === 0) {
      t.waitSec = (t.waitSec ?? 0) + dtSec;
      if (t.waitSec > 2.4) {
        speedMult[i] = 0.55;
        t.waitSec = 0;
      }
    } else {
      t.waitSec = 0;
    }
  }

  const activeRailHauls = state.tractors.filter(
    (tr) => tr.taskKind === 'RAIL_HAUL' && tr.state !== 'IDLE'
  ).length;
  let spawnedRailThisTick = 0;

  for (let i = 0; i < n; i++) {
    const t = state.tractors[i];
    const mult = speedMult[i];

    if (t.state === 'IDLE') {
      // Cap concurrent rail-haul tractors to match remaining capacity & prevent avenue jams
      if (
        state.hasRail &&
        state.railTrain &&
        state.railTrain.phase === 'LOADING' &&
        state.railTrain.loadedTeu < state.railTrain.capacityTeu &&
        activeRailHauls + spawnedRailThisTick <
          Math.min(2, Math.ceil((state.railTrain.capacityTeu - state.railTrain.loadedTeu) / 2))
      ) {
        const ready = findReadyContainerForFlow(state, 'EXPORT', false);
        if (ready && nextSeededRandom(state) < 0.08) {
          const { container } = extractContainerFromStack(
            state,
            ready.stack.id,
            ready.container.id,
            (et, m, eid) => appendPortEvent(state, et, m, eid)
          );
          if (container) {
            spawnedRailThisTick += 1;
            t.state = 'TO_YARD_PICKUP';
            t.carrying = null;
            t.pendingPickupContainer = container;
            t.taskKind = 'RAIL_HAUL';
            t.targetStackId = ready.stack.id;
            t.targetX = ready.stack.x;
            t.targetY = ready.stack.accessY;
            t.waypoints = buildOrthogonalRoadPath(
              t.x,
              t.y,
              ready.stack.x,
              ready.stack.accessY,
              state.verticalAvenues,
              true
            );
            requestYardCraneForTractor(state, t.id, ready.stack);
            continue;
          }
        }
      }

      // Return smoothly via orthogonal road corridors to quay standby shoulder
      if (
        t.waypoints.length === 0 &&
        Math.hypot(t.homeX - t.x, TRACTOR_STANDBY_Y - t.y) > 0.35
      ) {
        t.waypoints = routeHomeToStandby(state, t);
      }
      if (t.waypoints.length > 0 && mult > 0) {
        const parked = moveAlongWaypoints(t, t.speedCellsPerSec * 0.75 * mult, dtSec);
        if (parked && Math.abs(t.y - TRACTOR_STANDBY_Y) < 0.25) {
          t.headingRad = 0;
        }
      } else {
        updateSmoothHeading(t, dtSec);
      }
      continue;
    }

    t.busySec += dtSec;

    // Waiting underneath STS crane until crane finishes lowering container / hoisting export
    if (t.state === 'WAITING_CRANE') {
      t.headingRad = 0;
      updateSmoothHeading(t, dtSec);
      if ((t.dwellTimerSec ?? 0) > 0) {
        t.dwellTimerSec = Math.max(0, (t.dwellTimerSec ?? 0) - dtSec);
        if (t.dwellTimerSec > 0) continue;
        // Latch/unlatch dwell finished — depart for destination yard stack or Staging Bay!
        t.dwellTotalSec = undefined;
        t.dwellTimerSec = 0;
        if (t.carrying && t.targetStackId) {
          const destStack = state.yardStacks[t.targetStackId];
          t.targetCraneId = undefined;
          if (destStack) {
            t.state = 'TO_YARD';
            t.targetX = destStack.x;
            t.targetY = destStack.accessY;
            t.waypoints = buildOrthogonalRoadPath(
              t.x,
              t.y,
              destStack.x,
              destStack.accessY,
              state.verticalAvenues
            );
            requestYardCraneForTractor(state, t.id, destStack);
          } else {
            const alt = selectYardStackForContainer(state, t.carrying, t.x);
            if (alt) {
              t.state = 'TO_YARD';
              t.targetStackId = alt.id;
              t.targetX = alt.x;
              t.targetY = alt.accessY;
              t.waypoints = buildOrthogonalRoadPath(
                t.x,
                t.y,
                alt.x,
                alt.accessY,
                state.verticalAvenues
              );
              requestYardCraneForTractor(state, t.id, alt);
            } else {
              t.carrying = null;
              t.state = 'IDLE';
              t.waypoints = routeHomeToStandby(state, t);
            }
          }
        } else if (!t.carrying && t.taskKind === 'EXPORT_HAUL') {
          // Export box was hoisted onto ship — tractor returns empty to Staging Bay
          t.tripsCompleted += 1;
          t.targetCraneId = undefined;
          t.targetStackId = undefined;
          t.state = 'IDLE';
          t.waypoints = routeHomeToStandby(state, t);
        }
      } else {
        // Safety release if crane went idle/faulted or vessel departed
        const crane = state.stsCranes.find((c) => c.id === t.targetCraneId);
        const berth = crane
          ? state.berths.find((b) => b.id === crane.berthId)
          : undefined;
        const activeVessel = berth?.vesselId
          ? state.vessels.find(
              (v) => v.id === berth.vesselId && v.phase === 'BERTHED'
            )
          : undefined;
        const craneHasWork =
          activeVessel &&
          (t.taskKind === 'EXPORT_HAUL'
            ? activeVessel.exportLoadedCount < activeVessel.exportTargetCount
            : activeVessel.importManifest.length > 0 || Boolean(crane?.activeContainer));
        if (
          !crane ||
          crane.state === 'FAULTED' ||
          crane.state === 'REPAIRING' ||
          !craneHasWork
        ) {
          if (t.carrying) {
            const alt = selectYardStackForContainer(state, t.carrying, t.x);
            if (alt) {
              t.state = 'TO_YARD';
              t.taskKind = 'IMPORT_HAUL';
              t.targetCraneId = undefined;
              t.targetStackId = alt.id;
              t.targetX = alt.x;
              t.targetY = alt.accessY;
              t.waypoints = buildOrthogonalRoadPath(
                t.x,
                t.y,
                alt.x,
                alt.accessY,
                state.verticalAvenues
              );
              requestYardCraneForTractor(state, t.id, alt);
              continue;
            }
            t.carrying = null;
          }
          t.state = 'IDLE';
          t.targetCraneId = undefined;
          t.waypoints = routeHomeToStandby(state, t);
        }
      }
      continue;
    }

    // Waiting beside yard block until the RTG/RMG gantry physically rolls into alignment
    if (t.state === 'WAITING_YARD_CRANE') {
      t.headingRad = 0;
      updateSmoothHeading(t, dtSec);
      const isAgv = t.kind === 'AGV';
      const stackRef = t.targetStackId ? state.yardStacks[t.targetStackId] : undefined;
      const yc = state.yardCranes.find((c) => c.blockId === stackRef?.blockId);

      if ((t.dwellTimerSec ?? 0) > 0) {
        t.dwellTimerSec = Math.max(0, (t.dwellTimerSec ?? 0) - dtSec);
        if (t.dwellTimerSec > 0) continue;

        // Synchronized RTG/RMG transfer complete!
        t.dwellTotalSec = undefined;
        t.dwellTimerSec = 0;

        if (t.pendingPickupContainer) {
          const picked = t.pendingPickupContainer;
          t.pendingPickupContainer = null;
          if (t.taskKind === 'EXPORT_HAUL') {
            const crane = state.stsCranes.find((c) => c.id === t.targetCraneId);
            const berth = crane
              ? state.berths.find((b) => b.id === crane.berthId)
              : undefined;
            const activeVessel = berth?.vesselId
              ? state.vessels.find(
                  (v) => v.id === berth.vesselId && v.phase === 'BERTHED'
                )
              : undefined;
            if (
              crane &&
              crane.state !== 'FAULTED' &&
              crane.state !== 'REPAIRING' &&
              activeVessel &&
              activeVessel.exportLoadedCount < activeVessel.exportTargetCount
            ) {
              t.carrying = picked;
              t.state = 'TO_QUAY';
              t.targetX = crane.x;
              t.targetY = CRANE_LOAD_Y;
              t.waypoints = buildOrthogonalRoadPath(
                t.x,
                t.y,
                crane.x,
                CRANE_LOAD_Y,
                state.verticalAvenues
              );
            } else {
              // Vessel departed or crane faulted before export pickup finished — return box to yard stack
              const placed =
                t.targetStackId &&
                placeContainerInStack(state, t.targetStackId, picked);
              if (!placed) {
                const alt = selectYardStackForContainer(state, picked, t.x);
                if (alt) placeContainerInStack(state, alt.id, picked);
              }
              t.carrying = null;
              t.targetCraneId = undefined;
              t.targetStackId = undefined;
              t.state = 'IDLE';
              t.waypoints = routeHomeToStandby(state, t);
            }
          } else if (state.railTrain && state.railTrain.phase === 'LOADING') {
            t.carrying = picked;
            t.state = 'TO_RAIL';
            t.targetX = state.railTrain.x;
            t.targetY = RAIL_TRACK_Y - 1.15;
            t.waypoints = buildOrthogonalRoadPath(
              t.x,
              t.y,
              state.railTrain.x,
              RAIL_TRACK_Y - 1.15,
              state.verticalAvenues
            );
            requestRailRmg(state, t.id, state.railTrain.x);
          } else {
            // Train departed before pickup — safely return container to yard stack
            const placed =
              t.targetStackId &&
              placeContainerInStack(state, t.targetStackId, picked);
            if (!placed) {
              const alt = selectYardStackForContainer(state, picked, t.x);
              if (alt) placeContainerInStack(state, alt.id, picked);
            }
            t.carrying = null;
            t.targetStackId = undefined;
            t.state = 'IDLE';
            t.waypoints = routeHomeToStandby(state, t);
          }
        } else if (t.carrying && t.targetStackId) {
          const placed = placeContainerInStack(state, t.targetStackId, t.carrying);
          if (!placed) {
            const alt = selectYardStackForContainer(state, t.carrying, t.x);
            if (alt) placeContainerInStack(state, alt.id, t.carrying);
          }
          t.carrying = null;
          t.targetStackId = undefined;
          t.tripsCompleted += 1;
          t.state = 'IDLE';
          t.waypoints = routeHomeToStandby(state, t);
        } else {
          t.state = 'IDLE';
          t.waypoints = routeHomeToStandby(state, t);
        }
        continue;
      }

      // Request / wait for block RTG/RMG gantry to arrive smoothly above stack.x
      if (yc && stackRef) {
        if (yc.timerSec > 0) continue;
        if (!yc.assignedTractorId || yc.assignedTractorId !== t.id) {
          requestYardCraneForTractor(state, t.id, stackRef);
        }
        if (yc.assignedTractorId === t.id && Math.abs(yc.x - stackRef.x) < 0.16) {
          const dwell = isAgv ? 1.15 : 1.45;
          yc.targetX = stackRef.x;
          yc.timerSec = dwell;
          yc.totalTimerSec = dwell;
          yc.transferLaneY = stackRef.accessY;
          yc.targetStackY = stackRef.y;
          if (t.carrying) {
            yc.state = 'STACKING';
            yc.activeContainer = t.carrying;
          } else if (t.pendingPickupContainer) {
            yc.state = 'RETRIEVING';
            yc.activeContainer = t.pendingPickupContainer;
          }
          t.dwellTimerSec = dwell;
          t.dwellTotalSec = dwell;
        }
      } else {
        // Defensive fallback if no yard crane covers this block
        const dwell = isAgv ? 0.9 : 1.2;
        t.dwellTimerSec = dwell;
        t.dwellTotalSec = dwell;
      }
      continue;
    }

    // Waiting beside intermodal rail spur until RAIL-RMG rolls into alignment and hoists box onto railcar
    if (t.state === 'WAITING_RAIL_CRANE') {
      t.headingRad = 0;
      updateSmoothHeading(t, dtSec);

      if ((t.dwellTimerSec ?? 0) > 0) {
        t.dwellTimerSec = Math.max(0, (t.dwellTimerSec ?? 0) - dtSec);
        if (t.dwellTimerSec > 0) continue;

        t.dwellTotalSec = undefined;
        t.dwellTimerSec = 0;
        if (t.carrying && state.railTrain && state.railTrain.phase === 'LOADING') {
          state.railTrain.loadedTeu = Math.min(
            state.railTrain.capacityTeu,
            state.railTrain.loadedTeu + t.carrying.teu
          );
          state.railTeuLoaded += t.carrying.teu;
          state.grossMoves += 1;
          state.teuHandled += t.carrying.teu;
          appendPortEvent(
            state,
            'RAIL_LOADED',
            `${t.label} loaded ${t.carrying.id} (${t.carrying.teu} TEU) onto ${state.railTrain.label} via RAIL-RMG`,
            t.carrying.id
          );
          t.carrying = null;
          t.targetStackId = undefined;
          t.tripsCompleted += 1;
          t.state = 'IDLE';
          t.waypoints = routeHomeToStandby(state, t);
        } else if (t.carrying) {
          const alt = selectYardStackForContainer(state, t.carrying, t.x);
          if (alt) {
            t.state = 'TO_YARD';
            t.targetStackId = alt.id;
            t.targetX = alt.x;
            t.targetY = alt.accessY;
            t.waypoints = buildOrthogonalRoadPath(
              t.x,
              t.y,
              alt.x,
              alt.accessY,
              state.verticalAvenues
            );
            requestYardCraneForTractor(state, t.id, alt);
          } else {
            t.carrying = null;
            t.targetStackId = undefined;
            t.state = 'IDLE';
            t.waypoints = routeHomeToStandby(state, t);
          }
        } else {
          t.state = 'IDLE';
          t.waypoints = routeHomeToStandby(state, t);
        }
        continue;
      }

      if (!t.carrying || !state.railTrain || state.railTrain.phase !== 'LOADING') {
        if (t.carrying) {
          const alt = selectYardStackForContainer(state, t.carrying, t.x);
          if (alt) {
            t.state = 'TO_YARD';
            t.targetStackId = alt.id;
            t.targetX = alt.x;
            t.targetY = alt.accessY;
            t.waypoints = buildOrthogonalRoadPath(
              t.x,
              t.y,
              alt.x,
              alt.accessY,
              state.verticalAvenues
            );
            requestYardCraneForTractor(state, t.id, alt);
            continue;
          }
          t.carrying = null;
        }
        t.targetStackId = undefined;
        t.state = 'IDLE';
        t.waypoints = routeHomeToStandby(state, t);
        continue;
      }

      const rmg = state.landsideCranes.find((c) => c.kind === 'RAIL_RMG');
      if (rmg) {
        if (rmg.timerSec > 0) continue;
        if (rmg.assignedEntityId !== t.id) {
          requestRailRmg(state, t.id, t.x);
        }
        if (rmg.assignedEntityId === t.id && Math.abs(rmg.x - t.x) < 0.22) {
          const dwell = 1.25;
          rmg.targetX = t.x;
          rmg.state = 'LOADING';
          rmg.activeContainer = t.carrying;
          rmg.fromY = t.y;
          rmg.toY = RAIL_TRACK_Y;
          rmg.timerSec = dwell;
          rmg.totalTimerSec = dwell;
          t.dwellTimerSec = dwell;
          t.dwellTotalSec = dwell;
        }
      } else {
        const dwell = 1.25;
        t.dwellTimerSec = dwell;
        t.dwellTotalSec = dwell;
      }
      continue;
    }

    // Realistic stationary loading / unloading dwell at railcar
    if ((t.dwellTimerSec ?? 0) > 0) {
      t.dwellTimerSec = Math.max(0, (t.dwellTimerSec ?? 0) - dtSec);
      if (t.dwellTimerSec > 0) {
        updateSmoothHeading(t, dtSec);
        continue;
      }
    }

    const arrived =
      t.dwellTotalSec !== undefined
        ? true
        : mult > 0
          ? moveAlongWaypoints(t, t.speedCellsPerSec * mult, dtSec)
          : false;
    if (mult === 0 && t.dwellTotalSec === undefined) {
      updateSmoothHeading(t, dtSec);
    }

    if (arrived) {
      if (t.dwellTotalSec === undefined) {
        // Arrived underneath STS crane loading bay — park and wait for crane handoff
        if (t.state === 'TO_QUAY') {
          t.headingRad = 0;
          const crane = state.stsCranes.find((c) => c.id === t.targetCraneId);
          const berth = crane
            ? state.berths.find((b) => b.id === crane.berthId)
            : undefined;
          const activeVessel = berth?.vesselId
            ? state.vessels.find(
                (v) => v.id === berth.vesselId && v.phase === 'BERTHED'
              )
            : undefined;
          const craneHasWork =
            activeVessel &&
            (t.taskKind === 'EXPORT_HAUL'
              ? activeVessel.exportLoadedCount < activeVessel.exportTargetCount
              : activeVessel.importManifest.length > 0 || Boolean(crane?.activeContainer));
          if (
            crane &&
            crane.state !== 'FAULTED' &&
            crane.state !== 'REPAIRING' &&
            craneHasWork
          ) {
            t.state = 'WAITING_CRANE';
            continue;
          }
          // Vessel finished/left while en route — conserve export box if carrying one!
          if (t.carrying) {
            const alt = selectYardStackForContainer(state, t.carrying, t.x);
            if (alt) {
              t.state = 'TO_YARD';
              t.taskKind = 'IMPORT_HAUL';
              t.targetCraneId = undefined;
              t.targetStackId = alt.id;
              t.targetX = alt.x;
              t.targetY = alt.accessY;
              t.waypoints = buildOrthogonalRoadPath(
                t.x,
                t.y,
                alt.x,
                alt.accessY,
                state.verticalAvenues
              );
              requestYardCraneForTractor(state, t.id, alt);
              continue;
            }
            t.carrying = null;
          }
          t.state = 'IDLE';
          t.targetCraneId = undefined;
          t.waypoints = routeHomeToStandby(state, t);
          continue;
        }
        // Arrived at yard block stack — transition cleanly to WAITING_YARD_CRANE (no instant RTG teleport!)
        if (
          (t.state === 'TO_YARD_PICKUP' && t.pendingPickupContainer) ||
          (t.state === 'TO_YARD' && t.carrying && t.targetStackId)
        ) {
          t.headingRad = 0;
          t.state = 'WAITING_YARD_CRANE';
          const stackRef = t.targetStackId ? state.yardStacks[t.targetStackId] : undefined;
          if (stackRef) {
            requestYardCraneForTractor(state, t.id, stackRef);
          }
          continue;
        }
        if (t.state === 'TO_RAIL' && t.carrying) {
          t.headingRad = 0;
          t.state = 'WAITING_RAIL_CRANE';
          requestRailRmg(state, t.id, t.x);
          continue;
        }
      }

      // Dwell complete — clear timer
      t.dwellTotalSec = undefined;
      t.dwellTimerSec = 0;
      t.state = 'IDLE';
    }

    const last = t.trail[t.trail.length - 1];
    if (!last || Math.hypot(last.x - t.x, last.y - t.y) > 0.65) {
      t.trail.push({ x: t.x, y: t.y });
      if (t.trail.length > 16) t.trail.shift();
    }
  }
}

function stepDrayageTrucks(state: PortSimulationState, dtSec: number): void {
  const ratePerMin =
    state.truckArrivalRatePerMin * (state.chaos.drayageSurgeActive ? 3 : 1);
  if (!state.manualOperations || state.simSeconds > 2) {
    state.truckSpawnAccumulator += (ratePerMin / 60) * dtSec;
    while (state.truckSpawnAccumulator >= 1) {
      const spawned = spawnDrayageTruck(state);
      if (!spawned) {
        state.truckSpawnAccumulator = Math.min(state.truckSpawnAccumulator, 2);
        break;
      }
      state.truckSpawnAccumulator -= 1;
    }
  }

  const emit = (t: PortEventType, m: string, e?: string) =>
    appendPortEvent(state, t, m, e);

  for (let i = state.trucks.length - 1; i >= 0; i--) {
    const tr = state.trucks[i];
    const lane = state.gateLanes.find((l) => l.id === tr.laneId);

    // Compute exact clamped eastbound speed when moving on HIGHWAY_Y
    const onHighwayEast =
      Math.abs(tr.y - HIGHWAY_Y) < 0.4 &&
      tr.waypoints.length > 0 &&
      Math.abs(tr.waypoints[0].y - HIGHWAY_Y) < 0.4;
    let highwayMaxStep = Infinity;
    if (onHighwayEast) {
      let nearestLeaderX = Infinity;
      for (const other of state.trucks) {
        if (other.id === tr.id || other.y <= DRAY_MERGE_COMMIT_Y) continue;
        const isAhead =
          other.x > tr.x || (other.x === tr.x && other.id > tr.id);
        if (isAhead && other.x < nearestLeaderX) {
          nearestLeaderX = other.x;
        }
      }
      if (nearestLeaderX < Infinity) {
        const maxAllowedX = nearestLeaderX - DRAY_HIGHWAY_MIN_GAP;
        if (tr.x >= maxAllowedX) {
          updateSmoothHeading(tr, dtSec);
          continue;
        }
        highwayMaxStep = Math.max(0, maxAllowedX - tr.x);
      }
    }

    // Acyclic GATE_OUT merge hold line: yield strictly north of DRAY_MERGE_COMMIT_Y
    if (tr.phase === 'GATE_OUT' && tr.y <= DRAY_MERGE_COMMIT_Y) {
      const nextY = tr.y + DRAY_GATE_OUT_SPEED * dtSec;
      const enteringMerge =
        tr.y >= DRAY_MERGE_HOLD_MIN_Y || nextY > DRAY_MERGE_COMMIT_Y;
      if (enteringMerge) {
        const mergeBlocked = state.trucks.some(
          (other) =>
            other.id !== tr.id &&
            other.y > DRAY_MERGE_COMMIT_Y &&
            other.x >= tr.x - 4.4 &&
            other.x <= tr.x + 3.0
        );
        if (mergeBlocked) {
          tr.y = Math.min(tr.y, DRAY_MERGE_COMMIT_Y);
          updateSmoothHeading(tr, dtSec);
          continue;
        }
      }
    }

    if (tr.phase === 'GATE_IN') {
      if (tr.waypoints.length > 0) {
        const dist = onHighwayEast
          ? Math.min(DRAY_GATE_IN_SPEED * dtSec, highwayMaxStep)
          : DRAY_GATE_IN_SPEED * dtSec;
        if (dist > 0) {
          moveAlongWaypoints(tr, dist / Math.max(1e-6, dtSec), dtSec);
        }
        continue;
      }
      tr.phase = 'YARD_TRANSFER';
      tr.dwellTimerSec = 0;
      const rsPre = findReachStackerForX(state, tr.x);
      if (rsPre && rsPre.timerSec <= 0 && !rsPre.assignedEntityId) {
        rsPre.assignedEntityId = tr.id;
        rsPre.targetX = Math.max(rsPre.minX, Math.min(rsPre.maxX, tr.x));
      }
      continue;
    }

    if (tr.phase === 'YARD_TRANSFER') {
      updateSmoothHeading(tr, dtSec);
      if (tr.dwellTimerSec > 0) {
        tr.dwellTimerSec = Math.max(0, tr.dwellTimerSec - dtSec);
        if (tr.dwellTimerSec > 0) continue;
      }

      // Complete synchronized Reach Stacker transfer once boom finishes
      if (tr.transferStarted) {
        tr.transferStarted = false;
        if (tr.flow === 'DROP_EXPORT' && tr.container) {
          const stack = selectYardStackForContainer(state, tr.container, tr.x);
          if (stack) {
            placeContainerInStack(state, stack.id, tr.container);
            state.grossMoves += 1;
            state.teuHandled += tr.container.teu;
            tr.container = null;
          }
        } else if (tr.flow === 'PICKUP_IMPORT' && tr.pendingImportContainer) {
          tr.container = tr.pendingImportContainer;
          tr.pendingImportContainer = null;
          state.grossMoves += 1;
          state.teuHandled += tr.container.teu;
        }
        tr.phase = 'GATE_OUT';
        tr.waypoints = [
          { x: tr.x, y: HIGHWAY_Y },
          { x: state.width + 4, y: HIGHWAY_Y },
        ];
        continue;
      }

      if (tr.flow === 'DROP_EXPORT' && tr.container) {
        if (state.chaos.customsEdiOutage && !tr.customsBlocked) {
          tr.customsBlocked = true;
          tr.blockedContainerId = tr.container.id;
          enqueuePortDlq(state, tr.container.id, 'CUSTOMS_EDI_TIMEOUT', emit);
          tr.dwellTimerSec = 2.0;
          continue;
        }
        if (tr.customsBlocked && state.chaos.customsEdiOutage) {
          tr.dwellTimerSec = 1.5;
          continue;
        }
        tr.customsBlocked = false;
        tr.blockedContainerId = undefined;

        const rs = findReachStackerForX(state, tr.x);
        if (rs) {
          if (rs.timerSec > 0) continue;
          if (!rs.assignedEntityId || rs.assignedEntityId === tr.id) {
            rs.assignedEntityId = tr.id;
            rs.targetX = Math.max(rs.minX, Math.min(rs.maxX, tr.x));
          } else {
            const owner = state.trucks.find((o) => o.id === rs.assignedEntityId);
            if (!owner || owner.phase !== 'YARD_TRANSFER' || owner.customsBlocked) {
              rs.assignedEntityId = tr.id;
              rs.targetX = Math.max(rs.minX, Math.min(rs.maxX, tr.x));
            }
          }
          if (rs.assignedEntityId !== tr.id || Math.abs(rs.x - tr.x) >= 0.25) {
            continue;
          }
          const dwell = 1.15;
          rs.state = 'UNLOADING';
          rs.activeContainer = tr.container;
          rs.fromY = TRUCK_TRANSFER_Y;
          rs.toY = TRUCK_TRANSFER_Y - 1.15;
          rs.timerSec = dwell;
          rs.totalTimerSec = dwell;
          tr.dwellTimerSec = dwell;
          tr.transferStarted = true;
          continue;
        }
        tr.dwellTimerSec = 1.15;
        tr.transferStarted = true;
      } else {
        const ready = findReadyContainerForFlow(state, 'IMPORT', true);
        if (!ready) {
          tr.dwellTimerSec = 1.2;
          if (state.simSeconds - tr.arrivedAtSec > 20) {
            tr.phase = 'GATE_OUT';
            tr.waypoints = [
              { x: tr.x, y: HIGHWAY_Y },
              { x: state.width + 4, y: HIGHWAY_Y },
            ];
          }
          continue;
        }
        if (state.chaos.customsEdiOutage && !tr.customsBlocked) {
          tr.customsBlocked = true;
          tr.blockedContainerId = ready.container.id;
          enqueuePortDlq(
            state,
            ready.container.id,
            'CUSTOMS_EDI_TIMEOUT',
            emit
          );
          tr.dwellTimerSec = 2.0;
          continue;
        }
        if (tr.customsBlocked && state.chaos.customsEdiOutage) {
          tr.dwellTimerSec = 1.5;
          continue;
        }
        tr.customsBlocked = false;
        tr.blockedContainerId = undefined;

        const rs = findReachStackerForX(state, tr.x);
        if (rs) {
          if (rs.timerSec > 0) continue;
          if (!rs.assignedEntityId || rs.assignedEntityId === tr.id) {
            rs.assignedEntityId = tr.id;
            rs.targetX = Math.max(rs.minX, Math.min(rs.maxX, tr.x));
          } else {
            const owner = state.trucks.find((o) => o.id === rs.assignedEntityId);
            if (!owner || owner.phase !== 'YARD_TRANSFER' || owner.customsBlocked) {
              rs.assignedEntityId = tr.id;
              rs.targetX = Math.max(rs.minX, Math.min(rs.maxX, tr.x));
            }
          }
          if (rs.assignedEntityId !== tr.id || Math.abs(rs.x - tr.x) >= 0.25) {
            continue;
          }
          const { container } = extractContainerFromStack(
            state,
            ready.stack.id,
            ready.container.id,
            emit
          );
          if (!container) continue;
          const dwell = 1.15;
          tr.pendingImportContainer = container;
          rs.state = 'LOADING';
          rs.activeContainer = container;
          rs.fromY = TRUCK_TRANSFER_Y - 1.15;
          rs.toY = TRUCK_TRANSFER_Y;
          rs.timerSec = dwell;
          rs.totalTimerSec = dwell;
          tr.dwellTimerSec = dwell;
          tr.transferStarted = true;
          continue;
        }
        const { container } = extractContainerFromStack(
          state,
          ready.stack.id,
          ready.container.id,
          emit
        );
        if (container) {
          tr.pendingImportContainer = container;
        }
        tr.dwellTimerSec = 1.15;
        tr.transferStarted = true;
      }
      continue;
    }

    // GATE_OUT
    if (tr.waypoints.length > 0) {
      const dist = onHighwayEast
        ? Math.min(DRAY_GATE_OUT_SPEED * dtSec, highwayMaxStep)
        : DRAY_GATE_OUT_SPEED * dtSec;
      if (dist > 0) {
        moveAlongWaypoints(tr, dist / Math.max(1e-6, dtSec), dtSec);
      }
    }
    if (tr.x > state.width + 2.5) {
      if (lane && lane.activeTruckId === tr.id) lane.activeTruckId = null;
      const turnSec = Math.max(1, state.simSeconds - tr.arrivedAtSec);
      state.truckTurnTimesSec.push(turnSec);
      if (state.truckTurnTimesSec.length > 60) {
        state.truckTurnTimesSec.shift();
      }
      state.trucksServed += 1;
      appendPortEvent(
        state,
        'TRUCK_GATE_OUT',
        `${tr.label} exited gate · turn time ${turnSec.toFixed(1)}s`,
        tr.id
      );
      state.trucks.splice(i, 1);
    }
  }
}

function stepRail(state: PortSimulationState, dtSec: number): void {
  if (!state.hasRail) return;

  if (!state.railTrain) {
    state.railTimerSec -= dtSec;
    if (state.railTimerSec <= 0) {
      state.railTrain = {
        id: `RAIL-${Math.floor(state.simSeconds) + 1}`,
        label: 'INTERMODAL-EXP',
        x: -16,
        y: RAIL_TRACK_Y,
        targetX: 20,
        phase: 'ARRIVING',
        capacityTeu: 10,
        loadedTeu: 0,
        dwellTimerSec: 28,
      };
      state.railTimerSec = 38;
    }
    return;
  }

  const tr = state.railTrain;
  if (tr.phase === 'ARRIVING') {
    tr.x += 5.2 * dtSec;
    if (tr.x >= tr.targetX) {
      tr.x = tr.targetX;
      tr.phase = 'LOADING';
    }
  } else if (tr.phase === 'LOADING') {
    tr.dwellTimerSec -= dtSec;
    if (tr.loadedTeu >= tr.capacityTeu || tr.dwellTimerSec <= 0) {
      tr.phase = 'DEPARTING';
    }
  } else {
    tr.x += 6.5 * dtSec;
    if (tr.x > state.width + 18) {
      state.railTrain = null;
    }
  }
}

function stepReefersAndEdiRetry(
  state: PortSimulationState,
  dtSec: number
): void {
  for (const stack of state.yardStackList) {
    for (const c of stack.tiers) {
      if (c.cargoType !== 'REEFER') continue;
      if (state.chaos.reeferPowerOutage) {
        c.reeferTempC = Math.min(4, c.reeferTempC + 0.38 * dtSec);
        if (c.reeferTempC > -14) c.reeferAlarm = true;
      } else {
        c.reeferTempC = Math.max(-18.5, c.reeferTempC - 0.55 * dtSec);
        if (c.reeferTempC <= -15) c.reeferAlarm = false;
      }
      state.reeferChecksTotal += 1;
      if (!c.reeferAlarm) state.reeferChecksMet += 1;
    }
  }

  if (
    state.resilience.idempotentEdiRetryDlq &&
    !state.chaos.customsEdiOutage
  ) {
    state.ediRetryAccumulatorSec += dtSec;
    if (state.ediRetryAccumulatorSec >= 3.0) {
      state.ediRetryAccumulatorSec = 0;
      const hasPending = state.dlq.some((d) => d.status === 'PENDING');
      if (hasPending) {
        runRetryPortDlq(state, (t, m, e) => appendPortEvent(state, t, m, e));
      }
    }
  }
}

export function rebuildManualPrompts(state: PortSimulationState): void {
  const prompts: PortManualPrompt[] = [];
  const statusOnly = !state.manualOperations;

  for (const inc of state.incidents) {
    const progressPct =
      inc.status === 'RESOLVING'
        ? Math.min(
            100,
            Math.round(
              ((inc.cooldownSec - inc.remainingSec) / inc.cooldownSec) * 100
            )
          )
        : 0;
    const actionKind: PortManualActionKind =
      inc.kind === 'CRANE_FAULT'
        ? 'REPAIR_CRANE'
        : inc.kind === 'CUSTOMS_EDI'
          ? 'RESTORE_EDI'
          : inc.kind === 'REEFER_POWER'
            ? 'RESTORE_REEFER'
            : 'CLEAR_WIND';
    prompts.push({
      id: `PRM-${inc.id}`,
      kind: actionKind,
      targetId: inc.targetId,
      label: inc.title,
      badgeText:
        inc.status === 'RESOLVING'
          ? `${inc.resolvingBadge} ${Math.ceil(inc.remainingSec)}s`
          : statusOnly
            ? inc.resolvingBadge
            : inc.actionBadge,
      x: inc.x,
      y: inc.y,
      severity: 'rose',
      resolving: inc.status === 'RESOLVING',
      statusOnly,
      progressPct,
    });
  }

  for (const v of state.vessels) {
    if (v.awaitingAction === 'BERTH') {
      prompts.push({
        id: `PRM-BERTH-${v.id}`,
        kind: 'BERTH_VESSEL',
        targetId: v.id,
        label: v.name,
        badgeText: statusOnly ? 'BERTHING' : 'BERTH VESSEL',
        x: v.x,
        y: v.y,
        severity: 'sky',
        statusOnly,
      });
    } else if (v.awaitingAction === 'DISPATCH') {
      prompts.push({
        id: `PRM-DISP-${v.id}`,
        kind: 'DISPATCH_VESSEL',
        targetId: v.id,
        label: v.name,
        badgeText: statusOnly ? 'SAILING' : 'DISPATCH SHIP',
        x: v.x,
        y: v.y,
        severity: 'emerald',
        statusOnly,
      });
    }
  }

  state.manualPrompts = prompts;
}

export function recomputePortMetrics(state: PortSimulationState): void {
  refreshStackRiskFlags(state);
  const hours = Math.max(1 / 120, state.simSeconds / 3600);
  const gmph = Math.round(state.grossMoves / hours);
  const overdueCount = state.manualOperations
    ? state.vessels.filter(
        (v) =>
          (v.awaitingAction === 'BERTH' &&
            state.simSeconds - v.arrivalSec > 35) ||
          (v.phase === 'BERTHED' && state.simSeconds > v.cutoffSec)
      ).length
    : 0;
  const totalSlaVessels = state.vesselsTurned + overdueCount;
  const berthSlaPct =
    totalSlaVessels > 0
      ? Math.round((state.vesselsOnTime / totalSlaVessels) * 100)
      : 100;
  const denomMoves = Math.max(1, state.grossMoves + state.totalRehandles);
  const rehandleRatePct =
    state.grossMoves === 0 && state.totalRehandles === 0
      ? 0
      : Math.round((state.totalRehandles / denomMoves) * 100);
  const avgTruckTurnSec =
    state.truckTurnTimesSec.length > 0
      ? state.truckTurnTimesSec.reduce((a, b) => a + b, 0) /
        state.truckTurnTimesSec.length
      : 0;

  let occupiedTiers = 0;
  let maxTiers = 0;
  for (const s of state.yardStackList) {
    occupiedTiers += s.tiers.length;
    maxTiers += s.maxTiers;
  }
  const yardUtilizationPct =
    maxTiers > 0 ? Math.round((occupiedTiers / maxTiers) * 100) : 0;

  const reeferCompliancePct =
    state.reeferChecksTotal > 0
      ? Math.round((state.reeferChecksMet / state.reeferChecksTotal) * 100)
      : 100;

  const busyCranes = state.stsCranes.filter(
    (c) =>
      c.state === 'DISCHARGING' ||
      c.state === 'LOADING' ||
      c.state === 'DUAL_CYCLING'
  ).length;
  const craneUtilizationPct =
    state.stsCranes.length > 0
      ? Math.round((busyCranes / state.stsCranes.length) * 100)
      : 0;

  const dlqPending = state.dlq.filter((d) => d.status === 'PENDING').length;
  const dlqRecovered = state.dlq.filter((d) => d.status === 'RECOVERED').length;
  const activeExceptions =
    state.incidents.length + (state.chaos.drayageSurgeActive ? 1 : 0);

  state.metrics = {
    gmph,
    grossMoves: state.grossMoves,
    teuHandled: state.teuHandled,
    dualCyclesCompleted: state.dualCyclesCompleted,
    berthSlaPct,
    vesselsTurned: state.vesselsTurned,
    vesselsOnTime: state.vesselsOnTime,
    rehandleRatePct,
    totalRehandles: state.totalRehandles,
    buriedUrgentCount: countBuriedUrgentContainers(state),
    avgTruckTurnSec: Math.round(avgTruckTurnSec * 10) / 10,
    trucksServed: state.trucksServed,
    activeGateTrucks: state.trucks.length,
    yardUtilizationPct,
    reeferCompliancePct,
    craneUtilizationPct,
    activeExceptions,
    dlqPending,
    dlqRecovered,
    backpressureActive:
      state.resilience.tasAppointmentBackpressure &&
      state.trucks.length >= TAS_MAX_ACTIVE_TRUCKS,
    railTeuLoaded: state.railTeuLoaded,
    pendingManualActions: state.manualPrompts.filter((p) => !p.statusOnly).length,
  };
}

function pushTelemetryPoint(state: PortSimulationState): void {
  state.telemetry.push({
    simSec: state.simSeconds,
    gmph: state.metrics.gmph,
    berthSlaPct: state.metrics.berthSlaPct,
    rehandleRatePct: state.metrics.rehandleRatePct,
    avgTruckTurnSec: state.metrics.avgTruckTurnSec,
    activeExceptions: state.metrics.activeExceptions,
  });
  if (state.telemetry.length > MAX_PORT_TELEMETRY) {
    state.telemetry.shift();
  }
}

export function stepPortSimulation(
  state: PortSimulationState,
  dtSec: number,
  options?: { skipMetrics?: boolean }
): void {
  state.tick += 1;
  state.simSeconds += dtSec;

  stepPortIncidents(state, dtSec, (t, m, e) => appendPortEvent(state, t, m, e));
  stepVessels(state, dtSec);
  stepStsCranes(state, dtSec);
  stepYardCranes(state, dtSec);
  stepLandsideCranes(state, dtSec);
  stepTractors(state, dtSec);
  stepDrayageTrucks(state, dtSec);
  stepRail(state, dtSec);
  stepReefersAndEdiRetry(state, dtSec);

  if (!options?.skipMetrics) {
    rebuildManualPrompts(state);
    recomputePortMetrics(state);
  }

  state.telemetryAccumulatorSec += dtSec;
  if (state.telemetryAccumulatorSec >= TELEMETRY_INTERVAL_SEC) {
    state.telemetryAccumulatorSec = 0;
    if (options?.skipMetrics) recomputePortMetrics(state);
    pushTelemetryPoint(state);
  }
}

export function executePortManualAction(
  state: PortSimulationState,
  kind: PortManualActionKind,
  targetId: string
): boolean {
  const emit = (t: PortEventType, m: string, e?: string) =>
    appendPortEvent(state, t, m, e);

  if (kind === 'BERTH_VESSEL') {
    const v = state.vessels.find((item) => item.id === targetId);
    if (!v || v.awaitingAction !== 'BERTH') return false;
    v.awaitingAction = null;
    v.phase = 'DOCKING';
    state.manualActionsCount += 1;
    emit('VESSEL_BERTHED', `${v.name} cleared to dock & begin discharge`, v.id);
    rebuildManualPrompts(state);
    recomputePortMetrics(state);
    return true;
  }

  if (kind === 'DISPATCH_VESSEL') {
    const v = state.vessels.find((item) => item.id === targetId);
    const berth = v ? state.berths.find((b) => b.id === v.berthId) : null;
    if (!v || !berth || v.phase !== 'BERTHED') return false;
    state.manualActionsCount += 1;
    departVessel(state, v, berth);
    rebuildManualPrompts(state);
    recomputePortMetrics(state);
    return true;
  }

  if (kind === 'REPAIR_CRANE') {
    const ok = startCraneRepair(state, targetId, emit);
    if (ok) state.manualActionsCount += 1;
    rebuildManualPrompts(state);
    return ok;
  }

  if (kind === 'RESTORE_EDI') {
    const inc = state.incidents.find((i) => i.kind === 'CUSTOMS_EDI');
    if (!inc || inc.status === 'RESOLVING') return false;
    inc.status = 'RESOLVING';
    state.manualActionsCount += 1;
    emit(
      'INCIDENT_RESOLVING',
      `Restarting Customs EDI gateway (${inc.cooldownSec}s)`
    );
    rebuildManualPrompts(state);
    return true;
  }

  if (kind === 'RESTORE_REEFER') {
    const inc = state.incidents.find((i) => i.kind === 'REEFER_POWER');
    if (!inc || inc.status === 'RESOLVING') return false;
    inc.status = 'RESOLVING';
    state.manualActionsCount += 1;
    emit(
      'INCIDENT_RESOLVING',
      `Restoring Reefer shore power (${inc.cooldownSec}s)`
    );
    rebuildManualPrompts(state);
    return true;
  }

  if (kind === 'CLEAR_WIND') {
    const inc = state.incidents.find((i) => i.kind === 'HIGH_WIND');
    if (!inc || inc.status === 'RESOLVING') return false;
    inc.status = 'RESOLVING';
    state.manualActionsCount += 1;
    emit(
      'INCIDENT_RESOLVING',
      `Securing quay booms for wind restart (${inc.cooldownSec}s)`
    );
    rebuildManualPrompts(state);
    return true;
  }

  if (kind === 'GROOM_STACK') {
    state.manualActionsCount += 1;
    runYardHousekeeping(state, emit);
    recomputePortMetrics(state);
    return true;
  }

  return false;
}

export function setStackingStrategy(
  state: PortSimulationState,
  strategy: StackingStrategy
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedStacking.includes(strategy)
  ) {
    return;
  }
  state.tos.stackingStrategy = strategy;
  state.manualActionsCount += 1;
  appendPortEvent(state, 'SCENARIO_LOADED', `Stacking strategy → ${strategy}`);
}

export function setCraneDispatchStrategy(
  state: PortSimulationState,
  strategy: CraneDispatchStrategy
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedCraneDispatch.includes(strategy)
  ) {
    return;
  }
  state.tos.craneDispatch = strategy;
  state.manualActionsCount += 1;
  appendPortEvent(state, 'SCENARIO_LOADED', `Crane dispatch → ${strategy}`);
}

export function setTractorPoolingMode(
  state: PortSimulationState,
  pooling: TractorPoolingMode
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedPooling.includes(pooling)
  ) {
    return;
  }
  state.tos.tractorPooling = pooling;
  state.manualActionsCount += 1;
  appendPortEvent(state, 'SCENARIO_LOADED', `Tractor pooling → ${pooling}`);
}

export function setPortArrivalRate(
  state: PortSimulationState,
  rate: number
): void {
  if (state.missionRules?.arrivalRateLocked) return;
  state.truckArrivalRatePerMin = Math.max(1, Math.min(20, Math.round(rate)));
}

export function setPortSandboxMode(
  state: PortSimulationState,
  mode: PortSandboxMode
): void {
  state.manualOperations = mode === 'MANUAL';
  rebuildManualPrompts(state);
  recomputePortMetrics(state);
}

export function runPortYardGrooming(state: PortSimulationState): void {
  if (
    state.missionRules &&
    (!state.missionRules.allowYardGrooming ||
      state.groomingsUsed >= state.missionRules.maxGroomingsPerShift)
  ) {
    return;
  }
  state.manualActionsCount += 1;
  runYardHousekeeping(state, (t, m, e) => appendPortEvent(state, t, m, e));
  recomputePortMetrics(state);
}

export function runPortYardScramble(state: PortSimulationState): void {
  simulateYardScramble(state, (t, m, e) => appendPortEvent(state, t, m, e));
  recomputePortMetrics(state);
}

export function callNextVesselNow(state: PortSimulationState): void {
  if (state.missionRules && !state.missionRules.allowCallVessel) return;
  const empty = state.berths.find((b) => !b.vesselId);
  if (!empty) return;
  state.manualActionsCount += 1;
  spawnVesselForBerth(state, empty, 'FAIRWAY');
  rebuildManualPrompts(state);
}

export function dispatchRailNow(state: PortSimulationState): void {
  if (!state.hasRail || !state.railTrain) return;
  if (state.railTrain.phase === 'LOADING') {
    state.manualActionsCount += 1;
    state.railTrain.phase = 'DEPARTING';
  }
}

export function togglePortResilience(
  state: PortSimulationState,
  key: keyof PortResilienceConfig
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedGuardrails.includes(key)
  ) {
    return;
  }
  state.resilience[key] = !state.resilience[key];
  state.manualActionsCount += 1;
  recomputePortMetrics(state);
}

export function setAllPortResilience(
  state: PortSimulationState,
  enabled: boolean
): void {
  state.resilience = {
    dynamicCraneRebalance: enabled,
    idempotentEdiRetryDlq: enabled,
    tasAppointmentBackpressure: enabled,
  };
  recomputePortMetrics(state);
}

export {
  triggerStsCraneFault,
  repairStsCraneImmediate,
  toggleHighWind,
  toggleCustomsEdiOutage,
  toggleReeferPowerOutage,
  toggleDrayageSurge,
  runRetryPortDlq,
};
