export interface Point {
  x: number;
  y: number;
}

export type CellType =
  | 'FLOOR'
  | 'AISLE'
  | 'RACK'
  | 'INBOUND_DOCK'
  | 'PUTAWAY'
  | 'PACK_STATION'
  | 'OUTBOUND_DOCK'
  | 'IT_HUB'
  | 'TRUCK_YARD'
  | 'WALL'
  | 'BLOCKED';

export interface StagingSlot {
  id: string;
  label: string;
  x: number;
  y: number;
  units: number;
  capacity: number;
  sku?: string;
}

export interface NetworkHubNode {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  status: 'ONLINE' | 'OUTAGE' | 'RESOLVING';
}

export type ZoneId =
  | 'INBOUND'
  | 'ZONE_A'
  | 'ZONE_B'
  | 'ZONE_C'
  | 'PACK'
  | 'OUTBOUND';

export type StorageZone = 'ZONE_A' | 'ZONE_B' | 'ZONE_C';

export type AbcClass = 'A' | 'B' | 'C';

export type LayoutId =
  | 'CLASSIC'
  | 'NARROW_AISLE'
  | 'SPLIT_WING'
  | 'CROSS_DOCK'
  | 'MEGA_HUB';

export type PickingStrategy = 'SINGLE' | 'BATCH' | 'WAVE' | 'ZONE';

export type AllocationStrategy = 'FIFO' | 'FEFO' | 'NEAREST';

export type RoutingAlgorithm = 'ASTAR' | 'CONGESTION_ASTAR' | 'SSHAPE';

export type ScenarioId = 'BASELINE' | 'BLACK_FRIDAY' | 'CHAOS_DRILL';

export interface GridCell {
  x: number;
  y: number;
  type: CellType;
  zone: ZoneId;
  rackId?: string;
  packStationId?: string;
  dockId?: string;
}

export interface LotBatch {
  lotId: string;
  expiryDay: number;
  receivedTick: number;
  quantity: number;
}

export interface SkuDefinition {
  sku: string;
  name: string;
  category: string;
  abcClass: AbcClass;
  velocityWeight: number;
  unitWeightKg: number;
}

export interface RackBin {
  id: string;
  code: string;
  x: number;
  y: number;
  accessPoint: Point;
  zone: ZoneId;
  sku: string;
  capacity: number;
  lots: LotBatch[];
  totalQty: number;
  needsRestock?: boolean;
  restockInProgress?: boolean;
}

export type OrderPriority = 'EXPRESS' | 'STANDARD';

export type OrderStatus =
  | 'QUEUED'
  | 'ASSIGNED'
  | 'PICKING'
  | 'PACKING'
  | 'STAGED'
  | 'SHIPPED';

export interface OrderLine {
  sku: string;
  qty: number;
  pickedQty: number;
}

export interface Order {
  id: string;
  priority: OrderPriority;
  status: OrderStatus;
  lines: OrderLine[];
  createdAtSec: number;
  slaDueSec: number;
  assignedWorkerId?: string;
  packStationId?: string;
  dockId?: string;
  completedAtSec?: number;
  travelDistanceCells: number;
  pendingZoneCount: number;
}

export interface PickStop {
  orderId: string;
  binId: string;
  sku: string;
  qty: number;
  accessPoint: Point;
  binPoint: Point;
  reallocated?: boolean;
}

export interface ZonePickTask {
  id: string;
  orderId: string;
  zone: StorageZone;
  stops: PickStop[];
}

export type WorkerKind =
  | 'PICKER'
  | 'AMR'
  | 'PALLET_JACK'
  | 'FORKLIFT'
  | 'DOCK_LOADER';

export type WorkerState =
  | 'IDLE'
  | 'TRAVELING_TO_PICK'
  | 'PICKING'
  | 'TRAVELING_TO_PACK'
  | 'PACKING'
  | 'TRAVELING_TO_RECEIVING'
  | 'RECEIVING'
  | 'STAGING_PALLET'
  | 'TRAVELING_TO_STAGING'
  | 'PUTAWAY_TRAVEL'
  | 'RESTOCKING'
  | 'TRAVELING_TO_CONVEYOR'
  | 'PICKING_PARCEL'
  | 'LOADING_TRAVEL'
  | 'LOADING_TRUCK'
  | 'RETURNING'
  | 'BLOCKED';

export interface ReceivingTask {
  id: string;
  dockId: string;
  dockPoint: Point;
  stagingSlotId: string;
  stagingPoint: Point;
  units: number;
}

export interface PutawayTask {
  id: string;
  binId: string;
  binAccessPoint: Point;
  stagingSlotId: string | null;
  stagingPoint: Point;
  units: number;
}

export interface OutboundLoadTask {
  id: string;
  orderId: string;
  dockId: string;
  pickupPoint: Point;
  dockApronPoint: Point;
}

export interface ConveyorParcel {
  id: string;
  orderId: string;
  packStationId: string;
  dockId: string;
  priority: OrderPriority;
  waypoints: Point[];
  progress: number;
  durationSec: number;
  x: number;
  y: number;
}

export interface Worker {
  id: string;
  label: string;
  kind: WorkerKind;
  assignedZone: StorageZone;
  x: number;
  y: number;
  headingRad?: number;
  laneOffsetX?: number;
  laneOffsetY?: number;
  homePoint: Point;
  speedCellsPerSec: number;
  state: WorkerState;
  path: Point[];
  pathIndex: number;
  pickQueue: PickStop[];
  activeOrderIds: string[];
  targetPackStationId?: string;
  dwellTimerSec: number;
  currentOrderTravelCells: number;
  totalDistanceCells: number;
  unitsPicked: number;
  busySec: number;
  carryingPallet?: boolean;
  activeReceivingTask?: ReceivingTask | null;
  activePutawayTask?: PutawayTask | null;
  activeOutboundTask?: OutboundLoadTask | null;
  palletsMoved?: number;
}

export interface PackStation {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  accessPoint: Point;
  queueOrderIds: string[];
  activeOrderId?: string;
  packTimerSec: number;
  packDurationSec: number;
  ordersPacked: number;
  jammed?: boolean;
  printerError?: boolean;
}

export interface InboundDock {
  id: string;
  label: string;
  x: number;
  yStart: number;
  yEnd: number;
  trucksReceived: number;
  unitsReceived: number;
}

export interface OutboundDock {
  id: string;
  label: string;
  carrier: string;
  priority: OrderPriority | 'FREIGHT';
  x: number;
  yStart: number;
  yEnd: number;
  shippedCount: number;
  stagedOrderIds: string[];
  stagingCapacity: number;
  delayed: boolean;
}

export type SandboxOperationMode = 'AUTOPILOT' | 'MANUAL';

export type TruckDirection = 'INBOUND' | 'OUTBOUND';

export type TruckVehicleType =
  | 'SUPPLY_SEMI'
  | 'EXPRESS_VAN'
  | 'GROUND_BOX'
  | 'FREIGHT_SEMI';

export type TruckPhase = 'ARRIVING' | 'DOCKED' | 'DEPARTING';

export interface DeliveryTruck {
  id: string;
  label: string;
  direction: TruckDirection;
  vehicleType: TruckVehicleType;
  dockId: string;
  x: number;
  y: number;
  dockX: number;
  spawnX: number;
  phase: TruckPhase;
  cargoCount: number;
  cargoCapacity: number;
  dwellTimerSec: number;
  maxDwellSec: number;
  delayed: boolean;
  awaitingAction?: 'UNLOAD' | 'DISPATCH' | null;
  dispatchReason?: 'FULL' | 'SLA_CUTOFF' | null;
  loadedOrderIds?: string[];
  dispatchingTimerSec?: number;
}

export type ManualActionKind =
  | 'RESTOCK_BIN'
  | 'UNLOAD_TRUCK'
  | 'DISPATCH_TRUCK'
  | 'CLEAR_PACK_JAM'
  | 'CLEAR_HAZARD'
  | 'RESOLVE_INCIDENT';

export type IncidentKind =
  | 'PRINT_ERROR'
  | 'NETWORK_OUTAGE'
  | 'PACK_JAM'
  | 'SCANNER_FAULT'
  | 'AISLE_HAZARD';

export type IncidentStatus = 'ACTIVE' | 'RESOLVING';

export interface ActiveIncident {
  id: string;
  kind: IncidentKind;
  status: IncidentStatus;
  title: string;
  actionBadge: string;
  resolvingBadge: string;
  targetId: string;
  x: number;
  y: number;
  cooldownSec: number;
  remainingSec: number;
  autoTriggerDelaySec?: number;
}

export interface ManualActionPrompt {
  id: string;
  kind: ManualActionKind;
  targetId: string;
  label: string;
  badgeText: string;
  x: number;
  y: number;
  severity: 'indigo' | 'amber' | 'emerald' | 'rose';
  resolving?: boolean;
  statusOnly?: boolean;
  progressPct?: number;
}

export interface WmsConfig {
  pickingStrategy: PickingStrategy;
  allocationStrategy: AllocationStrategy;
  routingAlgorithm: RoutingAlgorithm;
  batchSize: number;
  waveIntervalSec: number;
  waveCountdownSec: number;
}

export interface ChaosConfig {
  scannerLatencyMs: number;
  ghostStockRate: number;
  delayedDockIds: string[];
  flashSaleActive: boolean;
  blockedCells: Point[];
}

export interface ResilienceConfig {
  waveBackpressure: boolean;
  dynamicRerouting: boolean;
  idempotentRetryDlq: boolean;
}

export interface MissionControlRules {
  allowChaosTab: boolean;
  orderRateLocked: boolean;
  minOrderRate: number;
  maxOrderRate: number;
  allowAutoReslot: boolean;
  maxReslotsPerShift: number;
  allowSupplyDispatch: boolean;
  maxSupplyDispatchesPerShift: number;
  allowedPicking: PickingStrategy[];
  allowedAllocation: AllocationStrategy[];
  allowedRouting: RoutingAlgorithm[];
  allowedGuardrails: Array<keyof ResilienceConfig>;
  allowManualFaultInjection: boolean;
  allowClearDockDelay: boolean;
  allowRetryDlq: boolean;
  maxManualRestocksPerShift: number;
}

export type DlqReason =
  | 'SHORT_PICK_GHOST_STOCK'
  | 'SCANNER_TIMEOUT'
  | 'DOCK_BACKPRESSURE';

export type DlqStatus = 'PENDING' | 'RECOVERED';

export interface DlqEntry {
  id: string;
  simSec: number;
  orderId: string;
  sku: string;
  binCode: string;
  reason: DlqReason;
  retries: number;
  status: DlqStatus;
}

export interface TelemetryPoint {
  simSec: number;
  uph: number;
  slaPct: number;
  cycleTimeSec: number;
  activeExceptions: number;
}

export interface ReslotReport {
  movedBins: number;
  beforeAvgDistM: number;
  afterAvgDistM: number;
  estimatedSavingsPct: number;
  executedAtSec: number;
}

export interface VisualOverlays {
  heatmap: boolean;
  abcSlotting: boolean;
  pathTrails: boolean;
  conveyors?: boolean;
}

export type SelectedEntity =
  | { kind: 'BIN'; id: string }
  | { kind: 'WORKER'; id: string }
  | null;

export interface MetricsSnapshot {
  uph: number;
  avgCycleTimeSec: number;
  p95CycleTimeSec: number;
  slaCompliancePct: number;
  avgTravelDistanceM: number;
  fleetUtilizationPct: number;
  activeWorkers: number;
  totalWorkers: number;
  ordersQueued: number;
  ordersPicking: number;
  ordersPacking: number;
  ordersShipped: number;
  unitsPicked: number;
  activeExceptions: number;
  dlqPending: number;
  dlqRecovered: number;
  blockedAisles: number;
  backpressureActive: boolean;
  inboundTrucksReceived: number;
  outboundTrucksDispatched: number;
  lowStockBins: number;
  manualRestocksCompleted: number;
  pendingManualActions: number;
  putawayBufferUnits: number;
  conveyorParcelsInTransit: number;
}

export type SimEventType =
  | 'ORDER_CREATED'
  | 'ORDER_ASSIGNED'
  | 'PICK_COMPLETED'
  | 'PACK_COMPLETED'
  | 'ORDER_SHIPPED'
  | 'REPLENISHED'
  | 'WAVE_RELEASED'
  | 'SLOTTING_OPTIMIZED'
  | 'CHAOS_INJECTED'
  | 'SHORT_PICK_EXCEPTION'
  | 'DLQ_RETRY'
  | 'DLQ_RECOVERED'
  | 'AISLE_BLOCKED'
  | 'AISLE_CLEARED'
  | 'BACKPRESSURE_THROTTLE'
  | 'SCENARIO_LOADED'
  | 'INBOUND_TRUCK_ARRIVED'
  | 'INBOUND_RECEIVED'
  | 'OUTBOUND_TRUCK_DEPARTED'
  | 'MISSION_EVENT'
  | 'PACK_JAMMED'
  | 'PACK_JAM_CLEARED'
  | 'MANUAL_RESTOCK'
  | 'INCIDENT_TRIGGERED'
  | 'INCIDENT_RESOLVING'
  | 'INCIDENT_RESOLVED';

export interface SimEvent {
  id: string;
  simSec: number;
  type: SimEventType;
  message: string;
  entityId?: string;
}

export interface SimulationState {
  tick: number;
  simSeconds: number;
  rngSeed: number;
  rngState: number;
  layoutId: LayoutId;
  missionId: number | null;
  missionRules: MissionControlRules | null;
  reslotsUsed: number;
  supplyDispatchesUsed: number;
  activeScenario: ScenarioId;
  orderRatePerMin: number;
  orderIntakeAccumulator: number;
  nextOrderSeq: number;
  nextEventSeq: number;
  nextZoneTaskSeq: number;
  nextDlqSeq: number;
  nextTruckSeq: number;
  grid: GridCell[][];
  width: number;
  height: number;
  skus: Record<string, SkuDefinition>;
  skuList: SkuDefinition[];
  bins: Record<string, RackBin>;
  binList: RackBin[];
  packStations: PackStation[];
  inboundDocks: InboundDock[];
  outboundDocks: OutboundDock[];
  stagingSlots: StagingSlot[];
  networkHub: NetworkHubNode;
  receivingTasks: ReceivingTask[];
  putawayTasks: PutawayTask[];
  conveyorParcels: ConveyorParcel[];
  outboundLoadTasks: OutboundLoadTask[];
  nextChoreSeq: number;
  incidents: ActiveIncident[];
  nextIncidentSeq: number;
  incidentsResolvedCount: number;
  trucks: DeliveryTruck[];
  inboundTruckTimerSec: number;
  inboundTruckIntervalSec: number;
  inboundTrucksReceived: number;
  outboundTrucksDispatched: number;
  disableAutoReplenish: boolean;
  manualOperations: boolean;
  putawayBufferUnits: number;
  manualRestocksCompleted: number;
  activeRestockPromptBinIds: string[];
  nextRestockPromptAtSec: number;
  manualJamsCleared: number;
  manualPrompts: ManualActionPrompt[];
  workers: Worker[];
  orders: Record<string, Order>;
  queuedOrderIds: string[];
  waveBufferOrderIds: string[];
  backpressureBufferOrderIds: string[];
  zoneTaskQueues: Record<StorageZone, ZonePickTask[]>;
  wms: WmsConfig;
  chaos: ChaosConfig;
  resilience: ResilienceConfig;
  dlq: DlqEntry[];
  telemetry: TelemetryPoint[];
  telemetryAccumulatorSec: number;
  pendingManualGhostStock: boolean;
  reslotReport: ReslotReport | null;
  isReslotted: boolean;
  heatmap: number[][];
  completedCycleTimesSec: number[];
  completedTravelCells: number[];
  slaMetCount: number;
  slaTotalCount: number;
  totalUnitsPicked: number;
  events: SimEvent[];
  metrics: MetricsSnapshot;
}
