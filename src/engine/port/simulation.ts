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
  FAIRWAY_Y,
  HIGHWAY_Y,
  ITV_APRON_Y,
  PORT_LAYOUT_META,
  QUAY_WALL_Y,
  RAIL_TRACK_Y,
  TRUCK_TRANSFER_Y,
  WAITING_BERTH_Y,
  YARD_CENTER_LANE_Y,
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
const TAS_MAX_ACTIVE_TRUCKS = 5;
const VESSEL_FAIRWAY_GAP = 2.6;
const VESSEL_UNDOCK_CLEARANCE = 3.2;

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

/**
 * Computes an axis-aligned road path strictly along horizontal road bands
 * and vertical cross-avenues so tractors never cut across yard container stacks.
 */
export function buildOrthogonalRoadPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  avenues: number[]
): Array<{ x: number; y: number }> {
  const waypoints: Array<{ x: number; y: number }> = [];

  // Same horizontal road corridor — direct straight move is safe!
  if (Math.abs(fromY - toY) < 0.55) {
    waypoints.push({ x: toX, y: toY });
    return waypoints;
  }

  // Pick nearest clear vertical avenue minimizing total Manhattan detour
  let bestAve = avenues[0] ?? 1.6;
  let bestCost = Infinity;
  for (const ax of avenues) {
    const cost = Math.abs(fromX - ax) + Math.abs(toX - ax);
    if (cost < bestCost) {
      bestCost = cost;
      bestAve = ax;
    }
  }

  if (Math.abs(fromX - bestAve) > 0.25) {
    waypoints.push({ x: bestAve, y: fromY });
  }
  waypoints.push({ x: bestAve, y: toY });
  if (Math.abs(toX - bestAve) > 0.25) {
    waypoints.push({ x: toX, y: toY });
  }
  return waypoints;
}

function isFairwayEntryClear(
  state: PortSimulationState,
  vesselLength: number
): boolean {
  const spawnX = -vesselLength / 2 - 1.5;
  for (const other of state.vessels) {
    if (other.y < 3.4) {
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
  const lengthCells = Math.min(13.2, Math.max(8.5, berth.xEnd - berth.xStart - 3.4));

  if (mode === 'FAIRWAY' && !isFairwayEntryClear(state, lengthCells)) {
    return null;
  }

  state.nextVesselSeq += 1;
  const meta = VESSEL_NAMES[(state.nextVesselSeq - 1) % VESSEL_NAMES.length];
  const manifestCount = 6 + Math.floor(nextSeededRandom(state) * 4);
  const vesselId = `VSL-${String(state.nextVesselSeq).padStart(2, '0')}`;
  const manifest: Container[] = [];
  for (let i = 0; i < manifestCount; i++) {
    manifest.push(makeContainer(state, 'IMPORT', undefined, 40 + i * 14, vesselId));
  }
  const exportTargetCount = 4 + Math.floor(nextSeededRandom(state) * 3);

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
    cutoffSec: state.simSeconds + 100 + manifestCount * 8,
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
    truckArrivalRatePerMin: 5,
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
  if (activeCount >= 10) return false;

  // Don't spawn directly on top of another truck near west highway entry
  if (state.trucks.some((t) => Math.abs(t.y - HIGHWAY_Y) < 1 && t.x < 1.2)) {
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
    dwellTimerSec: 1.5,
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
    if (other.y < 3.4 && other.x > vessel.x) {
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
    if (other.y < 3.6) {
      const minSep =
        (vessel.lengthCells + other.lengthCells) / 2 + VESSEL_UNDOCK_CLEARANCE;
      if (Math.abs(other.x - vessel.x) < minSep) return false;
    }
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
      const speed = 4.2;
      const dx = v.targetX - v.x;
      if (Math.abs(dx) <= speed * dtSec) {
        v.x = v.targetX;
        v.phase = 'DOCKING';
      } else {
        v.x += Math.sign(dx) * speed * dtSec;
      }
      continue;
    }

    if (v.phase === 'DOCKING') {
      if (state.manualOperations && v.awaitingAction === 'BERTH') {
        continue;
      }
      const dockSpeed = 2.4;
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
      continue;
    }

    if (v.phase === 'UNDOCKING') {
      // Wait at hold line if another ship is currently crossing above this berth
      if (v.y <= 3.9 && !isFairwaySlotClearForUndock(state, v)) {
        continue;
      }
      const undockSpeed = 2.6;
      const nextY = v.y - undockSpeed * dtSec;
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
    v.x += 5.2 * dtSec;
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
  const onTime =
    state.simSeconds <= vessel.cutoffSec &&
    vessel.importManifest.length === 0;
  vessel.phase = 'UNDOCKING';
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

function assignTractorToCraneTransfer(
  state: PortSimulationState,
  crane: StsCrane,
  container: Container
): boolean {
  const pooling = state.tos.tractorPooling;
  const idleTractors = state.tractors.filter((t) => {
    if (t.state !== 'IDLE') return false;
    if (pooling === 'DEDICATED' && t.assignedBerthId !== crane.berthId) {
      if (!state.resilience.dynamicCraneRebalance) return false;
    }
    return true;
  });

  if (idleTractors.length === 0) return false;

  idleTractors.sort(
    (a, b) => Math.abs(a.x - crane.x) - Math.abs(b.x - crane.x)
  );
  const tractor = idleTractors[0];
  const destStack = selectYardStackForContainer(state, container, crane.x);
  if (!destStack) return false;

  // Drive cleanly along orthogonal roads to pick up under crane — NO teleporting!
  tractor.state = 'TO_QUAY';
  tractor.carrying = null;
  tractor.pendingPickupContainer = container;
  tractor.taskKind = 'IMPORT_HAUL';
  tractor.targetStackId = destStack.id;
  tractor.targetCraneId = crane.id;
  tractor.targetX = crane.x;
  tractor.targetY = ITV_APRON_Y;
  tractor.waypoints = buildOrthogonalRoadPath(
    tractor.x,
    tractor.y,
    crane.x,
    ITV_APRON_Y,
    state.verticalAvenues
  );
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

    if (!vessel || vessel.awaitingAction === 'DISPATCH') {
      crane.state = state.chaos.highWindActive ? 'WIND_PAUSED' : 'IDLE';
      crane.activeContainer = null;
      crane.trolleyY = Math.min(QUAY_WALL_Y - 0.5, crane.trolleyY + dtSec * 1.4);
      continue;
    }

    if (crane.cycleTimerSec > 0) {
      crane.cycleTimerSec -= dtSec;
      const wave =
        0.5 + 0.5 * Math.sin((state.simSeconds * 2.1) % (Math.PI * 2));
      crane.trolleyY = BERTH_POCKET_Y - 0.4 + wave * 3.8;

      if (crane.cycleTimerSec <= 0 && crane.activeContainer) {
        const c = crane.activeContainer;
        crane.activeContainer = null;
        crane.movesCompleted += 1;
        state.grossMoves += 1;
        state.teuHandled += c.teu;

        if (crane.state === 'DISCHARGING' || crane.state === 'DUAL_CYCLING') {
          vessel.dischargedCount += 1;
          const handedOff = assignTractorToCraneTransfer(state, crane, c);
          if (!handedOff) {
            const stack = selectYardStackForContainer(state, c, crane.x);
            if (stack) placeContainerInStack(state, stack.id, c);
          }
          emit(
            crane.state === 'DUAL_CYCLING' ? 'DUAL_CYCLE' : 'CONTAINER_DISCHARGED',
            `${crane.label} discharged ${c.id} (${c.size} ${c.cargoType}) from ${vessel.name}`,
            c.id
          );
        } else if (crane.state === 'LOADING') {
          vessel.exportLoadedCount += 1;
          emit(
            'CONTAINER_LOADED',
            `${crane.label} loaded export ${c.id} onto ${vessel.name}`,
            c.id
          );
        }

        if (
          crane.state === 'DUAL_CYCLING' &&
          vessel.exportLoadedCount < vessel.exportTargetCount
        ) {
          const readyExp = findReadyContainerForFlow(state, 'EXPORT', false);
          if (readyExp) {
            const { container } = extractContainerFromStack(
              state,
              readyExp.stack.id,
              readyExp.container.id,
              emit
            );
            if (container) {
              vessel.exportLoadedCount += 1;
              crane.movesCompleted += 1;
              state.grossMoves += 1;
              state.teuHandled += container.teu;
              state.dualCyclesCompleted += 1;
            }
          }
        }
        crane.state = 'IDLE';
      }
      continue;
    }

    const hasImport = vessel.importManifest.length > 0;
    const needsExport = vessel.exportLoadedCount < vessel.exportTargetCount;

    if (
      hasImport &&
      needsExport &&
      state.tos.craneDispatch === 'DUAL_CYCLING'
    ) {
      const nextImp = vessel.importManifest.shift()!;
      crane.activeContainer = nextImp;
      crane.state = 'DUAL_CYCLING';
      crane.cycleTimerSec = getEffectiveStsCycleSec(state, crane) * 1.24;
      crane.targetVesselId = vessel.id;
    } else if (hasImport) {
      const nextImp = vessel.importManifest.shift()!;
      crane.activeContainer = nextImp;
      crane.state = 'DISCHARGING';
      crane.cycleTimerSec = getEffectiveStsCycleSec(state, crane);
      crane.targetVesselId = vessel.id;
    } else if (needsExport) {
      const readyExp = findReadyContainerForFlow(state, 'EXPORT', false);
      if (readyExp) {
        const { container } = extractContainerFromStack(
          state,
          readyExp.stack.id,
          readyExp.container.id,
          emit
        );
        if (container) {
          crane.activeContainer = container;
          crane.state = 'LOADING';
          crane.cycleTimerSec = getEffectiveStsCycleSec(state, crane);
          crane.targetVesselId = vessel.id;
        }
      }
    }
  }
}

function stepYardCranes(state: PortSimulationState, dtSec: number): void {
  for (const yc of state.yardCranes) {
    if (yc.timerSec > 0) {
      yc.timerSec = Math.max(0, yc.timerSec - dtSec);
      yc.trolleyOffsetY = Math.sin(state.simSeconds * 3.5) * 0.65;
      if (yc.timerSec === 0) {
        yc.state = 'IDLE';
        yc.activeContainer = null;
        yc.trolleyOffsetY = 0;
      }
    }
  }
}

function moveAlongWaypoints(
  entity: {
    x: number;
    y: number;
    headingRad: number;
    waypoints: Array<{ x: number; y: number }>;
  },
  speed: number,
  dtSec: number
): boolean {
  let remaining = speed * dtSec;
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
  return entity.waypoints.length === 0;
}

function stepTractors(state: PortSimulationState, dtSec: number): void {
  for (const t of state.tractors) {
    if (t.state === 'IDLE') {
      // On rail layouts, dispatch tractor cleanly along roads to haul export boxes to train
      if (
        state.hasRail &&
        state.railTrain &&
        state.railTrain.phase === 'LOADING' &&
        state.railTrain.loadedTeu < state.railTrain.capacityTeu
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
            t.state = 'TO_RAIL';
            t.carrying = container;
            t.taskKind = 'RAIL_HAUL';
            t.targetX = state.railTrain.x;
            t.targetY = RAIL_TRACK_Y - 1.05;
            t.waypoints = [
              ...buildOrthogonalRoadPath(
                t.x,
                t.y,
                ready.stack.x,
                ready.stack.accessY,
                state.verticalAvenues
              ),
              ...buildOrthogonalRoadPath(
                ready.stack.x,
                ready.stack.accessY,
                state.railTrain.x,
                RAIL_TRACK_Y - 1.05,
                state.verticalAvenues
              ),
            ];
            continue;
          }
        }
      }

      // Return smoothly via orthogonal road corridors toward home apron bay
      if (t.waypoints.length === 0 && Math.hypot(t.homeX - t.x, ITV_APRON_Y - t.y) > 0.3) {
        t.waypoints = buildOrthogonalRoadPath(
          t.x,
          t.y,
          t.homeX,
          ITV_APRON_Y,
          state.verticalAvenues
        );
      }
      if (t.waypoints.length > 0) {
        moveAlongWaypoints(t, t.speedCellsPerSec * 0.55, dtSec);
      }
      continue;
    }

    t.busySec += dtSec;
    const arrived = moveAlongWaypoints(t, t.speedCellsPerSec, dtSec);

    if (arrived) {
      if (t.state === 'TO_QUAY' && t.pendingPickupContainer && t.targetStackId) {
        const destStack = state.yardStacks[t.targetStackId];
        t.carrying = t.pendingPickupContainer;
        t.pendingPickupContainer = null;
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
        } else {
          t.state = 'IDLE';
        }
      } else if (t.state === 'TO_YARD' && t.carrying && t.targetStackId) {
        const placed = placeContainerInStack(state, t.targetStackId, t.carrying);
        if (!placed) {
          const alt = selectYardStackForContainer(state, t.carrying, t.x);
          if (alt) placeContainerInStack(state, alt.id, t.carrying);
        }
        const stackRef = state.yardStacks[t.targetStackId];
        const yc = state.yardCranes.find((c) => c.blockId === stackRef?.blockId);
        if (yc && stackRef) {
          yc.x = Math.max(yc.minX, Math.min(yc.maxX, stackRef.x));
          yc.state = 'STACKING';
          yc.timerSec = 0.9;
          yc.movesCompleted += 1;
        }
        t.carrying = null;
        t.targetStackId = undefined;
        t.tripsCompleted += 1;
        t.state = 'IDLE';
        t.waypoints = buildOrthogonalRoadPath(
          t.x,
          t.y,
          t.homeX,
          ITV_APRON_Y,
          state.verticalAvenues
        );
      } else if (t.state === 'TO_RAIL' && t.carrying) {
        if (state.railTrain && state.railTrain.phase === 'LOADING') {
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
            `${t.label} loaded ${t.carrying.id} (${t.carrying.teu} TEU) onto ${state.railTrain.label}`,
            t.carrying.id
          );
        }
        t.carrying = null;
        t.tripsCompleted += 1;
        t.state = 'IDLE';
        t.waypoints = buildOrthogonalRoadPath(
          t.x,
          t.y,
          t.homeX,
          YARD_CENTER_LANE_Y,
          state.verticalAvenues
        );
      } else {
        t.state = 'IDLE';
      }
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

    // Yield on highway if another truck is directly ahead
    if (Math.abs(tr.y - HIGHWAY_Y) < 0.4 && tr.waypoints.length > 0 && Math.abs(tr.waypoints[0].y - HIGHWAY_Y) < 0.4) {
      const blocked = state.trucks.some(
        (other) =>
          other.id !== tr.id &&
          Math.abs(other.y - HIGHWAY_Y) < 0.6 &&
          other.x > tr.x &&
          other.x - tr.x < 3.4
      );
      if (blocked) continue;
    }

    if (tr.phase === 'GATE_IN') {
      if (tr.waypoints.length > 0) {
        moveAlongWaypoints(tr, 6.2, dtSec);
        continue;
      }
      tr.phase = 'YARD_TRANSFER';
      continue;
    }

    if (tr.phase === 'YARD_TRANSFER') {
      tr.dwellTimerSec -= dtSec;
      if (tr.dwellTimerSec > 0) continue;

      if (tr.flow === 'DROP_EXPORT' && tr.container) {
        if (state.chaos.customsEdiOutage && !tr.customsBlocked) {
          tr.customsBlocked = true;
          enqueuePortDlq(state, tr.container.id, 'CUSTOMS_EDI_TIMEOUT', emit);
          tr.dwellTimerSec = 2.0;
          continue;
        }
        if (tr.customsBlocked && state.chaos.customsEdiOutage) {
          tr.dwellTimerSec = 1.5;
          continue;
        }
        const stack = selectYardStackForContainer(state, tr.container, tr.x);
        if (stack) {
          placeContainerInStack(state, stack.id, tr.container);
          state.grossMoves += 1;
          state.teuHandled += tr.container.teu;
          tr.container = null;
        }
        tr.phase = 'GATE_OUT';
        tr.waypoints = [
          { x: tr.x, y: HIGHWAY_Y },
          { x: state.width + 4, y: HIGHWAY_Y },
        ];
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
        const { container } = extractContainerFromStack(
          state,
          ready.stack.id,
          ready.container.id,
          emit
        );
        if (container) {
          tr.container = container;
          state.grossMoves += 1;
          state.teuHandled += container.teu;
        }
        tr.phase = 'GATE_OUT';
        tr.waypoints = [
          { x: tr.x, y: HIGHWAY_Y },
          { x: state.width + 4, y: HIGHWAY_Y },
        ];
      }
      continue;
    }

    // GATE_OUT
    if (tr.waypoints.length > 0) {
      moveAlongWaypoints(tr, 7.0, dtSec);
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

function recomputePortMetrics(state: PortSimulationState): void {
  refreshStackRiskFlags(state);
  const hours = Math.max(1 / 120, state.simSeconds / 3600);
  const gmph = Math.round(state.grossMoves / hours);
  const berthSlaPct =
    state.vesselsTurned > 0
      ? Math.round((state.vesselsOnTime / state.vesselsTurned) * 100)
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
    emit('VESSEL_BERTHED', `${v.name} cleared to dock & begin discharge`, v.id);
    rebuildManualPrompts(state);
    recomputePortMetrics(state);
    return true;
  }

  if (kind === 'DISPATCH_VESSEL') {
    const v = state.vessels.find((item) => item.id === targetId);
    const berth = v ? state.berths.find((b) => b.id === v.berthId) : null;
    if (!v || !berth || v.phase !== 'BERTHED') return false;
    departVessel(state, v, berth);
    rebuildManualPrompts(state);
    recomputePortMetrics(state);
    return true;
  }

  if (kind === 'REPAIR_CRANE') {
    const ok = startCraneRepair(state, targetId, emit);
    rebuildManualPrompts(state);
    return ok;
  }

  if (kind === 'RESTORE_EDI') {
    const inc = state.incidents.find((i) => i.kind === 'CUSTOMS_EDI');
    if (!inc || inc.status === 'RESOLVING') return false;
    inc.status = 'RESOLVING';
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
    emit(
      'INCIDENT_RESOLVING',
      `Securing quay booms for wind restart (${inc.cooldownSec}s)`
    );
    rebuildManualPrompts(state);
    return true;
  }

  if (kind === 'GROOM_STACK') {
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
  spawnVesselForBerth(state, empty, 'FAIRWAY');
  rebuildManualPrompts(state);
}

export function dispatchRailNow(state: PortSimulationState): void {
  if (!state.hasRail || !state.railTrain) return;
  if (state.railTrain.phase === 'LOADING') {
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
