import { DEFAULT_SIM_SEED, nextSeededRandom } from '../prng';

function nextRngUnit(state: { rngState: number }): number {
  return nextSeededRandom(state);
}

function nextRngInt(state: { rngState: number }, maxInclusive: number): number {
  return Math.floor(nextSeededRandom(state) * (maxInclusive + 1));
}
import {
  repairLoader,
  repairXray,
  resolveEtdHold,
  retryAirDlq,
  stepFaultTimersAndColdChain,
  toggleChillerOutage,
  toggleCustomsEdiOutage,
  toggleExpressSurge,
  toggleFogGroundStop,
  toggleXrayAlarmSpike,
  triggerLoaderFault,
  triggerXrayFault,
} from './chaos';
import {
  optimizeAirTerminalBays,
  pickFreighterPriority,
  scrambleAirHall,
  selectBayForUld,
  selectXrayTunnel,
} from './cms';
import {
  AIR_GRID_WIDTH,
  buildAirBlueprint,
  DOCK_BAY_Y,
  ETV_NORTH_RACK_Y,
  GSE_DECK_DROP_Y,
  GSE_EAST_EXPRESS_Y,
  GSE_LOADER_BAY_Y,
  GSE_LOWER_LANE_Y,
  GSE_UPPER_LANE_Y,
  GSE_WEST_EXPRESS_Y,
  HOLD_LINE_Y,
  LANDSIDE_ROAD_Y,
  STAND_PARK_Y,
  TAXIWAY_Y,
  TDAS_GATE_Y,
  XRAY_CUSTOMS_Y,
  YARD_MANEUVER_Y,
} from './layout';
import type {
  AirEvent,
  AirEventType,
  AirLayoutId,
  AirManualActionKind,
  AirManualPrompt,
  AirMetricsSnapshot,
  AirResilienceConfig,
  AirSandboxMode,
  AirSimulationState,
  AwbPallet,
  BayAllocationStrategy,
  ForwarderTruck,
  Freighter,
  FreighterModel,
  ScreeningPolicy,
  StandDispatchStrategy,
  Uld,
  UldType,
} from './types';

// Re-export chaos toggles cleanly for UI convenience
export {
  toggleChillerOutage,
  toggleCustomsEdiOutage,
  toggleExpressSurge,
  toggleFogGroundStop,
  toggleXrayAlarmSpike,
  triggerLoaderFault,
  triggerXrayFault,
};

const AIRLINES = [
  { code: 'FX', name: 'Oscorp Express' },
  { code: 'CV', name: 'Cargolux Link' },
  { code: 'LH', name: 'Lufthansa Cargo' },
  { code: 'KE', name: 'Korean Air Cargo' },
  { code: 'QR', name: 'Qatar Cargo' },
];

const MODELS: Array<{
  model: FreighterModel;
  wingspan: number;
  length: number;
  mainUl: number;
  lowerUl: number;
}> = [
  { model: 'B737-800BCF', wingspan: 7.4, length: 6.2, mainUl: 3, lowerUl: 2 },
  { model: 'B767-300F', wingspan: 8.8, length: 7.0, mainUl: 4, lowerUl: 2 },
  { model: 'B777F', wingspan: 10.4, length: 7.6, mainUl: 4, lowerUl: 3 },
  { model: 'B747-8F', wingspan: 11.2, length: 8.2, mainUl: 5, lowerUl: 3 },
];

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, alpha);
}

function nextId(state: AirSimulationState, prefix: string): string {
  state.seqCounter++;
  return `${prefix}-${state.seqCounter}`;
}

export function appendAirEvent(
  state: AirSimulationState,
  type: AirEventType,
  message: string,
  entityId?: string
): void {
  state.eventSeq++;
  const evt: AirEvent = {
    id: state.eventSeq,
    simSeconds: state.simSeconds,
    type,
    message,
    entityId,
  };
  state.events.unshift(evt);
  if (state.events.length > 80) state.events.length = 80;
}

function makeUld(
  state: AirSimulationState,
  flow: 'IMPORT' | 'EXPORT',
  deck: 'MAIN' | 'LOWER',
  cutoffSec: number,
  flightId?: string,
  forcedType?: UldType
): Uld {
  const roll = nextRngUnit(state);
  const type: UldType =
    forcedType ??
    (roll < 0.24
      ? 'RKN'
      : roll < 0.36
        ? 'DGR'
        : roll < 0.44
          ? 'VAL'
          : deck === 'MAIN'
            ? 'PMC'
            : 'AKE');
  const awbNum = 100000 + nextRngInt(state, 899999);
  const prefix = type === 'RKN' ? 'RKN' : type === 'PMC' ? 'PMC' : 'AKE';
  const seq = nextId(state, prefix);
  return {
    id: seq,
    awbId: `176-${awbNum}`,
    type,
    flow,
    weightKg: deck === 'MAIN' ? 1800 + nextRngInt(state, 2400) : 600 + nextRngInt(state, 1100),
    deck,
    securityStatus: flow === 'EXPORT' ? 'UNSCREENED' : 'SPX',
    customsStatus: flow === 'EXPORT' ? 'CLEARED' : 'PENDING',
    flightId,
    cutoffSec,
    createdAtSec: state.simSeconds,
    tempC: type === 'RKN' ? 4.2 : 19.0,
    tempAlarm: false,
    knownConsignor: nextRngUnit(state) < 0.5,
    dwellStartSec: state.simSeconds,
  };
}

function makePalletFromUld(state: AirSimulationState, uld: Uld): AwbPallet {
  return {
    id: nextId(state, 'PLT'),
    awbId: uld.awbId,
    flow: uld.flow === 'EXPORT' ? 'EXPORT' : 'IMPORT',
    uldType: uld.type,
    weightKg: Math.max(250, Math.round(uld.weightKg / 2)),
    securityStatus: uld.securityStatus,
    customsStatus: uld.customsStatus,
    tempC: uld.tempC,
    tempAlarm: uld.tempAlarm,
    knownConsignor: uld.knownConsignor,
    cutoffSec: uld.cutoffSec,
    createdAtSec: state.simSeconds,
  };
}

function makeExportPallet(state: AirSimulationState): AwbPallet {
  const roll = nextRngUnit(state);
  const uldType: UldType =
    roll < 0.22 ? 'RKN' : roll < 0.34 ? 'DGR' : roll < 0.42 ? 'VAL' : roll < 0.72 ? 'PMC' : 'AKE';
  const awbNum = 100000 + nextRngInt(state, 899999);
  return {
    id: nextId(state, 'PLT'),
    awbId: `176-${awbNum}`,
    flow: 'EXPORT',
    uldType,
    weightKg: 350 + nextRngInt(state, 950),
    securityStatus: 'UNSCREENED',
    customsStatus: 'CLEARED',
    tempC: uldType === 'RKN' ? 4.5 : 19.0,
    tempAlarm: false,
    knownConsignor: nextRngUnit(state) < 0.55,
    cutoffSec: state.simSeconds + 95,
    createdAtSec: state.simSeconds,
  };
}

function spawnFreighter(
  state: AirSimulationState,
  standId?: string,
  startParked = false
): Freighter | null {
  const freeStands = state.stands.filter((s) => s.freighterId === null);
  const stand = standId
    ? freeStands.find((s) => s.id === standId)
    : freeStands[0];
  if (!stand) return null;

  const isWideOnly =
    state.layoutId === 'INTL_GATEWAY' ||
    state.layoutId === 'MEGA_EXPRESS_HUB';
  const modelPool = isWideOnly ? MODELS.slice(1) : MODELS;
  const spec = modelPool[nextRngInt(state, modelPool.length - 1)];
  const airline = AIRLINES[nextRngInt(state, AIRLINES.length - 1)];
  const flightNum = 100 + nextRngInt(state, 899);
  const id = nextId(state, 'FLT');
  const cutoffSec = state.simSeconds + 95;

  const importMainManifest: Uld[] = [];
  for (let i = 0; i < spec.mainUl; i++) {
    importMainManifest.push(makeUld(state, 'IMPORT', 'MAIN', cutoffSec, id));
  }
  const importLowerManifest: Uld[] = [];
  for (let i = 0; i < spec.lowerUl; i++) {
    importLowerManifest.push(makeUld(state, 'IMPORT', 'LOWER', cutoffSec, id));
  }

  const startX = startParked ? stand.xCenter : -6;
  const startY = startParked ? STAND_PARK_Y : TAXIWAY_Y;

  // Ensure startX is clear of any freighter already on the taxiway
  const safeStartX = startParked
    ? startX
    : state.freighters
        .filter((f) => f.phase === 'TAXIING_IN' || f.phase === 'TAXIING_OUT')
        .reduce((minX, f) => Math.min(minX, f.x - f.wingspanCells - 6), startX);

  const freighter: Freighter = {
    id,
    callsign: `${airline.code}${flightNum}`,
    airline: airline.name,
    model: spec.model,
    standId: stand.id,
    x: safeStartX,
    targetX: stand.xCenter,
    y: startY,
    wingspanCells: Math.min(spec.wingspan, stand.xEnd - stand.xStart - 2.6),
    lengthCells: spec.length,
    phase: startParked ? 'ON_STAND' : 'TAXIING_IN',
    headingRad: startParked ? Math.PI / 2 : 0,
    importMainManifest,
    importLowerManifest,
    exportMainTarget: 2,
    exportLowerTarget: 1,
    exportLoadedCount: 0,
    unloadedCount: 0,
    totalImportCount: importMainManifest.length + importLowerManifest.length,
    arrivalSec: state.simSeconds,
    stdCutoffSec: cutoffSec,
    awaitingAction: null,
    pushbackTimerSec: 0,
  };

  stand.freighterId = freighter.id;
  state.freighters.push(freighter);
  appendAirEvent(
    state,
    startParked ? 'FLIGHT_PARKED' : 'FLIGHT_ARRIVED',
    startParked
      ? `${freighter.callsign} (${freighter.model}) on ${stand.label} — ${freighter.totalImportCount} ULDs`
      : `${freighter.callsign} (${freighter.model}) taxiing to ${stand.label}`,
    freighter.id
  );
  return freighter;
}

function seedInitialCargo(state: AirSimulationState): void {
  // Seed initial ULDs across rack bays so the hall looks alive immediately
  const initialCount = Math.min(10, Math.floor(state.rackBayList.length * 0.35));
  for (let i = 0; i < initialCount; i++) {
    const flow: 'IMPORT' | 'EXPORT' = i % 3 === 0 ? 'EXPORT' : 'IMPORT';
    const deck: 'MAIN' | 'LOWER' = i % 2 === 0 ? 'MAIN' : 'LOWER';
    const forcedType: UldType | undefined =
      i === 1 || i === 5 ? 'RKN' : i === 2 ? 'DGR' : undefined;
    const uld = makeUld(state, flow, deck, 110 + i * 10, undefined, forcedType);
    if (flow === 'EXPORT') {
      uld.securityStatus = 'SPX';
      state.exportDeckQueue.push(uld);
    } else {
      uld.customsStatus = 'CLEARED';
    }
    const bay = selectBayForUld(state, uld, 24);
    if (bay) {
      bay.uld = uld;
    }
  }
  state.rackRevision++;

  // Seed 2 initial export pallets into X-Ray & 2 import pallets staged at docks
  if (state.xrayTunnels[0]) {
    state.xrayTunnels[0].queue.push(makeExportPallet(state));
  }
  if (state.docks[0]) {
    const imp = makeUld(state, 'IMPORT', 'LOWER', 90);
    imp.customsStatus = 'CLEARED';
    state.docks[0].stagedImports.push(makePalletFromUld(state, imp));
  }
  // Seed export ULDs ready on export deck so outbound flow starts immediately
  for (let i = 0; i < 3; i++) {
    const expUld = makeUld(state, 'EXPORT', i % 2 === 0 ? 'MAIN' : 'LOWER', 120 + i * 15);
    expUld.securityStatus = 'SPX';
    state.exportDeckQueue.push(expUld);
  }
}

export function createInitialAirSimulation(
  layoutId: AirLayoutId = 'INTL_GATEWAY',
  options?: { manualOperations?: boolean; seed?: number; scramble?: boolean }
): AirSimulationState {
  const bp = buildAirBlueprint(layoutId);
  const seed = options?.seed ?? DEFAULT_SIM_SEED;

  const state: AirSimulationState = {
    layoutId,
    activeScenario: 'BASELINE',
    seed,
    rngState: seed >>> 0,
    simSeconds: 0,
    tickCount: 0,
    rackRevision: 0,
    manualOperations: Boolean(options?.manualOperations),
    truckArrivalRatePerMin: 6,
    nextFlightSpawnSec: 10,
    nextTruckSpawnSec: 3.5,
    seqCounter: 100,
    eventSeq: 0,

    cms: {
      standDispatch: 'FIFO',
      bayAllocation: 'ZONE_SEGREGATED',
      screeningPolicy: 'STANDARD',
    },
    chaos: {
      fogGroundStop: false,
      xrayAlarmSpike: false,
      customsEdiOutage: false,
      chillerOutage: false,
      expressSurge: false,
      faultedLoaderIds: [],
      faultedXrayIds: [],
    },
    resilience: {
      dynamicGseEtvRebalance: true,
      idempotentEdiRetryDlq: true,
      tdasDockBackpressure: true,
    },
    missionRules: null,

    stands: bp.stands,
    freighters: [],
    loaders: bp.loaders,
    dollyTrains: bp.dollyTrains,
    rackBays: bp.rackBays,
    rackBayList: bp.rackBayList,
    etvs: bp.etvs,
    bupStations: bp.bupStations,
    xrayTunnels: bp.xrayTunnels,
    forklifts: bp.forklifts,
    docks: bp.docks,
    trucks: [],
    transferDeckQueue: [],
    exportDeckQueue: [],

    coldRoomTempC: 4.0,
    coldChainSamples: 0,
    coldChainOkSamples: 0,

    uldsHandled: 0,
    tonnesHandled: 0,
    flightsTurned: 0,
    flightsOnTime: 0,
    trucksCompleted: 0,
    truckTurnTotalSec: 0,
    screeningDwellTotalSec: 0,
    screeningCompletedCount: 0,
    spxFastTrackedCount: 0,
    etvBusySec: 0,
    optimizationsUsed: 0,
    lastOptimizationReport: null,
    incidentsResolvedCount: 0,
    manualActionsCount: 0,

    dlq: [],
    events: [],
    telemetry: [],
    lastTelemetrySec: -10,
    metrics: {
      uldsPerHour: 0,
      uldsHandled: 0,
      tonnesHandled: 0,
      flightsTurned: 0,
      flightsOnTime: 0,
      turnaroundSlaPct: 100,
      avgScreeningDwellSec: 0,
      coldChainSlaPct: 100,
      coldRoomTempC: 4.0,
      avgTruckTurnSec: 0,
      trucksCompleted: 0,
      etvUtilizationPct: 0,
      dlqPending: 0,
      etdHoldsPending: 0,
      activeAlarms: 0,
      baysOccupiedPct: 0,
    },
    manualPrompts: [],
  };

  seedInitialCargo(state);
  if (options?.scramble) {
    scrambleAirHall(state);
  }

  // Park one freighter on Stand 1 so action begins on frame 1
  spawnFreighter(state, state.stands[0]?.id, true);
  if (state.stands[1] && !options?.manualOperations) {
    spawnFreighter(state, state.stands[1].id, false);
  }
  spawnForwarderTruck(state);
  recomputeAirMetrics(state);
  rebuildAirManualPrompts(state);
  return state;
}

function buildDollyWaypoints(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  trainIndex: number
): Array<{ x: number; y: number }> {
  // Strict directional 4-lane routing: Westbound uses upper lanes, Eastbound uses lower lanes
  const goingWest = toX < fromX;
  const laneY = goingWest
    ? trainIndex % 2 === 0
      ? GSE_WEST_EXPRESS_Y
      : GSE_UPPER_LANE_Y
    : trainIndex % 2 === 0
      ? GSE_LOWER_LANE_Y
      : GSE_EAST_EXPRESS_Y;
  const pts: Array<{ x: number; y: number }> = [];
  if (Math.abs(fromY - laneY) > 0.15) pts.push({ x: fromX, y: laneY });
  if (Math.abs(toX - fromX) > 0.15) pts.push({ x: toX, y: laneY });
  if (Math.abs(toY - laneY) > 0.15) pts.push({ x: toX, y: toY });
  return pts;
}

function spawnForwarderTruck(state: AirSimulationState): ForwarderTruck | null {
  const freeDock = state.docks.find((d) => d.activeTruckId === null);
  if (!freeDock) return null;

  // TDAS Backpressure caps concurrent inbound trucks under surge
  if (state.resilience.tdasDockBackpressure && state.trucks.length >= state.docks.length) {
    return null;
  }

  const hasImportReady = freeDock.stagedImports.some((p) => p.customsStatus === 'CLEARED') ||
    state.docks.some((d) => d.stagedImports.some((p) => p.customsStatus === 'CLEARED'));

  const flow: 'PICKUP_IMPORT' | 'DROP_EXPORT' =
    hasImportReady && nextRngUnit(state) < 0.52 ? 'PICKUP_IMPORT' : 'DROP_EXPORT';

  const targetDock =
    flow === 'PICKUP_IMPORT'
      ? state.docks.find(
          (d) => d.activeTruckId === null && d.stagedImports.some((p) => p.customsStatus === 'CLEARED')
        ) ?? freeDock
      : freeDock;

  const id = nextId(state, 'TRK');
  const pallets: AwbPallet[] =
    flow === 'DROP_EXPORT' ? [makeExportPallet(state), makeExportPallet(state)] : [];

  const truck: ForwarderTruck = {
    id,
    label: `FF-${id.split('-')[1]}`,
    kind: nextRngUnit(state) < 0.35 ? 'REEFER_SEMI' : 'BOX_TRUCK',
    flow,
    phase: 'GATE_IN',
    dockId: targetDock.id,
    x: -3.5,
    y: LANDSIDE_ROAD_Y,
    targetX: targetDock.x,
    targetY: DOCK_BAY_Y,
    headingRad: 0,
    renderHeadingRad: 0,
    waypoints: [
      { x: targetDock.x, y: LANDSIDE_ROAD_Y },
      { x: targetDock.x, y: TDAS_GATE_Y },
      { x: targetDock.x, y: YARD_MANEUVER_Y },
      { x: targetDock.x, y: DOCK_BAY_Y },
    ],
    pallets,
    arrivedAtSec: state.simSeconds,
    dwellTimerSec: 0,
    customsBlocked: false,
  };

  targetDock.activeTruckId = truck.id;
  state.trucks.push(truck);
  return truck;
}

function stepFreighters(state: AirSimulationState, dt: number): void {
  const weatherFactor = state.chaos.fogGroundStop
    ? state.resilience.dynamicGseEtvRebalance
      ? 0.65
      : 0.42
    : 1.0;
  const taxiSpeed = 4.6 * weatherFactor;

  const toRemove: string[] = [];

  for (const f of state.freighters) {
    const stand = state.stands.find((s) => s.id === f.standId);
    if (!stand) continue;

    if (f.phase === 'TAXIING_IN') {
      // Headway check with any aircraft ahead on the taxiway
      const blocker = state.freighters.find(
        (other) =>
          other.id !== f.id &&
          (other.phase === 'TAXIING_IN' || other.phase === 'TAXIING_OUT') &&
          other.x > f.x &&
          other.x - f.x < (other.wingspanCells + f.wingspanCells) * 0.55 + 4.2
      );
      if (!blocker) {
        const dx = stand.xCenter - f.x;
        const step = Math.min(Math.abs(dx), taxiSpeed * dt);
        f.x += Math.sign(dx) * step;
        f.y = TAXIWAY_Y;
        f.headingRad = 0;
        if (Math.abs(stand.xCenter - f.x) < 0.08) {
          f.x = stand.xCenter;
          if (state.manualOperations && !f.awaitingAction) {
            f.awaitingAction = 'PARK';
          }
          if (!state.manualOperations || f.awaitingAction !== 'PARK') {
            f.phase = 'PARKING';
            f.headingRad = Math.PI / 2;
          }
        }
      }
    } else if (f.phase === 'PARKING') {
      const dy = STAND_PARK_Y - f.y;
      const step = Math.min(Math.abs(dy), taxiSpeed * 0.72 * dt);
      f.y += step;
      f.headingRad = Math.PI / 2;
      if (Math.abs(STAND_PARK_Y - f.y) < 0.08) {
        f.y = STAND_PARK_Y;
        f.phase = 'ON_STAND';
        f.awaitingAction = null;
        f.stdCutoffSec = state.simSeconds + 85;
        appendAirEvent(state, 'FLIGHT_PARKED', `${f.callsign} on blocks at ${stand.label}`, f.id);
      }
    } else if (f.phase === 'ON_STAND') {
      const allUnloaded =
        f.importMainManifest.length === 0 && f.importLowerManifest.length === 0;
      const exportDone = f.exportLoadedCount >= f.exportMainTarget + f.exportLowerTarget;
      const activeLoader = state.loaders.some(
        (l) =>
          l.standId === stand.id &&
          (l.state === 'UNLOADING' || l.state === 'LOADING')
      );
      const pastCutoff = state.simSeconds >= f.stdCutoffSec + 18;

      if ((allUnloaded && exportDone && !activeLoader) || (pastCutoff && !activeLoader)) {
        if (state.manualOperations && !f.awaitingAction) {
          f.awaitingAction = 'PUSHBACK';
        }
        if (!state.manualOperations || f.awaitingAction !== 'PUSHBACK') {
          f.phase = 'PUSHBACK';
          f.pushbackTimerSec = 0;
        }
      }
    } else if (f.phase === 'PUSHBACK') {
      f.pushbackTimerSec = (f.pushbackTimerSec ?? 0) + dt;
      // Acyclic DAG rule: yield ONLY south of HOLD_LINE_Y; once north, commit to taxiway!
      if (f.y > HOLD_LINE_Y) {
        const oncoming = state.freighters.some(
          (other) =>
            other.id !== f.id &&
            (other.phase === 'TAXIING_IN' || other.phase === 'TAXIING_OUT') &&
            other.x > stand.xCenter - (other.wingspanCells + f.wingspanCells) * 0.6 - 5.5 &&
            other.x < stand.xCenter + (other.wingspanCells + f.wingspanCells) * 0.5 + 3.0
        );
        if (oncoming && f.pushbackTimerSec < 12) {
          continue;
        }
      }
      const step = Math.min(Math.abs(TAXIWAY_Y - f.y), taxiSpeed * 0.85 * dt);
      f.y -= step;
      f.headingRad = -Math.PI / 2;
      if (f.y <= TAXIWAY_Y + 0.08) {
        f.y = TAXIWAY_Y;
        f.phase = 'TAXIING_OUT';
        f.headingRad = 0;
        f.awaitingAction = null;
        stand.freighterId = null;
      }
    } else if (f.phase === 'TAXIING_OUT') {
      // One-way eastbound exit — never stops for holding aircraft
      const blocker = state.freighters.find(
        (other) =>
          other.id !== f.id &&
          (other.phase === 'TAXIING_IN' || other.phase === 'TAXIING_OUT') &&
          other.x > f.x &&
          other.x - f.x < (other.wingspanCells + f.wingspanCells) * 0.55 + 4.0
      );
      if (!blocker) {
        f.x += taxiSpeed * 1.15 * dt;
      }
      if (f.x > AIR_GRID_WIDTH + 8) {
        state.flightsTurned++;
        if (state.simSeconds <= f.stdCutoffSec + 22) {
          state.flightsOnTime++;
        }
        appendAirEvent(
          state,
          'FLIGHT_DEPARTED',
          `${f.callsign} departed (${f.unloadedCount} off / ${f.exportLoadedCount} on)`,
          f.id
        );
        toRemove.push(f.id);
      }
    }
  }

  if (toRemove.length > 0) {
    state.freighters = state.freighters.filter((f) => !toRemove.includes(f.id));
  }

  // Spawn next arriving freighter on schedule
  state.nextFlightSpawnSec -= dt;
  const freeStands = state.stands.filter((s) => s.freighterId === null).length;
  if (state.nextFlightSpawnSec <= 0 && freeStands > 0 && state.freighters.length < state.stands.length) {
    spawnFreighter(state, undefined, false);
    const interval = state.chaos.expressSurge ? 22 : 34;
    state.nextFlightSpawnSec = interval;
  }
}

function stepLoadersAndDollyTrains(state: AirSimulationState, dt: number): void {
  const weatherFactor = state.chaos.fogGroundStop
    ? state.resilience.dynamicGseEtvRebalance
      ? 0.72
      : 0.45
    : 1.0;

  // Dispatch idle dolly trains to active stands needing import pickup or export delivery
  for (const loader of state.loaders) {
    if (loader.state === 'FAULTED' || loader.state === 'REPAIRING') continue;

    const stand = state.stands.find((s) => s.id === loader.standId);
    const freighter = stand?.freighterId
      ? state.freighters.find((f) => f.id === stand.freighterId && f.phase === 'ON_STAND')
      : null;

    if (!freighter) {
      if (loader.state !== 'IDLE' && loader.activeUld) {
        // Conserve ULD
        state.transferDeckQueue.push(loader.activeUld);
        loader.activeUld = null;
      }
      loader.state = 'IDLE';
      loader.targetFreighterId = undefined;
      loader.cycleTimerSec = 0;
      continue;
    }

    loader.targetFreighterId = freighter.id;
    const isMain = loader.kind === 'MDL';
    const importQueue = isMain
      ? freighter.importMainManifest
      : freighter.importLowerManifest;
    const needExport =
      freighter.exportLoadedCount <
      freighter.exportMainTarget + freighter.exportLowerTarget;

    if (loader.state === 'IDLE') {
      if (importQueue.length > 0) {
        // Find or request a dolly train
        const assignedTrain = state.dollyTrains.find(
          (t) =>
            t.targetLoaderId === loader.id &&
            (t.state === 'WAITING_LOADER' || t.state === 'TO_LOADER')
        );
        if (!assignedTrain) {
          const idleTrain = state.dollyTrains
            .filter((t) => t.state === 'IDLE')
            .sort((a, b) => Math.abs(a.x - loader.x) - Math.abs(b.x - loader.x))[0];
          if (idleTrain) {
            const idx = state.dollyTrains.indexOf(idleTrain);
            idleTrain.state = 'TO_LOADER';
            idleTrain.taskKind = 'IMPORT_RUN';
            idleTrain.assignedStandId = stand?.id;
            idleTrain.targetLoaderId = loader.id;
            idleTrain.targetX = loader.x;
            idleTrain.targetY = GSE_LOADER_BAY_Y;
            idleTrain.waypoints = buildDollyWaypoints(
              idleTrain.x,
              idleTrain.y,
              loader.x,
              GSE_LOADER_BAY_Y,
              idx
            );
          }
        }
        const waitingTrain = state.dollyTrains.find(
          (t) => t.targetLoaderId === loader.id && t.state === 'WAITING_LOADER'
        );
        if (waitingTrain) {
          const uld = importQueue.shift()!;
          loader.activeUld = uld;
          loader.state = 'UNLOADING';
          loader.cycleTimerSec = 0;
          loader.cycleTotalSec = (isMain ? 3.2 : 2.7) / weatherFactor;
        }
      } else if (needExport && state.exportDeckQueue.length > 0) {
        const expUld = state.exportDeckQueue.shift()!;
        loader.activeUld = expUld;
        loader.state = 'LOADING';
        loader.cycleTimerSec = 0;
        loader.cycleTotalSec = (isMain ? 3.1 : 2.6) / weatherFactor;
      }
    } else if (loader.state === 'UNLOADING') {
      loader.cycleTimerSec += dt;
      if (loader.cycleTimerSec >= loader.cycleTotalSec) {
        const waitingTrain = state.dollyTrains.find(
          (t) =>
            t.targetLoaderId === loader.id &&
            t.state === 'WAITING_LOADER' &&
            t.carrying.length < t.maxCapacity
        );
        if (waitingTrain && loader.activeUld) {
          waitingTrain.carrying.push(loader.activeUld);
          loader.activeUld = null;
          loader.movesCompleted++;
          freighter.unloadedCount++;
          state.uldsHandled++;
          state.tonnesHandled += Math.round((waitingTrain.carrying[waitingTrain.carrying.length - 1].weightKg / 1000) * 10) / 10;
          loader.state = 'IDLE';
          loader.cycleTimerSec = 0;

          // Dispatch dolly train to a distributed CTB Transfer Deck intake slot (zero pileups!)
          const tIdx = state.dollyTrains.indexOf(waitingTrain);
          const intakeSlots = [10, 18, 26, 34, 42, 50];
          const deckX = intakeSlots.reduce((best, slot) =>
            Math.abs(slot - waitingTrain.x) < Math.abs(best - waitingTrain.x)
              ? slot
              : best
          );
          waitingTrain.state = 'TO_DECK';
          waitingTrain.targetLoaderId = undefined;
          waitingTrain.targetX = deckX;
          waitingTrain.targetY = GSE_DECK_DROP_Y;
          waitingTrain.waypoints = buildDollyWaypoints(
            waitingTrain.x,
            waitingTrain.y,
            deckX,
            GSE_DECK_DROP_Y,
            tIdx
          );
          appendAirEvent(
            state,
            'ULD_UNLOADED',
            `${loader.label} discharged ULD from ${freighter.callsign}`,
            loader.id
          );
        }
      }
    } else if (loader.state === 'LOADING') {
      loader.cycleTimerSec += dt;
      if (loader.cycleTimerSec >= loader.cycleTotalSec) {
        if (loader.activeUld) {
          freighter.exportLoadedCount++;
          state.uldsHandled++;
          state.tonnesHandled += Math.round((loader.activeUld.weightKg / 1000) * 10) / 10;
          appendAirEvent(
            state,
            'ULD_LOADED',
            `${loader.label} loaded ${loader.activeUld.id} onto ${freighter.callsign}`,
            loader.id
          );
        }
        loader.activeUld = null;
        loader.movesCompleted++;
        loader.state = 'IDLE';
        loader.cycleTimerSec = 0;
      }
    }
  }

  // Move Dolly Trains smoothly along 4-lane one-way GSE highway
  for (let tIdx = 0; tIdx < state.dollyTrains.length; tIdx++) {
    const train = state.dollyTrains[tIdx];
    if (train.state === 'IDLE') {
      // Gently return idle trains to their spaced home staging slot so intake slots stay clear
      if (Math.hypot(train.homeX - train.x, train.homeY - train.y) > 0.3) {
        if (train.waypoints.length === 0) {
          train.waypoints = buildDollyWaypoints(
            train.x,
            train.y,
            train.homeX,
            train.homeY,
            tIdx
          );
        }
      } else {
        train.waypoints = [];
        continue;
      }
    } else {
      train.busySec += dt;
    }

    if (train.waypoints.length > 0) {
      const wp = train.waypoints[0];
      const dx = wp.x - train.x;
      const dy = wp.y - train.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.14) {
        train.x = wp.x;
        train.y = wp.y;
        train.waypoints.shift();
      } else {
        // Same-lane same-direction headway check with quick 1.4s deadlock watchdog
        const heading = Math.atan2(dy, dx);
        const speedMult =
          Math.abs(Math.sin(heading - (train.renderHeadingRad ?? heading))) > 0.35
            ? 0.68
            : 1.0;
        const blocker = state.dollyTrains.find(
          (other) =>
            other.id !== train.id &&
            Math.abs(other.y - train.y) < 0.55 &&
            Math.hypot(other.x - train.x, other.y - train.y) < 2.6 &&
            (other.x - train.x) * Math.cos(heading) +
              (other.y - train.y) * Math.sin(heading) >
              0.25
        );
        if (blocker && train.waitSec < 1.4) {
          train.waitSec += dt;
        } else {
          train.waitSec = 0;
          const step = Math.min(
            dist,
            train.speedCellsPerSec * weatherFactor * speedMult * dt
          );
          train.x += (dx / dist) * step;
          train.y += (dy / dist) * step;
          train.headingRad = heading;
          train.renderHeadingRad = lerpAngle(
            train.renderHeadingRad ?? heading,
            heading,
            dt * 12
          );
        }
      }
      if (train.state !== 'IDLE') {
        train.trail.push({ x: train.x, y: train.y });
        if (train.trail.length > 14) train.trail.shift();
      }
      continue;
    }

    if (train.state === 'TO_LOADER') {
      train.state = 'WAITING_LOADER';
    } else if (train.state === 'TO_DECK') {
      while (train.carrying.length > 0) {
        const uld = train.carrying.shift()!;
        state.transferDeckQueue.push(uld);
      }
      train.tripsCompleted++;
      train.state = 'IDLE';
      train.taskKind = undefined;
      train.assignedStandId = undefined;
      train.trail = [];
      train.waypoints = buildDollyWaypoints(
        train.x,
        train.y,
        train.homeX,
        train.homeY,
        tIdx
      );
    }
  }
}

function stepEtvsAndBup(state: AirSimulationState, dt: number): void {
  for (const etv of state.etvs) {
    if (etv.state === 'IDLE') {
      // Priority 1: Store incoming ULDs from Transfer Deck
      if (state.transferDeckQueue.length > 0) {
        const uld = state.transferDeckQueue[0];
        const bay = selectBayForUld(state, uld, etv.x);
        if (bay && bay.x >= etv.minX - 0.5 && bay.x <= etv.maxX + 0.5) {
          state.transferDeckQueue.shift();
          etv.activeUld = uld;
          etv.targetBayId = bay.id;
          etv.targetDest = 'BAY';
          etv.targetX = Math.max(etv.minX, Math.min(etv.maxX, bay.x));
          etv.state = 'MOVING';
          etv.timerSec = 0;
          etv.totalTimerSec = 1.1;
          continue;
        }
      }

      // Priority 2: Move stored IMPORT ULDs to an available BREAKDOWN station
      const freeBd = state.bupStations.find(
        (b) => b.kind === 'BREAKDOWN' && b.activeUld === null
      );
      if (freeBd) {
        const importBay = state.rackBayList.find(
          (b) =>
            b.uld &&
            b.uld.flow === 'IMPORT' &&
            b.x >= etv.minX - 0.5 &&
            b.x <= etv.maxX + 0.5
        );
        if (importBay && importBay.uld) {
          etv.activeUld = importBay.uld;
          importBay.uld = null;
          state.rackRevision++;
          etv.targetDest = 'BUP';
          etv.targetBupId = freeBd.id;
          etv.targetX = Math.max(etv.minX, Math.min(etv.maxX, freeBd.x));
          etv.state = 'MOVING';
          etv.timerSec = 0;
          etv.totalTimerSec = 1.1;
          continue;
        }
      }

      // Priority 3: Dispatch stored EXPORT ULDs (SPX) to export deck queue
      if (state.exportDeckQueue.length < 6) {
        const expBay = state.rackBayList.find(
          (b) =>
            b.uld &&
            b.uld.flow === 'EXPORT' &&
            b.x >= etv.minX - 0.5 &&
            b.x <= etv.maxX + 0.5
        );
        if (expBay && expBay.uld) {
          etv.activeUld = expBay.uld;
          expBay.uld = null;
          state.rackRevision++;
          etv.targetDest = 'DECK';
          etv.targetX = Math.max(etv.minX, Math.min(etv.maxX, 44));
          etv.state = 'MOVING';
          etv.timerSec = 0;
          etv.totalTimerSec = 0.9;
        }
      }
      continue;
    }

    state.etvBusySec += dt;
    if (etv.state === 'MOVING') {
      const dx = etv.targetX - etv.x;
      const dist = Math.abs(dx);
      if (dist < 0.12) {
        etv.x = etv.targetX;
        etv.state = etv.targetDest === 'BAY' ? 'STORING' : 'RETRIEVING';
        etv.timerSec = 0;
      } else {
        etv.x += Math.sign(dx) * Math.min(dist, etv.speed * dt);
      }
    } else if (etv.state === 'STORING' || etv.state === 'RETRIEVING') {
      etv.timerSec += dt;
      if (etv.timerSec >= etv.totalTimerSec) {
        if (etv.targetDest === 'BAY' && etv.targetBayId && etv.activeUld) {
          const bay = state.rackBays[etv.targetBayId];
          if (bay && !bay.uld) {
            bay.uld = etv.activeUld;
            state.rackRevision++;
            appendAirEvent(state, 'ULD_STORED', `${etv.label} stored ${etv.activeUld.id} in ${bay.code}`, bay.id);
          } else {
            state.transferDeckQueue.push(etv.activeUld);
          }
        } else if (etv.targetDest === 'BUP' && etv.targetBupId && etv.activeUld) {
          const bd = state.bupStations.find((b) => b.id === etv.targetBupId);
          if (bd && !bd.activeUld) {
            bd.activeUld = etv.activeUld;
            bd.progressSec = 0;
          } else {
            state.transferDeckQueue.push(etv.activeUld);
          }
        } else if (etv.targetDest === 'DECK' && etv.activeUld) {
          state.exportDeckQueue.push(etv.activeUld);
        }
        etv.activeUld = null;
        etv.targetBayId = undefined;
        etv.targetBupId = undefined;
        etv.targetDest = undefined;
        etv.movesCompleted++;
        etv.state = 'IDLE';
      }
    }
  }

  // Fallback direct transfer if queue builds up with 2-ETV zone split
  if (state.transferDeckQueue.length > 6) {
    const uld = state.transferDeckQueue[0];
    const bay = selectBayForUld(state, uld, 30);
    if (bay) {
      state.transferDeckQueue.shift();
      bay.uld = uld;
      state.rackRevision++;
    }
  }

  // Step Breakdown & Build-Up Stations
  for (const bup of state.bupStations) {
    if (bup.kind === 'BREAKDOWN' && bup.activeUld) {
      bup.progressSec += dt;
      if (bup.progressSec >= bup.totalSec) {
        const pallet = makePalletFromUld(state, bup.activeUld);
        if (state.chaos.customsEdiOutage) {
          pallet.customsStatus = 'HOLD';
          state.dlq.push({
            id: nextId(state, 'DLQ'),
            awbId: pallet.awbId,
            reason: 'e-AWB NFD timeout during customs EDI outage',
            flow: 'IMPORT',
            queuedAtSec: state.simSeconds,
            palletId: pallet.id,
          });
          appendAirEvent(state, 'DLQ_QUEUED', `${pallet.awbId} customs release queued in DLQ`, pallet.id);
        } else {
          pallet.customsStatus = 'CLEARED';
        }
        const targetDock = state.docks
          .slice()
          .sort((a, b) => a.stagedImports.length - b.stagedImports.length)[0];
        if (targetDock) {
          targetDock.stagedImports.push(pallet);
        }
        bup.activeUld = null;
        bup.progressSec = 0;
        bup.processedCount++;
        appendAirEvent(state, 'BUP_COMPLETED', `${bup.label} stripped import ULD → ${pallet.awbId}`, bup.id);
      }
    } else if (bup.kind === 'BUILDUP') {
      if (bup.palletBuffer.length >= 2 || (bup.palletBuffer.length >= 1 && bup.progressSec > 0)) {
        bup.progressSec += dt;
        if (bup.progressSec >= bup.totalSec) {
          const p = bup.palletBuffer.shift()!;
          if (bup.palletBuffer.length > 0) bup.palletBuffer.shift();
          const built = makeUld(state, 'EXPORT', p.uldType === 'AKE' ? 'LOWER' : 'MAIN', p.cutoffSec, undefined, p.uldType);
          built.securityStatus = 'SPX';
          state.exportDeckQueue.push(built);
          bup.progressSec = 0;
          bup.processedCount++;
          appendAirEvent(state, 'BUP_COMPLETED', `${bup.label} built export ${built.id} (SPX)`, bup.id);
        }
      }
    }
  }
}

function stepXrayTunnels(state: AirSimulationState, dt: number): void {
  const alarmProb = state.chaos.xrayAlarmSpike ? 0.42 : 0.08;

  for (const tunnel of state.xrayTunnels) {
    if (tunnel.state === 'FAULTED' || tunnel.state === 'REPAIRING') continue;

    if (tunnel.state === 'IDLE' && tunnel.queue.length > 0) {
      tunnel.activePallet = tunnel.queue.shift()!;
      tunnel.activePallet.screeningStartSec = state.simSeconds;
      tunnel.state = 'SCANNING';
      tunnel.timerSec = 0;
    } else if (tunnel.state === 'SCANNING' && tunnel.activePallet) {
      tunnel.timerSec += dt;
      if (tunnel.timerSec >= tunnel.totalSec) {
        const triggerAlarm = nextRngUnit(state) < alarmProb;
        if (triggerAlarm) {
          tunnel.activePallet.securityStatus = 'ETD_HOLD';
          tunnel.state = 'ETD_ALARM';
          tunnel.alarmsTriggered++;
          tunnel.timerSec = 0;
          appendAirEvent(
            state,
            'ETD_ALARM',
            `${tunnel.label} flagged ${tunnel.activePallet.awbId} — Secondary ETD swab required`,
            tunnel.id
          );
        } else {
          tunnel.activePallet.securityStatus = 'SPX';
          const dwell =
            state.simSeconds - (tunnel.activePallet.screeningStartSec ?? state.simSeconds);
          state.screeningDwellTotalSec += dwell;
          state.screeningCompletedCount++;

          const bu = state.bupStations
            .filter((b) => b.kind === 'BUILDUP')
            .sort((a, b) => a.palletBuffer.length - b.palletBuffer.length)[0];
          if (bu) bu.palletBuffer.push(tunnel.activePallet);
          tunnel.activePallet = null;
          tunnel.scannedCount++;
          tunnel.state = 'IDLE';
          tunnel.timerSec = 0;
        }
      }
    } else if (tunnel.state === 'ETD_ALARM' && !state.manualOperations) {
      // Autopilot resolves ETD swab after 6.5s delay
      tunnel.timerSec += dt;
      if (tunnel.timerSec >= 6.5) {
        resolveEtdHold(state, tunnel.id, (t, m, e) => appendAirEvent(state, t, m, e));
      }
    }
  }
}

function stepForklifts(state: AirSimulationState, dt: number): void {
  for (const fl of state.forklifts) {
    // Animate patrolling hall forklifts smoothly between BUP lane and docks
    if (fl.state === 'IDLE') {
      const dockWithExp = state.docks.find((d) => d.stagedExports.length > 0);
      if (dockWithExp) {
        fl.carrying = dockWithExp.stagedExports.shift()!;
        fl.targetX = dockWithExp.x;
        fl.targetY = dockWithExp.y - 1.5;
        fl.state = 'TO_XRAY';
      } else {
        // Gentle idle glide back to home position
        const dx = fl.homeX - fl.x;
        const dy = fl.homeY - fl.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.1) {
          fl.x += (dx / d) * Math.min(d, fl.speed * 0.6 * dt);
          fl.y += (dy / d) * Math.min(d, fl.speed * 0.6 * dt);
        }
      }
      continue;
    }

    const dx = fl.targetX - fl.x;
    const dy = fl.targetY - fl.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.2) {
      if (fl.carrying) {
        const tunnel = selectXrayTunnel(state, fl.carrying);
        if (tunnel === null) {
          // SPX Fast-Track bypassed X-Ray queue!
          const bu = state.bupStations
            .filter((b) => b.kind === 'BUILDUP')
            .sort((a, b) => a.palletBuffer.length - b.palletBuffer.length)[0];
          if (bu) bu.palletBuffer.push(fl.carrying);
          state.screeningDwellTotalSec += 1.2;
          state.screeningCompletedCount++;
        } else {
          tunnel.queue.push(fl.carrying);
        }
        fl.carrying = null;
      }
      fl.state = 'IDLE';
    } else {
      fl.x += (dx / d) * Math.min(d, fl.speed * dt);
      fl.y += (dy / d) * Math.min(d, fl.speed * dt);
      fl.headingRad = Math.atan2(dy, dx);
    }
  }
}

function stepForwarderTrucks(state: AirSimulationState, dt: number): void {
  const ratePerMin = state.truckArrivalRatePerMin * (state.chaos.expressSurge ? 2.4 : 1.0);
  state.nextTruckSpawnSec -= dt;
  if (state.nextTruckSpawnSec <= 0) {
    spawnForwarderTruck(state);
    state.nextTruckSpawnSec = Math.max(2.2, 60 / Math.max(1, ratePerMin));
  }

  const removeIds: string[] = [];

  for (const truck of state.trucks) {
    const dock = state.docks.find((d) => d.id === truck.dockId);

    if (truck.waypoints.length > 0) {
      const wp = truck.waypoints[0];
      const dx = wp.x - truck.x;
      const dy = wp.y - truck.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.14) {
        truck.x = wp.x;
        truck.y = wp.y;
        truck.waypoints.shift();
      } else {
        // Horizontal headway check on landside road
        const blocker = state.trucks.find(
          (other) =>
            other.id !== truck.id &&
            Math.abs(other.y - truck.y) < 0.9 &&
            other.x > truck.x &&
            other.x - truck.x < 4.0 &&
            Math.abs(dx) > Math.abs(dy)
        );
        if (!blocker) {
          const speed = 5.2;
          truck.x += (dx / dist) * Math.min(dist, speed * dt);
          truck.y += (dy / dist) * Math.min(dist, speed * dt);
          const heading = Math.atan2(dy, dx);
          truck.headingRad = heading;
          truck.renderHeadingRad = lerpAngle(truck.renderHeadingRad ?? heading, heading, dt * 10);
        }
      }
      continue;
    }

    if (truck.phase === 'GATE_IN') {
      truck.phase = 'TRANSFERRING';
      truck.dwellTimerSec = 0;
    } else if (truck.phase === 'TRANSFERRING') {
      truck.dwellTimerSec += dt;
      if (truck.customsBlocked) continue;
      if (truck.dwellTimerSec >= 2.8) {
        if (truck.flow === 'DROP_EXPORT' && dock) {
          for (const p of truck.pallets) {
            dock.stagedExports.push(p);
          }
          truck.pallets = [];
        } else if (truck.flow === 'PICKUP_IMPORT' && dock) {
          const clearedIdx = dock.stagedImports.findIndex((p) => p.customsStatus === 'CLEARED');
          if (clearedIdx >= 0) {
            const p = dock.stagedImports.splice(clearedIdx, 1)[0];
            truck.pallets.push(p);
          } else if (state.chaos.customsEdiOutage) {
            truck.customsBlocked = true;
            state.dlq.push({
              id: nextId(state, 'DLQ'),
              awbId: `176-${100000 + nextRngInt(state, 899999)}`,
              reason: 'Truck pickup held by Customs EDI outage',
              flow: 'IMPORT',
              queuedAtSec: state.simSeconds,
              targetTruckId: truck.id,
            });
            continue;
          }
        }
        if (dock) dock.activeTruckId = null;
        truck.phase = 'GATE_OUT';
        truck.waypoints = [
          { x: truck.x, y: YARD_MANEUVER_Y },
          { x: truck.x, y: LANDSIDE_ROAD_Y },
          { x: AIR_GRID_WIDTH + 4, y: LANDSIDE_ROAD_Y },
        ];
      }
    } else if (truck.phase === 'GATE_OUT') {
      state.trucksCompleted++;
      state.truckTurnTotalSec += state.simSeconds - truck.arrivedAtSec;
      appendAirEvent(
        state,
        'TRUCK_COMPLETED',
        `${truck.label} departed for Oscorp Warehouse (${truck.flow === 'PICKUP_IMPORT' ? 'Import Delivery' : 'Export Drop'})`,
        truck.id
      );
      removeIds.push(truck.id);
    }
  }

  if (removeIds.length > 0) {
    state.trucks = state.trucks.filter((t) => !removeIds.includes(t.id));
  }
}

export function rebuildAirManualPrompts(state: AirSimulationState): void {
  const prompts: AirManualPrompt[] = [];

  for (const f of state.freighters) {
    if (f.awaitingAction === 'PARK') {
      prompts.push({
        id: `park-${f.id}`,
        kind: 'PARK_FLIGHT',
        targetId: f.id,
        label: `Park ${f.callsign}`,
        sublabel: 'Clear stand entry',
        x: f.x,
        y: f.y + 1.8,
        severity: 'info',
      });
    } else if (f.awaitingAction === 'PUSHBACK') {
      prompts.push({
        id: `pb-${f.id}`,
        kind: 'CLEAR_PUSHBACK',
        targetId: f.id,
        label: `Pushback ${f.callsign}`,
        sublabel: 'Release to taxiway',
        x: f.x,
        y: f.y - 1.8,
        severity: 'warn',
      });
    }
  }

  for (const l of state.loaders) {
    if (l.state === 'FAULTED') {
      prompts.push({
        id: `ldr-${l.id}`,
        kind: 'REPAIR_LOADER',
        targetId: l.id,
        label: `Repair ${l.label}`,
        sublabel: 'Hydraulic fault',
        x: l.x,
        y: l.y + 1.2,
        severity: 'critical',
      });
    }
  }

  for (const x of state.xrayTunnels) {
    if (x.state === 'FAULTED') {
      prompts.push({
        id: `xr-${x.id}`,
        kind: 'REPAIR_XRAY',
        targetId: x.id,
        label: `Repair ${x.label}`,
        sublabel: 'Scanner offline',
        x: x.x,
        y: x.y - 1.1,
        severity: 'critical',
      });
    } else if (x.state === 'ETD_ALARM') {
      prompts.push({
        id: `etd-${x.id}`,
        kind: 'CLEAR_ETD_HOLD',
        targetId: x.id,
        label: `Clear ETD`,
        sublabel: x.label,
        x: x.x,
        y: x.y - 1.1,
        severity: 'warn',
      });
    }
  }

  if (state.dlq.length > 0 && state.resilience.idempotentEdiRetryDlq && !state.chaos.customsEdiOutage) {
    prompts.push({
      id: 'dlq-retry',
      kind: 'RETRY_EAWB_DLQ',
      targetId: 'DLQ',
      label: `Retry e-AWB (${state.dlq.length})`,
      sublabel: 'Flush customs DLQ',
      x: 50,
      y: XRAY_CUSTOMS_Y,
      severity: 'warn',
    });
  }

  if (state.chaos.chillerOutage) {
    prompts.push({
      id: 'chiller-fix',
      kind: 'RESTORE_CHILLER',
      targetId: 'CHILLER',
      label: `Restore Chiller`,
      sublabel: `${state.coldRoomTempC.toFixed(1)}°C`,
      x: 10,
      y: ETV_NORTH_RACK_Y,
      severity: 'critical',
    });
  }

  if (state.chaos.fogGroundStop) {
    prompts.push({
      id: 'fog-clear',
      kind: 'CLEAR_FOG_HOLD',
      targetId: 'FOG',
      label: 'Clear Fog Hold',
      sublabel: 'Resume ATC speed',
      x: 30,
      y: TAXIWAY_Y,
      severity: 'warn',
    });
  }

  state.manualPrompts = prompts;
}

export function recomputeAirMetrics(state: AirSimulationState): AirMetricsSnapshot {
  const elapsedMin = Math.max(0.25, state.simSeconds / 60);
  const uldsPerHour = Math.round((state.uldsHandled / elapsedMin) * 60);
  const turnaroundSlaPct =
    state.flightsTurned > 0
      ? Math.round((state.flightsOnTime / state.flightsTurned) * 100)
      : 100;
  const avgScreeningDwellSec =
    state.screeningCompletedCount > 0
      ? Math.round(state.screeningDwellTotalSec / state.screeningCompletedCount)
      : 0;
  const coldChainSlaPct =
    state.coldChainSamples > 0
      ? Math.round((state.coldChainOkSamples / state.coldChainSamples) * 100)
      : 100;
  const avgTruckTurnSec =
    state.trucksCompleted > 0
      ? Math.round(state.truckTurnTotalSec / state.trucksCompleted)
      : 0;
  const etvCapSec = Math.max(1, state.simSeconds * state.etvs.length);
  const etvUtilizationPct = Math.min(100, Math.round((state.etvBusySec / etvCapSec) * 100));
  const etdHoldsPending = state.xrayTunnels.filter((x) => x.state === 'ETD_ALARM').length;
  const occupied = state.rackBayList.filter((b) => b.uld !== null).length;
  const baysOccupiedPct =
    state.rackBayList.length > 0
      ? Math.round((occupied / state.rackBayList.length) * 100)
      : 0;
  const activeAlarms =
    state.chaos.faultedLoaderIds.length +
    state.chaos.faultedXrayIds.length +
    etdHoldsPending +
    (state.chaos.chillerOutage ? 1 : 0) +
    (state.chaos.fogGroundStop ? 1 : 0) +
    (state.chaos.customsEdiOutage ? 1 : 0);

  const metrics: AirMetricsSnapshot = {
    uldsPerHour,
    uldsHandled: state.uldsHandled,
    tonnesHandled: Math.round(state.tonnesHandled * 10) / 10,
    flightsTurned: state.flightsTurned,
    flightsOnTime: state.flightsOnTime,
    turnaroundSlaPct,
    avgScreeningDwellSec,
    coldChainSlaPct,
    coldRoomTempC: Math.round(state.coldRoomTempC * 10) / 10,
    avgTruckTurnSec,
    trucksCompleted: state.trucksCompleted,
    etvUtilizationPct,
    dlqPending: state.dlq.length,
    etdHoldsPending,
    activeAlarms,
    baysOccupiedPct,
  };
  state.metrics = metrics;

  if (state.simSeconds - state.lastTelemetrySec >= 3) {
    state.lastTelemetrySec = state.simSeconds;
    state.telemetry.push({
      t: Math.round(state.simSeconds),
      uldsPerHour,
      turnaroundSlaPct,
      coldChainSlaPct,
      avgScreeningDwellSec,
      truckTurnSec: avgTruckTurnSec,
    });
    if (state.telemetry.length > 60) state.telemetry.shift();
  }
  return metrics;
}

export function stepAirSimulation(
  state: AirSimulationState,
  dt: number,
  options?: { skipMetrics?: boolean }
): void {
  const clamped = Math.min(0.1, Math.max(0, dt));
  state.simSeconds += clamped;
  state.tickCount++;

  const emit = (t: AirEventType, m: string, e?: string) => appendAirEvent(state, t, m, e);

  stepFaultTimersAndColdChain(state, clamped, emit);
  stepFreighters(state, clamped);
  stepLoadersAndDollyTrains(state, clamped);
  stepEtvsAndBup(state, clamped);
  stepXrayTunnels(state, clamped);
  stepForklifts(state, clamped);
  stepForwarderTrucks(state, clamped);

  if (!options?.skipMetrics) {
    recomputeAirMetrics(state);
    rebuildAirManualPrompts(state);
  }
}

export function executeAirManualAction(
  state: AirSimulationState,
  kind: AirManualActionKind,
  targetId: string
): boolean {
  const emit = (t: AirEventType, m: string, e?: string) => appendAirEvent(state, t, m, e);
  let ok = false;

  if (kind === 'PARK_FLIGHT') {
    const f = state.freighters.find((x) => x.id === targetId);
    if (f && f.awaitingAction === 'PARK') {
      f.awaitingAction = null;
      f.phase = 'PARKING';
      ok = true;
    }
  } else if (kind === 'CLEAR_PUSHBACK') {
    const f = state.freighters.find((x) => x.id === targetId);
    if (f && f.awaitingAction === 'PUSHBACK') {
      f.awaitingAction = null;
      f.phase = 'PUSHBACK';
      f.pushbackTimerSec = 0;
      ok = true;
    }
  } else if (kind === 'REPAIR_LOADER') {
    ok = repairLoader(state, targetId, emit);
  } else if (kind === 'REPAIR_XRAY') {
    ok = repairXray(state, targetId, emit);
  } else if (kind === 'CLEAR_ETD_HOLD') {
    ok = resolveEtdHold(state, targetId, emit);
  } else if (kind === 'RETRY_EAWB_DLQ') {
    ok = retryAirDlq(state, emit) > 0;
  } else if (kind === 'CLEAR_FOG_HOLD') {
    if (state.chaos.fogGroundStop) {
      toggleFogGroundStop(state, emit);
      ok = true;
    }
  } else if (kind === 'RESTORE_CHILLER') {
    if (state.chaos.chillerOutage) {
      toggleChillerOutage(state, emit);
      ok = true;
    }
  }

  if (ok) {
    state.manualActionsCount++;
    rebuildAirManualPrompts(state);
    recomputeAirMetrics(state);
  }
  return ok;
}

export function callNextFreighterNow(state: AirSimulationState): Freighter | null {
  state.manualActionsCount++;
  const f = spawnFreighter(state, undefined, false);
  if (f) {
    f.stdCutoffSec = state.simSeconds + 95;
  }
  recomputeAirMetrics(state);
  return f;
}

export function setAirSandboxMode(state: AirSimulationState, mode: AirSandboxMode): void {
  state.manualOperations = mode === 'MANUAL';
  rebuildAirManualPrompts(state);
}

export function setAirArrivalRate(state: AirSimulationState, rate: number): void {
  state.truckArrivalRatePerMin = Math.max(2, Math.min(20, rate));
}

export function setStandDispatchStrategy(
  state: AirSimulationState,
  strategy: StandDispatchStrategy
): void {
  state.cms.standDispatch = strategy;
  state.freighters.sort((a, b) => pickFreighterPriority(state, a, b));
  state.manualActionsCount++;
}

export function setBayAllocationStrategy(
  state: AirSimulationState,
  strategy: BayAllocationStrategy
): void {
  state.cms.bayAllocation = strategy;
  state.manualActionsCount++;
}

export function setScreeningPolicy(
  state: AirSimulationState,
  policy: ScreeningPolicy
): void {
  state.cms.screeningPolicy = policy;
  state.manualActionsCount++;
}

export function toggleAirResilience(
  state: AirSimulationState,
  key: keyof AirResilienceConfig
): void {
  state.resilience[key] = !state.resilience[key];
  state.manualActionsCount++;
}

export function setAllAirResilience(
  state: AirSimulationState,
  enabled: boolean
): void {
  state.resilience.dynamicGseEtvRebalance = enabled;
  state.resilience.idempotentEdiRetryDlq = enabled;
  state.resilience.tdasDockBackpressure = enabled;
  state.manualActionsCount++;
}

export function runAirBayOptimization(state: AirSimulationState) {
  const report = optimizeAirTerminalBays(state);
  state.manualActionsCount++;
  appendAirEvent(
    state,
    'ULD_OPTIMIZED',
    `Optimized bays: ${report.misplacedBefore}→${report.misplacedAfter} misplaced (${report.improvementPct}% better)`
  );
  recomputeAirMetrics(state);
  return report;
}

export function runAirHallScramble(state: AirSimulationState): number {
  const moved = scrambleAirHall(state);
  appendAirEvent(state, 'MANUAL_ACTION', `Scrambled ${moved} ULD bays for stress test`);
  recomputeAirMetrics(state);
  return moved;
}

export function runRetryAirDlq(state: AirSimulationState): number {
  state.manualActionsCount++;
  const n = retryAirDlq(state, (t, m, e) => appendAirEvent(state, t, m, e));
  recomputeAirMetrics(state);
  rebuildAirManualPrompts(state);
  return n;
}
