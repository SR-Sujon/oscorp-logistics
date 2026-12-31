export type AirLayoutId =
  | 'REGIONAL_EXPRESS'
  | 'INTL_GATEWAY'
  | 'PHARMA_COLD_HUB'
  | 'MEGA_EXPRESS_HUB';

export interface AirLayoutMeta {
  id: AirLayoutId;
  name: string;
  subtitle: string;
  capacityHint: string;
  coldFocus: boolean;
}

export type UldType = 'PMC' | 'AKE' | 'RKN' | 'DGR' | 'VAL';
export type UldFlow = 'IMPORT' | 'EXPORT' | 'TRANSIT';
export type SecurityStatus = 'UNSCREENED' | 'SPX' | 'ETD_HOLD';
export type CustomsStatus = 'PENDING' | 'CLEARED' | 'HOLD';

export interface Uld {
  id: string;
  awbId: string;
  type: UldType;
  flow: UldFlow;
  weightKg: number;
  deck: 'MAIN' | 'LOWER';
  securityStatus: SecurityStatus;
  customsStatus: CustomsStatus;
  flightId?: string;
  cutoffSec: number;
  createdAtSec: number;
  tempC: number;
  tempAlarm: boolean;
  knownConsignor: boolean;
  dwellStartSec: number;
}

export interface AwbPallet {
  id: string;
  awbId: string;
  flow: 'IMPORT' | 'EXPORT';
  uldType: UldType;
  weightKg: number;
  securityStatus: SecurityStatus;
  customsStatus: CustomsStatus;
  tempC: number;
  tempAlarm: boolean;
  knownConsignor: boolean;
  cutoffSec: number;
  createdAtSec: number;
  targetFlightId?: string;
  screeningStartSec?: number;
}

export interface ApronStand {
  id: string;
  label: string;
  xStart: number;
  xEnd: number;
  xCenter: number;
  y: number;
  freighterId: string | null;
  mdlId: string;
  ldlId: string;
}

export type FreighterPhase =
  | 'TAXIING_IN'
  | 'PARKING'
  | 'ON_STAND'
  | 'PUSHBACK'
  | 'TAXIING_OUT';

export type FreighterModel = 'B737-800BCF' | 'B767-300F' | 'B777F' | 'B747-8F';

export interface Freighter {
  id: string;
  callsign: string;
  airline: string;
  model: FreighterModel;
  standId: string;
  x: number;
  targetX: number;
  y: number;
  wingspanCells: number;
  lengthCells: number;
  phase: FreighterPhase;
  arrivalStage?: 'LANDING' | 'UTURN' | 'RETURN_WEST';
  headingRad: number;
  renderHeadingRad?: number;
  turnProgress?: number;
  altitude?: number;
  touchdownSmokeSec?: number;
  importMainManifest: Uld[];
  importLowerManifest: Uld[];
  exportMainTarget: number;
  exportLowerTarget: number;
  exportLoadedCount: number;
  unloadedCount: number;
  totalImportCount: number;
  arrivalSec: number;
  stdCutoffSec: number;
  awaitingAction?: 'PARK' | 'PUSHBACK' | null;
  pushbackTimerSec?: number;
  takeoffHoldSec?: number;
  overdueWarned?: boolean;
}

export type AircraftLoaderState =
  | 'IDLE'
  | 'UNLOADING'
  | 'LOADING'
  | 'FAULTED'
  | 'WEATHER_PAUSED'
  | 'REPAIRING';

export interface AircraftLoader {
  id: string;
  label: string;
  kind: 'MDL' | 'LDL';
  standId: string;
  x: number;
  y: number;
  state: AircraftLoaderState;
  activeUld?: Uld | null;
  targetFreighterId?: string;
  cycleTimerSec: number;
  cycleTotalSec: number;
  movesCompleted: number;
  faultRemainingSec: number;
}

export type DollyTrainState =
  | 'IDLE'
  | 'TO_LOADER'
  | 'WAITING_LOADER'
  | 'TO_DECK'
  | 'WAITING_DECK'
  | 'TO_EXPORT_DECK';

export type GseVehicleKind = 'TUG_DOLLY' | 'HEAVY_TRANSPORTER';

export interface DollyTrain {
  id: string;
  label: string;
  vehicleKind?: GseVehicleKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  headingRad: number;
  renderHeadingRad?: number;
  waypoints: Array<{ x: number; y: number }>;
  speedCellsPerSec: number;
  state: DollyTrainState;
  dedicatedLoaderId?: string;
  assignedStandId?: string;
  carrying: Uld[];
  maxCapacity: number;
  taskKind?: 'IMPORT_RUN' | 'EXPORT_RUN';
  targetLoaderId?: string;
  tripsCompleted: number;
  busySec: number;
  waitSec: number;
  trail: Array<{ x: number; y: number }>;
}

export type RackZoneKind =
  | 'GENERAL'
  | 'PHARMA_COLD'
  | 'DGR_VAULT'
  | 'EXPORT_STAGE';

export interface UldRackBay {
  id: string;
  code: string;
  zone: RackZoneKind;
  row: 'NORTH' | 'SOUTH';
  x: number;
  y: number;
  accessY: number;
  uld: Uld | null;
  isColdPowered: boolean;
  tempC: number;
}

export type EtvShuttleState = 'IDLE' | 'MOVING' | 'STORING' | 'RETRIEVING';

export interface EtvShuttle {
  id: string;
  label: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  targetX: number;
  speed: number;
  state: EtvShuttleState;
  activeUld: Uld | null;
  targetBayId?: string;
  targetDest?: 'DECK' | 'BUP' | 'BAY';
  targetBupId?: string;
  timerSec: number;
  totalTimerSec: number;
  movesCompleted: number;
}

export interface BupStation {
  id: string;
  label: string;
  kind: 'BREAKDOWN' | 'BUILDUP';
  x: number;
  y: number;
  activeUld: Uld | null;
  palletBuffer: AwbPallet[];
  progressSec: number;
  totalSec: number;
  processedCount: number;
}

export type XRayTunnelState =
  | 'IDLE'
  | 'SCANNING'
  | 'ETD_ALARM'
  | 'FAULTED'
  | 'REPAIRING';

export interface XRayTunnel {
  id: string;
  label: string;
  x: number;
  y: number;
  state: XRayTunnelState;
  activePallet: AwbPallet | null;
  queue: AwbPallet[];
  timerSec: number;
  totalSec: number;
  scannedCount: number;
  alarmsTriggered: number;
  faultRemainingSec: number;
}

export type HallForkliftState = 'IDLE' | 'TO_BUP' | 'TO_XRAY' | 'TO_DOCK';

export interface HallForklift {
  id: string;
  label: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  headingRad: number;
  renderHeadingRad?: number;
  waypoints?: Array<{ x: number; y: number }>;
  state: HallForkliftState;
  carrying: AwbPallet | null;
  targetId?: string;
  taskFlow?: 'LOAD_TRUCK' | 'UNLOAD_TRUCK';
  speed: number;
}

export interface LandsideDock {
  id: string;
  label: string;
  x: number;
  y: number;
  activeTruckId: string | null;
  stagedImports: AwbPallet[];
  stagedExports: AwbPallet[];
}

export type ForwarderTruckKind = 'BOX_TRUCK' | 'REEFER_SEMI';
export type ForwarderTruckPhase =
  | 'GATE_IN'
  | 'DOCKING'
  | 'TRANSFERRING'
  | 'GATE_OUT';

export interface ForwarderTruck {
  id: string;
  label: string;
  kind: ForwarderTruckKind;
  flow: 'PICKUP_IMPORT' | 'DROP_EXPORT';
  phase: ForwarderTruckPhase;
  dockId: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  headingRad: number;
  renderHeadingRad?: number;
  waypoints: Array<{ x: number; y: number }>;
  pallets: AwbPallet[];
  arrivedAtSec: number;
  dwellTimerSec: number;
  customsBlocked?: boolean;
  transferCompleted?: boolean;
}

export type StandDispatchStrategy =
  | 'FIFO'
  | 'EARLIEST_STD'
  | 'PRIORITY_CARGO';

export type BayAllocationStrategy =
  | 'NEAREST'
  | 'ZONE_SEGREGATED'
  | 'FLIGHT_WAVE';

export type ScreeningPolicy =
  | 'STANDARD'
  | 'SPX_FAST_TRACK'
  | 'LOAD_BALANCED';

export interface AirCmsConfig {
  standDispatch: StandDispatchStrategy;
  bayAllocation: BayAllocationStrategy;
  screeningPolicy: ScreeningPolicy;
}

export interface AirChaosConfig {
  fogGroundStop: boolean;
  xrayAlarmSpike: boolean;
  customsEdiOutage: boolean;
  chillerOutage: boolean;
  expressSurge: boolean;
  faultedLoaderIds: string[];
  faultedXrayIds: string[];
}

export interface AirResilienceConfig {
  dynamicGseEtvRebalance: boolean;
  idempotentEdiRetryDlq: boolean;
  tdasDockBackpressure: boolean;
}

export type AirScenarioId =
  | 'BASELINE'
  | 'EXPRESS_WAVE'
  | 'FOG_PHARMA_DRILL';

export type AirSandboxMode = 'AUTOPILOT' | 'MANUAL';

export type AirEventType =
  | 'SCENARIO_LOADED'
  | 'FLIGHT_ARRIVED'
  | 'FLIGHT_PARKED'
  | 'FLIGHT_DEPARTED'
  | 'ULD_UNLOADED'
  | 'ULD_LOADED'
  | 'ULD_STORED'
  | 'ULD_OPTIMIZED'
  | 'BUP_COMPLETED'
  | 'XRAY_CLEARED'
  | 'ETD_ALARM'
  | 'ETD_RESOLVED'
  | 'TRUCK_COMPLETED'
  | 'CUSTOMS_CLEARED'
  | 'DLQ_QUEUED'
  | 'DLQ_RETRIED'
  | 'FAULT_TRIGGERED'
  | 'FAULT_RESOLVED'
  | 'CHILLER_ALERT'
  | 'MANUAL_ACTION';

export interface AirEvent {
  id: number;
  simSeconds: number;
  type: AirEventType;
  message: string;
  entityId?: string;
}

export interface AirDlqEntry {
  id: string;
  awbId: string;
  reason: string;
  flow: 'IMPORT' | 'EXPORT';
  queuedAtSec: number;
  targetTruckId?: string;
  palletId?: string;
  uldId?: string;
}

export interface AirTelemetryPoint {
  t: number;
  uldsPerHour: number;
  turnaroundSlaPct: number;
  coldChainSlaPct: number;
  avgScreeningDwellSec: number;
  truckTurnSec: number;
}

export interface AirMetricsSnapshot {
  uldsPerHour: number;
  uldsHandled: number;
  tonnesHandled: number;
  flightsTurned: number;
  flightsOnTime: number;
  turnaroundSlaPct: number;
  avgScreeningDwellSec: number;
  coldChainSlaPct: number;
  coldRoomTempC: number;
  avgTruckTurnSec: number;
  trucksCompleted: number;
  etvUtilizationPct: number;
  dlqPending: number;
  etdHoldsPending: number;
  activeAlarms: number;
  baysOccupiedPct: number;
}

export interface AirOptimizationReport {
  misplacedBefore: number;
  misplacedAfter: number;
  coldRisksFixed: number;
  improvementPct: number;
  simSeconds: number;
}

export type AirManualActionKind =
  | 'PARK_FLIGHT'
  | 'CLEAR_PUSHBACK'
  | 'REPAIR_LOADER'
  | 'REPAIR_XRAY'
  | 'CLEAR_ETD_HOLD'
  | 'RETRY_EAWB_DLQ'
  | 'CLEAR_FOG_HOLD'
  | 'RESTORE_CHILLER';

export interface AirManualPrompt {
  id: string;
  kind: AirManualActionKind;
  targetId: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  severity: 'info' | 'warn' | 'critical';
}

export interface AirMissionRules {
  allowChaosTab: boolean;
  arrivalRateLocked: boolean;
  minArrivalRate: number;
  maxArrivalRate: number;
  allowBayOptimization: boolean;
  maxOptimizationsPerShift: number;
  allowCallFlight: boolean;
  allowedStandDispatch: StandDispatchStrategy[];
  allowedBayAllocation: BayAllocationStrategy[];
  allowedScreeningPolicy: ScreeningPolicy[];
  allowedGuardrails: Array<keyof AirResilienceConfig>;
  allowManualFaultInjection: boolean;
  allowRetryDlq: boolean;
}

export interface AirVisualOverlays {
  gseLanes: boolean;
  coldChainHeatmap: boolean;
  securityStatus: boolean;
  flowVectors: boolean;
}

export type AirSelectedEntity =
  | { kind: 'FREIGHTER'; id: string }
  | { kind: 'LOADER'; id: string }
  | { kind: 'BAY'; id: string }
  | { kind: 'ETV'; id: string }
  | { kind: 'XRAY'; id: string }
  | { kind: 'DOCK'; id: string }
  | { kind: 'DOLLY'; id: string }
  | { kind: 'FORKLIFT'; id: string }
  | { kind: 'TRUCK'; id: string }
  | null;

export interface AirSimulationState {
  layoutId: AirLayoutId;
  activeScenario: AirScenarioId;
  seed: number;
  rngState: number;
  simSeconds: number;
  tickCount: number;
  rackRevision: number;
  manualOperations: boolean;
  truckArrivalRatePerMin: number;
  nextFlightSpawnSec: number;
  nextTruckSpawnSec: number;
  seqCounter: number;
  eventSeq: number;

  cms: AirCmsConfig;
  chaos: AirChaosConfig;
  resilience: AirResilienceConfig;
  missionRules: AirMissionRules | null;

  stands: ApronStand[];
  freighters: Freighter[];
  loaders: AircraftLoader[];
  dollyTrains: DollyTrain[];
  rackBays: Record<string, UldRackBay>;
  rackBayList: UldRackBay[];
  etvs: EtvShuttle[];
  bupStations: BupStation[];
  xrayTunnels: XRayTunnel[];
  forklifts: HallForklift[];
  docks: LandsideDock[];
  trucks: ForwarderTruck[];
  transferDeckQueue: Uld[];
  exportDeckQueue: Uld[];

  coldRoomTempC: number;
  coldChainSamples: number;
  coldChainOkSamples: number;

  uldsHandled: number;
  tonnesHandled: number;
  flightsTurned: number;
  flightsOnTime: number;
  trucksCompleted: number;
  truckTurnTotalSec: number;
  screeningDwellTotalSec: number;
  screeningCompletedCount: number;
  spxFastTrackedCount: number;
  etvBusySec: number;
  optimizationsUsed: number;
  lastOptimizationReport: AirOptimizationReport | null;
  incidentsResolvedCount: number;
  manualActionsCount: number;

  dlq: AirDlqEntry[];
  events: AirEvent[];
  telemetry: AirTelemetryPoint[];
  lastTelemetrySec: number;
  metrics: AirMetricsSnapshot;
  manualPrompts: AirManualPrompt[];
}
