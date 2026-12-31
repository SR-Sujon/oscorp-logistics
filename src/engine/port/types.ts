export type PortLayoutId =
  | 'FEEDER_PORT'
  | 'DEEPWATER_HUB'
  | 'INTERMODAL_GATEWAY'
  | 'AUTOMATED_RMG';

export type ContainerSize = '20FT' | '40FT';

export type ContainerFlow = 'IMPORT' | 'EXPORT' | 'TRANSSHIP';

export type ContainerCargoType = 'DRY' | 'REEFER' | 'HAZMAT' | 'EMPTY';

export type CustomsStatus = 'PENDING' | 'CLEARED' | 'HOLD';

export interface Container {
  id: string;
  size: ContainerSize;
  teu: 1 | 2;
  flow: ContainerFlow;
  cargoType: ContainerCargoType;
  weightTons: number;
  customsStatus: CustomsStatus;
  vesselId?: string;
  departureDueSec: number;
  createdAtSec: number;
  reeferTempC: number;
  reeferAlarm: boolean;
  rehandleCount: number;
}

export type YardBlockKind =
  | 'IMPORT'
  | 'EXPORT'
  | 'REEFER'
  | 'HAZMAT'
  | 'RAIL_BUFFER';

export interface YardStack {
  id: string;
  code: string;
  blockId: string;
  blockKind: YardBlockKind;
  x: number;
  y: number;
  accessY: number;
  maxTiers: number;
  tiers: Container[];
  hasRehandleRisk?: boolean;
}

export interface YardBlock {
  id: string;
  label: string;
  kind: YardBlockKind;
  xStart: number;
  xEnd: number;
  yStart: number;
  yEnd: number;
  stackIds: string[];
  hasReeferPower: boolean;
}

export interface Berth {
  id: string;
  label: string;
  xStart: number;
  xEnd: number;
  y: number;
  vesselId: string | null;
  craneIds: string[];
}

export type VesselPhase =
  | 'APPROACHING'
  | 'DOCKING'
  | 'BERTHED'
  | 'UNDOCKING'
  | 'DEPARTING';

export interface Vessel {
  id: string;
  name: string;
  line: string;
  berthId: string;
  x: number;
  targetX: number;
  y: number;
  lengthCells: number;
  phase: VesselPhase;
  importManifest: Container[];
  exportTargetCount: number;
  exportLoadedCount: number;
  dischargeTotal: number;
  dischargedCount: number;
  arrivalSec: number;
  cutoffSec: number;
  awaitingAction?: 'BERTH' | 'DISPATCH' | null;
  dispatchTimerSec?: number;
  dockHoldSec?: number;
  undockHoldSec?: number;
  overdueWarned?: boolean;
}

export type StsCraneState =
  | 'IDLE'
  | 'DISCHARGING'
  | 'LOADING'
  | 'DUAL_CYCLING'
  | 'FAULTED'
  | 'WIND_PAUSED'
  | 'REPAIRING';

export interface StsCrane {
  id: string;
  label: string;
  berthId: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  trolleyY: number;
  state: StsCraneState;
  activeContainer?: Container | null;
  targetVesselId?: string;
  targetX?: number;
  cycleTimerSec: number;
  cycleTotalSec?: number;
  movesCompleted: number;
  faultRemainingSec: number;
}

export type YardCraneState = 'IDLE' | 'STACKING' | 'RETRIEVING' | 'REHANDLING';

export interface YardCrane {
  id: string;
  label: string;
  kind: 'RTG' | 'RMG';
  blockId: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  targetX?: number;
  targetStackY?: number;
  transferLaneY?: number;
  gantrySpeed?: number;
  trolleyOffsetY: number;
  state: YardCraneState;
  activeContainer?: Container | null;
  assignedTractorId?: string;
  timerSec: number;
  totalTimerSec?: number;
  movesCompleted: number;
  rehandlesCount: number;
}

export type LandsideCraneKind = 'RAIL_RMG' | 'REACH_STACKER';
export type LandsideCraneState = 'IDLE' | 'MOVING' | 'LOADING' | 'UNLOADING';

export interface LandsideCrane {
  id: string;
  label: string;
  kind: LandsideCraneKind;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  targetX: number;
  speed: number;
  trolleyY: number;
  fromY: number;
  toY: number;
  state: LandsideCraneState;
  activeContainer?: Container | null;
  assignedEntityId?: string;
  timerSec: number;
  totalTimerSec: number;
  movesCompleted: number;
}

export type YardTractorState =
  | 'IDLE'
  | 'TO_QUAY'
  | 'TO_YARD_PICKUP'
  | 'TO_YARD'
  | 'TO_RAIL'
  | 'WAITING_CRANE'
  | 'WAITING_YARD_CRANE'
  | 'WAITING_RAIL_CRANE';

export interface YardTractor {
  id: string;
  label: string;
  kind: 'ITV' | 'AGV';
  x: number;
  y: number;
  laneOffsetX?: number;
  laneOffsetY?: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  headingRad: number;
  renderHeadingRad?: number;
  waypoints: Array<{ x: number; y: number }>;
  speedCellsPerSec: number;
  state: YardTractorState;
  assignedBerthId?: string;
  carrying?: Container | null;
  pendingPickupContainer?: Container | null;
  taskKind?: 'IMPORT_HAUL' | 'EXPORT_HAUL' | 'RAIL_HAUL';
  targetStackId?: string;
  targetCraneId?: string;
  tripsCompleted: number;
  busySec: number;
  waitSec?: number;
  dwellTimerSec?: number;
  dwellTotalSec?: number;
  trail: Array<{ x: number; y: number }>;
}

export interface GateLane {
  id: string;
  label: string;
  x: number;
  y: number;
  direction: 'IN' | 'OUT';
  activeTruckId: string | null;
}

export type DrayageTruckPhase = 'GATE_IN' | 'YARD_TRANSFER' | 'GATE_OUT';

export interface DrayageTruck {
  id: string;
  label: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  headingRad: number;
  renderHeadingRad?: number;
  waypoints: Array<{ x: number; y: number }>;
  laneId: string;
  flow: 'PICKUP_IMPORT' | 'DROP_EXPORT';
  phase: DrayageTruckPhase;
  container?: Container | null;
  targetStackId?: string;
  arrivedAtSec: number;
  dwellTimerSec: number;
  transferStarted?: boolean;
  pendingImportContainer?: Container | null;
  customsBlocked?: boolean;
  blockedContainerId?: string;
}

export type RailPhase = 'ARRIVING' | 'LOADING' | 'DEPARTING';

export interface RailTrain {
  id: string;
  label: string;
  x: number;
  y: number;
  targetX: number;
  phase: RailPhase;
  capacityTeu: number;
  loadedTeu: number;
  dwellTimerSec: number;
}

export type StackingStrategy = 'NEAREST' | 'SEGREGATED' | 'DEPARTURE_AWARE';

export type CraneDispatchStrategy =
  | 'FIFO_BERTH'
  | 'SHORTEST_TURNAROUND'
  | 'DUAL_CYCLING';

export type TractorPoolingMode = 'DEDICATED' | 'POOLED';

export type PortScenarioId = 'BASELINE' | 'PEAK_SEASON' | 'TYPHOON_DRILL';

export type PortSandboxMode = 'AUTOPILOT' | 'MANUAL';

export interface PortTosConfig {
  stackingStrategy: StackingStrategy;
  craneDispatch: CraneDispatchStrategy;
  tractorPooling: TractorPoolingMode;
}

export interface PortChaosConfig {
  highWindActive: boolean;
  customsEdiOutage: boolean;
  reeferPowerOutage: boolean;
  drayageSurgeActive: boolean;
  faultedCraneIds: string[];
}

export interface PortResilienceConfig {
  dynamicCraneRebalance: boolean;
  idempotentEdiRetryDlq: boolean;
  tasAppointmentBackpressure: boolean;
}

export type PortDlqReason =
  | 'CUSTOMS_EDI_TIMEOUT'
  | 'REEFER_TEMP_BREACH'
  | 'GATE_SLOT_OVERFLOW';

export interface PortDlqEntry {
  id: string;
  simSec: number;
  containerId: string;
  reason: PortDlqReason;
  retries: number;
  status: 'PENDING' | 'RECOVERED';
}

export type PortIncidentKind =
  | 'CRANE_FAULT'
  | 'CUSTOMS_EDI'
  | 'REEFER_POWER'
  | 'HIGH_WIND';

export interface PortIncident {
  id: string;
  kind: PortIncidentKind;
  status: 'ACTIVE' | 'RESOLVING';
  title: string;
  actionBadge: string;
  resolvingBadge: string;
  targetId: string;
  x: number;
  y: number;
  cooldownSec: number;
  remainingSec: number;
}

export type PortManualActionKind =
  | 'BERTH_VESSEL'
  | 'DISPATCH_VESSEL'
  | 'REPAIR_CRANE'
  | 'RESTORE_EDI'
  | 'RESTORE_REEFER'
  | 'CLEAR_WIND'
  | 'GROOM_STACK';

export interface PortManualPrompt {
  id: string;
  kind: PortManualActionKind;
  targetId: string;
  label: string;
  badgeText: string;
  x: number;
  y: number;
  severity: 'sky' | 'amber' | 'emerald' | 'rose' | 'indigo';
  resolving?: boolean;
  statusOnly?: boolean;
  progressPct?: number;
}

export interface PortMissionRules {
  allowChaosTab: boolean;
  arrivalRateLocked: boolean;
  minArrivalRate: number;
  maxArrivalRate: number;
  allowYardGrooming: boolean;
  maxGroomingsPerShift: number;
  allowCallVessel: boolean;
  allowedStacking: StackingStrategy[];
  allowedCraneDispatch: CraneDispatchStrategy[];
  allowedPooling: TractorPoolingMode[];
  allowedGuardrails: Array<keyof PortResilienceConfig>;
  allowManualFaultInjection: boolean;
  allowRetryDlq: boolean;
}

export interface YardGroomReport {
  reorderedStacks: number;
  buriedBefore: number;
  buriedAfter: number;
  estimatedRehandleSavingsPct: number;
  executedAtSec: number;
}

export interface PortVisualOverlays {
  stackHeatmap: boolean;
  rehandleRisk: boolean;
  itvTrails: boolean;
  reeferCustoms: boolean;
}

export type PortSelectedEntity =
  | { kind: 'STACK'; id: string }
  | { kind: 'VESSEL'; id: string }
  | { kind: 'CRANE'; id: string }
  | { kind: 'TRACTOR'; id: string }
  | null;

export interface PortTelemetryPoint {
  simSec: number;
  gmph: number;
  berthSlaPct: number;
  rehandleRatePct: number;
  avgTruckTurnSec: number;
  activeExceptions: number;
}

export type PortEventType =
  | 'VESSEL_ARRIVED'
  | 'VESSEL_BERTHED'
  | 'VESSEL_DEPARTED'
  | 'CONTAINER_DISCHARGED'
  | 'CONTAINER_LOADED'
  | 'DUAL_CYCLE'
  | 'CONTAINER_REHANDLED'
  | 'TRUCK_GATE_IN'
  | 'TRUCK_GATE_OUT'
  | 'RAIL_LOADED'
  | 'YARD_GROOMED'
  | 'CHAOS_INJECTED'
  | 'DLQ_RETRY'
  | 'DLQ_RECOVERED'
  | 'INCIDENT_TRIGGERED'
  | 'INCIDENT_RESOLVING'
  | 'INCIDENT_RESOLVED'
  | 'BACKPRESSURE_THROTTLE'
  | 'SCENARIO_LOADED'
  | 'MISSION_EVENT';

export interface PortEvent {
  id: string;
  simSec: number;
  type: PortEventType;
  message: string;
  entityId?: string;
}

export interface PortMetricsSnapshot {
  gmph: number;
  grossMoves: number;
  teuHandled: number;
  dualCyclesCompleted: number;
  berthSlaPct: number;
  vesselsTurned: number;
  vesselsOnTime: number;
  rehandleRatePct: number;
  totalRehandles: number;
  buriedUrgentCount: number;
  avgTruckTurnSec: number;
  trucksServed: number;
  activeGateTrucks: number;
  yardUtilizationPct: number;
  reeferCompliancePct: number;
  craneUtilizationPct: number;
  activeExceptions: number;
  dlqPending: number;
  dlqRecovered: number;
  backpressureActive: boolean;
  railTeuLoaded: number;
  pendingManualActions: number;
}

export interface PortLayoutMeta {
  id: PortLayoutId;
  name: string;
  subtitle: string;
  capacityHint: string;
  hasRail: boolean;
}

export interface PortSimulationState {
  tick: number;
  simSeconds: number;
  rngSeed: number;
  rngState: number;
  layoutId: PortLayoutId;
  width: number;
  height: number;
  hasRail: boolean;
  missionId: number | null;
  missionRules: PortMissionRules | null;
  activeScenario: PortScenarioId;
  manualOperations: boolean;
  truckArrivalRatePerMin: number;
  truckSpawnAccumulator: number;
  nextVesselSeq: number;
  nextContainerSeq: number;
  nextTruckSeq: number;
  nextEventSeq: number;
  nextDlqSeq: number;
  nextIncidentSeq: number;
  berths: Berth[];
  vessels: Vessel[];
  stsCranes: StsCrane[];
  yardBlocks: YardBlock[];
  yardStacks: Record<string, YardStack>;
  yardStackList: YardStack[];
  yardCranes: YardCrane[];
  landsideCranes: LandsideCrane[];
  tractors: YardTractor[];
  verticalAvenues: number[];
  gateLanes: GateLane[];
  trucks: DrayageTruck[];
  railTrain: RailTrain | null;
  railTimerSec: number;
  ediHub: { x: number; y: number; width: number; height: number };
  tos: PortTosConfig;
  chaos: PortChaosConfig;
  resilience: PortResilienceConfig;
  dlq: PortDlqEntry[];
  incidents: PortIncident[];
  manualPrompts: PortManualPrompt[];
  groomingsUsed: number;
  isYardGroomed: boolean;
  lastGroomReport: YardGroomReport | null;
  grossMoves: number;
  teuHandled: number;
  dualCyclesCompleted: number;
  totalRehandles: number;
  vesselsTurned: number;
  vesselsOnTime: number;
  trucksServed: number;
  truckTurnTimesSec: number[];
  reeferChecksTotal: number;
  reeferChecksMet: number;
  railTeuLoaded: number;
  cranesRepairedCount: number;
  incidentsResolvedCount: number;
  manualActionsCount: number;
  ediRetryAccumulatorSec: number;
  telemetry: PortTelemetryPoint[];
  telemetryAccumulatorSec: number;
  events: PortEvent[];
  metrics: PortMetricsSnapshot;
  vesselSpawnCooldownSec: number;
}
