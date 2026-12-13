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
  | 'WALL'
  | 'BLOCKED';

export type ZoneId =
  | 'INBOUND'
  | 'ZONE_A'
  | 'ZONE_B'
  | 'ZONE_C'
  | 'PACK'
  | 'OUTBOUND';

export type StorageZone = 'ZONE_A' | 'ZONE_B' | 'ZONE_C';

export type AbcClass = 'A' | 'B' | 'C';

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
}

export type OrderPriority = 'EXPRESS' | 'STANDARD';

export type OrderStatus =
  | 'QUEUED'
  | 'ASSIGNED'
  | 'PICKING'
  | 'PACKING'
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

export type WorkerKind = 'PICKER' | 'AMR';

export type WorkerState =
  | 'IDLE'
  | 'TRAVELING_TO_PICK'
  | 'PICKING'
  | 'TRAVELING_TO_PACK'
  | 'PACKING'
  | 'RETURNING'
  | 'BLOCKED';

export interface Worker {
  id: string;
  label: string;
  kind: WorkerKind;
  assignedZone: StorageZone;
  x: number;
  y: number;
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
  | 'SCENARIO_LOADED';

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
  activeScenario: ScenarioId;
  orderRatePerMin: number;
  orderIntakeAccumulator: number;
  nextOrderSeq: number;
  nextEventSeq: number;
  nextZoneTaskSeq: number;
  nextDlqSeq: number;
  grid: GridCell[][];
  width: number;
  height: number;
  skus: Record<string, SkuDefinition>;
  skuList: SkuDefinition[];
  bins: Record<string, RackBin>;
  binList: RackBin[];
  packStations: PackStation[];
  outboundDocks: OutboundDock[];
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
