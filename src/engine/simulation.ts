import {
  clearAllBlockedAisles,
  dropRandomAisleBlock,
  finalizeOrderShipment,
  rerouteAllBlockedWorkers,
  rerouteWorker,
  retryPendingDlqEntries,
  setDockDelayed,
  toggleAisleBlock,
} from './chaos';
import { buildWarehouseBlueprint, GRID_HEIGHT, GRID_WIDTH, LAYOUT_META } from './layout';
import { findRoute, orderStopsForRouting } from './pathfinding';
import { DEFAULT_SIM_SEED, nextSeededRandom } from './prng';
import {
  createInitialTrucks,
  dispatchInboundSupplyTruck,
  enqueueReceivingTasksForTruck,
  hasImminentSlaCutoff,
  loadOrderIntoDockedTruck,
  stepTrucks,
} from './trucks';
import type {
  ActiveIncident,
  AllocationStrategy,
  ConveyorParcel,
  DlqEntry,
  IncidentKind,
  LayoutId,
  ManualActionKind,
  ManualActionPrompt,
  MetricsSnapshot,
  Order,
  OrderLine,
  OrderPriority,
  OutboundDock,
  PackStation,
  PickingStrategy,
  PickStop,
  Point,
  ResilienceConfig,
  ReslotReport,
  RoutingAlgorithm,
  SandboxOperationMode,
  SimEvent,
  SimEventType,
  SimulationState,
  SkuDefinition,
  StorageZone,
  Worker,
  ZonePickTask,
} from './types';
import {
  deductFromBin,
  findBestBinForSku,
  optimizeAbcSlotting,
  simulateSlottingDrift,
} from './wms';

const METERS_PER_CELL = 2.0;
const MAX_EVENTS = 150;
const MAX_DLQ_ENTRIES = 100;
const MAX_TELEMETRY_POINTS = 40;
const MAX_CONCURRENT_RESTOCK_PROMPTS = 3;
const RESTOCK_STAGGER_INTERVAL_SEC = 14;
const RESTOCK_AFTER_COMPLETE_COOLDOWN_SEC = 6;
const TELEMETRY_INTERVAL_SEC = 2.0;
const HEATMAP_DECAY_PER_SEC = 0.28;
const PICKER_DWELL_SEC = 1.2;
const AMR_DWELL_SEC = 0.9;
const BACKPRESSURE_HIGH_WIP = 14;
const BACKPRESSURE_LOW_WIP = 12;
const STORAGE_ZONES: StorageZone[] = ['ZONE_A', 'ZONE_B', 'ZONE_C'];

function createZeroHeatmap(width: number, height: number): number[][] {
  return Array.from({ length: height }, () => Array<number>(width).fill(0));
}

export function appendSimEvent(
  state: SimulationState,
  type: SimEventType,
  message: string,
  entityId?: string
): void {
  state.nextEventSeq += 1;
  const event: SimEvent = {
    id: `EVT-${state.nextEventSeq}`,
    simSec: state.simSeconds,
    type,
    message,
    entityId,
  };
  state.events.unshift(event);
  if (state.events.length > MAX_EVENTS) {
    state.events.length = MAX_EVENTS;
  }
}

const appendEvent = appendSimEvent;

function pickWeightedSku(
  state: SimulationState,
  skuList: SkuDefinition[]
): SkuDefinition {
  let totalWeight = 0;
  for (const sku of skuList) {
    totalWeight += sku.velocityWeight;
  }
  let r = nextSeededRandom(state) * totalWeight;
  for (const sku of skuList) {
    r -= sku.velocityWeight;
    if (r <= 0) return sku;
  }
  return skuList[0];
}

function createOrder(state: SimulationState): Order {
  state.nextOrderSeq += 1;
  const id = `ORD-${String(state.nextOrderSeq).padStart(4, '0')}`;
  const priority: OrderPriority =
    nextSeededRandom(state) < 0.3 ? 'EXPRESS' : 'STANDARD';
  const lineCount = 1 + Math.floor(nextSeededRandom(state) * 3);

  const chosenSkus = new Set<string>();
  const lines: OrderLine[] = [];
  let attempts = 0;
  while (lines.length < lineCount && attempts < 12) {
    attempts += 1;
    const sku = pickWeightedSku(state, state.skuList);
    if (chosenSkus.has(sku.sku)) continue;
    chosenSkus.add(sku.sku);
    lines.push({
      sku: sku.sku,
      qty: 1 + (nextSeededRandom(state) < 0.25 ? 1 : 0),
      pickedQty: 0,
    });
  }

  const slaWindowSec = state.manualOperations
    ? priority === 'EXPRESS'
      ? 45
      : 68
    : priority === 'EXPRESS'
      ? 60
      : 110;

  return {
    id,
    priority,
    status: 'QUEUED',
    lines,
    createdAtSec: state.simSeconds,
    slaDueSec: state.simSeconds + slaWindowSec,
    travelDistanceCells: 0,
    pendingZoneCount: 0,
  };
}

function insertOrderInQueue(state: SimulationState, order: Order): void {
  if (order.priority === 'EXPRESS') {
    const firstStandardIdx = state.queuedOrderIds.findIndex(
      (oid) => state.orders[oid]?.priority === 'STANDARD'
    );
    if (firstStandardIdx === -1) {
      state.queuedOrderIds.push(order.id);
    } else {
      state.queuedOrderIds.splice(firstStandardIdx, 0, order.id);
    }
  } else {
    state.queuedOrderIds.push(order.id);
  }
}

function getFloorWipCount(state: SimulationState): number {
  let wip = 0;
  for (const o of Object.values(state.orders)) {
    if (
      o.status === 'ASSIGNED' ||
      o.status === 'PICKING' ||
      o.status === 'PACKING'
    ) {
      wip += 1;
    }
  }
  return wip;
}

function routeNewOrderToBuffer(state: SimulationState, order: Order): void {
  if (state.wms.pickingStrategy === 'WAVE') {
    state.waveBufferOrderIds.push(order.id);
  } else {
    insertOrderInQueue(state, order);
  }
}

function enqueueOrder(state: SimulationState, silent = false): Order {
  const order = createOrder(state);
  state.orders[order.id] = order;

  const floorWip = getFloorWipCount(state);
  if (
    !silent &&
    state.resilience.waveBackpressure &&
    floorWip >= BACKPRESSURE_HIGH_WIP
  ) {
    const wasEmpty = state.backpressureBufferOrderIds.length === 0;
    state.backpressureBufferOrderIds.push(order.id);
    if (wasEmpty) {
      appendEvent(
        state,
        'BACKPRESSURE_THROTTLE',
        `Wave Backpressure engaged (floor WIP ${floorWip} ≥ ${BACKPRESSURE_HIGH_WIP})`
      );
    }
    return order;
  }

  if (state.wms.pickingStrategy === 'WAVE' && !silent) {
    state.waveBufferOrderIds.push(order.id);
  } else {
    insertOrderInQueue(state, order);
  }

  if (!silent) {
    appendEvent(
      state,
      'ORDER_CREATED',
      `${order.id} (${order.priority}) · ${order.lines.length} SKU${order.lines.length > 1 ? 's' : ''}`,
      order.id
    );
  }
  return order;
}

function drainBackpressureBuffer(state: SimulationState): void {
  if (state.backpressureBufferOrderIds.length === 0) return;

  const wip = getFloorWipCount(state);
  const canDrain =
    !state.resilience.waveBackpressure || wip < BACKPRESSURE_LOW_WIP;
  if (!canDrain) return;

  const drainCount = state.resilience.waveBackpressure
    ? Math.max(1, BACKPRESSURE_LOW_WIP - wip)
    : state.backpressureBufferOrderIds.length;

  for (let i = 0; i < drainCount; i++) {
    const oid = state.backpressureBufferOrderIds.shift();
    if (!oid) break;
    const order = state.orders[oid];
    if (order) {
      routeNewOrderToBuffer(state, order);
    }
  }
}

function selectLeastBusyPackStation(state: SimulationState): PackStation {
  let best = state.packStations[0];
  let bestLoad = Infinity;
  for (const ps of state.packStations) {
    const load = ps.queueOrderIds.length + (ps.activeOrderId ? 1 : 0);
    if (load < bestLoad) {
      bestLoad = load;
      best = ps;
    }
  }
  return best;
}

function resolveStopsForOrders(
  state: SimulationState,
  orders: Order[],
  startPoint: Point
): PickStop[] {
  const rawStops: PickStop[] = [];
  for (const order of orders) {
    for (const line of order.lines) {
      const bin = findBestBinForSku(
        state,
        line.sku,
        startPoint,
        line.qty,
        state.wms.allocationStrategy
      );
      if (!bin) continue;
      rawStops.push({
        orderId: order.id,
        binId: bin.id,
        sku: line.sku,
        qty: line.qty,
        accessPoint: bin.accessPoint,
        binPoint: { x: bin.x, y: bin.y },
      });
    }
  }
  return orderStopsForRouting(rawStops, startPoint, state.wms.routingAlgorithm);
}

function dispatchZoneTasksFromQueue(state: SimulationState): void {
  while (state.queuedOrderIds.length > 0) {
    const orderId = state.queuedOrderIds.shift();
    if (!orderId) break;
    const order = state.orders[orderId];
    if (!order) continue;

    const stopsByZone: Record<StorageZone, PickStop[]> = {
      ZONE_A: [],
      ZONE_B: [],
      ZONE_C: [],
    };

    for (const line of order.lines) {
      const bin = findBestBinForSku(
        state,
        line.sku,
        { x: 35, y: 14 },
        line.qty,
        state.wms.allocationStrategy
      );
      if (!bin) continue;
      const targetZone: StorageZone =
        bin.zone === 'ZONE_A' || bin.zone === 'ZONE_B' || bin.zone === 'ZONE_C'
          ? bin.zone
          : 'ZONE_A';
      stopsByZone[targetZone].push({
        orderId: order.id,
        binId: bin.id,
        sku: line.sku,
        qty: line.qty,
        accessPoint: bin.accessPoint,
        binPoint: { x: bin.x, y: bin.y },
      });
    }

    const activeZones = STORAGE_ZONES.filter((z) => stopsByZone[z].length > 0);
    if (activeZones.length === 0) {
      state.queuedOrderIds.push(order.id);
      break;
    }

    order.pendingZoneCount = activeZones.length;
    order.status = 'ASSIGNED';

    for (const zone of activeZones) {
      state.nextZoneTaskSeq += 1;
      const task: ZonePickTask = {
        id: `ZT-${state.nextZoneTaskSeq}`,
        orderId: order.id,
        zone,
        stops: stopsByZone[zone],
      };
      if (order.priority === 'EXPRESS') {
        state.zoneTaskQueues[zone].unshift(task);
      } else {
        state.zoneTaskQueues[zone].push(task);
      }
    }
  }
}

function assignPendingZoneTasks(state: SimulationState): boolean {
  let assignedAny = false;
  for (const worker of state.workers) {
    if (worker.kind !== 'PICKER' && worker.kind !== 'AMR') continue;
    if (worker.state !== 'IDLE') continue;

    const zoneQueue = state.zoneTaskQueues[worker.assignedZone];
    if (zoneQueue.length === 0) continue;

    const task = zoneQueue.shift();
    if (!task) continue;
    const order = state.orders[task.orderId];
    if (!order) continue;

    const workerPos = { x: Math.round(worker.x), y: Math.round(worker.y) };
    const orderedStops = orderStopsForRouting(
      task.stops,
      workerPos,
      state.wms.routingAlgorithm
    );
    const firstPath = findRoute(
      state.grid,
      workerPos,
      orderedStops[0].accessPoint,
      state.wms.routingAlgorithm,
      state.heatmap
    );

    if (firstPath.length === 0) {
      worker.state = 'BLOCKED';
      zoneQueue.unshift(task);
      continue;
    }

    order.status = 'ASSIGNED';
    order.assignedWorkerId = worker.id;
    worker.activeOrderIds = [order.id];
    worker.pickQueue = orderedStops;
    worker.path = firstPath;
    worker.pathIndex = 0;
    worker.currentOrderTravelCells = 0;
    worker.state = 'TRAVELING_TO_PICK';
    assignedAny = true;

    appendEvent(
      state,
      'ORDER_ASSIGNED',
      `${worker.label} [${worker.assignedZone.replace('ZONE_', 'Z')}] picking ${order.id} (${orderedStops.length} stop${orderedStops.length > 1 ? 's' : ''})`,
      order.id
    );
  }
  return assignedAny;
}

function assignOrdersToIdleWorkers(state: SimulationState): void {
  const hasPendingZoneTasks = STORAGE_ZONES.some(
    (z) => state.zoneTaskQueues[z].length > 0
  );

  if (state.wms.pickingStrategy === 'ZONE') {
    dispatchZoneTasksFromQueue(state);
    assignPendingZoneTasks(state);
    return;
  }

  if (hasPendingZoneTasks) {
    assignPendingZoneTasks(state);
  }

  if (state.queuedOrderIds.length === 0) return;

  // Hold Batch dispatch briefly until batchSize orders accumulate (or max wait expires)
  // so Batch picking genuinely groups multi-order trips and amortizes pick travel.
  if (
    state.wms.pickingStrategy === 'BATCH' &&
    state.queuedOrderIds.length < state.wms.batchSize
  ) {
    const oldest = state.orders[state.queuedOrderIds[0]];
    const waitSec = oldest ? state.simSeconds - oldest.createdAtSec : 0;
    const maxWait = oldest?.priority === 'EXPRESS' ? 1.8 : 3.0;
    if (waitSec < maxWait) {
      return;
    }
  }

  const isBatchMode =
    state.wms.pickingStrategy === 'BATCH' ||
    state.wms.pickingStrategy === 'WAVE';
  const maxTake = isBatchMode ? state.wms.batchSize : 1;

  for (const worker of state.workers) {
    if (worker.kind !== 'PICKER' && worker.kind !== 'AMR') continue;
    if (worker.state !== 'IDLE') continue;
    if (state.queuedOrderIds.length === 0) break;

    const takenIds = state.queuedOrderIds.splice(0, maxTake);
    const orders = takenIds
      .map((id) => state.orders[id])
      .filter((o): o is Order => Boolean(o));

    if (orders.length === 0) continue;

    const workerPos = { x: Math.round(worker.x), y: Math.round(worker.y) };
    const stops = resolveStopsForOrders(state, orders, workerPos);

    if (stops.length === 0) {
      state.queuedOrderIds.push(...takenIds);
      continue;
    }

    const firstPath = findRoute(
      state.grid,
      workerPos,
      stops[0].accessPoint,
      state.wms.routingAlgorithm,
      state.heatmap
    );

    if (firstPath.length === 0) {
      worker.state = 'BLOCKED';
      state.queuedOrderIds.unshift(...takenIds);
      continue;
    }

    for (const order of orders) {
      order.status = 'ASSIGNED';
      order.assignedWorkerId = worker.id;
      order.pendingZoneCount = 0;
    }

    worker.activeOrderIds = orders.map((o) => o.id);
    worker.pickQueue = stops;
    worker.path = firstPath;
    worker.pathIndex = 0;
    worker.currentOrderTravelCells = 0;
    worker.state = 'TRAVELING_TO_PICK';

    const labelList =
      orders.length > 1
        ? `batch of ${orders.length} (${orders.map((o) => o.id).join(', ')})`
        : orders[0].id;
    appendEvent(
      state,
      'ORDER_ASSIGNED',
      `${worker.label} assigned ${labelList} · ${stops.length} stop${stops.length > 1 ? 's' : ''}`,
      orders[0].id
    );
  }
}

function assignMachineChores(state: SimulationState): void {
  // 1. Receiving Operators (PALLET_JACK): Inbound Dock -> Temporary Staging Slots
  for (const worker of state.workers) {
    if (worker.kind !== 'PALLET_JACK' || worker.state !== 'IDLE') continue;
    if (state.receivingTasks.length === 0) break;

    const task = state.receivingTasks.shift();
    if (!task) continue;
    const workerPos = { x: Math.round(worker.x), y: Math.round(worker.y) };
    const path = findRoute(
      state.grid,
      workerPos,
      task.dockPoint,
      state.wms.routingAlgorithm,
      state.heatmap
    );
    if (path.length === 0) {
      worker.state = 'BLOCKED';
      worker.activeReceivingTask = task;
      continue;
    }
    worker.activeReceivingTask = task;
    worker.carryingPallet = false;
    worker.path = path;
    worker.pathIndex = 0;
    worker.state = 'TRAVELING_TO_RECEIVING';
  }

  // 2. Sandbox ambient putaway activity if no manual putaway tasks are queued
  if (!state.manualOperations && state.putawayTasks.length === 0) {
    const lowBin = state.binList
      .filter(
        (b) =>
          !b.restockInProgress &&
          b.totalQty < Math.ceil(b.capacity * 0.45)
      )
      .sort((a, b) => a.totalQty - b.totalQty)[0];
    const idleForklift = state.workers.find(
      (w) => w.kind === 'FORKLIFT' && w.state === 'IDLE'
    );
    const fullSlot = [...state.stagingSlots].sort(
      (a, b) => b.units - a.units
    )[0];
    if (lowBin && idleForklift && fullSlot && fullSlot.units >= 15) {
      lowBin.restockInProgress = true;
      state.nextChoreSeq += 1;
      state.putawayTasks.push({
        id: `PUT-${state.nextChoreSeq}`,
        binId: lowBin.id,
        binAccessPoint: lowBin.accessPoint,
        stagingSlotId: fullSlot.id,
        stagingPoint: { x: fullSlot.x, y: fullSlot.y },
        units: 20,
      });
    }
  }

  // 3. Putaway Operators (FORKLIFT): Temporary Staging -> Target Rack Bin
  for (const worker of state.workers) {
    if (worker.kind !== 'FORKLIFT' || worker.state !== 'IDLE') continue;
    if (state.putawayTasks.length === 0) break;

    const task = state.putawayTasks.shift();
    if (!task) continue;
    const workerPos = { x: Math.round(worker.x), y: Math.round(worker.y) };
    const path = findRoute(
      state.grid,
      workerPos,
      task.stagingPoint,
      state.wms.routingAlgorithm,
      state.heatmap
    );
    if (path.length === 0) {
      worker.state = 'BLOCKED';
      worker.activePutawayTask = task;
      continue;
    }
    worker.activePutawayTask = task;
    worker.carryingPallet = false;
    worker.path = path;
    worker.pathIndex = 0;
    worker.state = 'TRAVELING_TO_STAGING';
  }

  // 4. Outbound Dock Loaders (DOCK_LOADER): Conveyor Spur -> Docked Delivery Truck
  for (const worker of state.workers) {
    if (worker.kind !== 'DOCK_LOADER' || worker.state !== 'IDLE') continue;
    if (state.outboundLoadTasks.length === 0) break;

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < state.outboundLoadTasks.length; i++) {
      const candidate = state.outboundLoadTasks[i];
      const d =
        Math.abs(candidate.pickupPoint.x - worker.x) +
        Math.abs(candidate.pickupPoint.y - worker.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    const [task] = state.outboundLoadTasks.splice(bestIdx, 1);
    if (!task) continue;

    const workerPos = { x: Math.round(worker.x), y: Math.round(worker.y) };
    const path = findRoute(
      state.grid,
      workerPos,
      task.pickupPoint,
      state.wms.routingAlgorithm,
      state.heatmap
    );
    if (path.length === 0) {
      worker.state = 'BLOCKED';
      worker.activeOutboundTask = task;
      continue;
    }
    worker.activeOutboundTask = task;
    worker.carryingPallet = false;
    worker.path = path;
    worker.pathIndex = 0;
    worker.state = 'TRAVELING_TO_CONVEYOR';
  }
}

function decayLaneOffset(worker: Worker, dtSeconds: number): void {
  const alpha = 1 - Math.exp(-10 * dtSeconds);
  if (worker.laneOffsetX !== undefined && Math.abs(worker.laneOffsetX) > 1e-4) {
    worker.laneOffsetX += (0 - worker.laneOffsetX) * alpha;
  } else {
    worker.laneOffsetX = 0;
  }
  if (worker.laneOffsetY !== undefined && Math.abs(worker.laneOffsetY) > 1e-4) {
    worker.laneOffsetY += (0 - worker.laneOffsetY) * alpha;
  } else {
    worker.laneOffsetY = 0;
  }
}

function advanceWorkerAlongPath(
  state: SimulationState,
  worker: Worker,
  dtSeconds: number
): boolean {
  if (worker.path.length === 0 || worker.pathIndex >= worker.path.length - 1) {
    decayLaneOffset(worker, dtSeconds);
    return true;
  }

  const initialNext = worker.path[worker.pathIndex + 1];
  const initDx = initialNext.x - worker.x;
  const initDy = initialNext.y - worker.y;
  if (Math.hypot(initDx, initDy) > 1e-4) {
    worker.headingRad = Math.atan2(initDy, initDx);
  }

  const h = worker.headingRad ?? 0;
  const fx = Math.cos(h);
  const fy = Math.sin(h);
  const rx = -fy;
  const ry = fx;

  let targetOffX = 0;
  let targetOffY = 0;
  let speedMult = 1.0;

  for (const other of state.workers) {
    if (other.id === worker.id) continue;
    const odx = other.x - worker.x;
    const ody = other.y - worker.y;
    const dist = Math.hypot(odx, ody);
    if (dist < 1.25) {
      targetOffX = rx * 0.18;
      targetOffY = ry * 0.18;
      if (other.state !== 'IDLE') {
        const otherH = other.headingRad ?? 0;
        if (Math.cos(otherH - h) > 0.5) {
          const fwd = odx * fx + ody * fy;
          const lat = odx * rx + ody * ry;
          if (fwd > 0.05 && fwd < 0.95 && Math.abs(lat) < 0.45) {
            speedMult = 0.8;
          }
        }
      }
    }
  }

  const alpha = 1 - Math.exp(-10 * dtSeconds);
  worker.laneOffsetX =
    (worker.laneOffsetX ?? 0) + (targetOffX - (worker.laneOffsetX ?? 0)) * alpha;
  worker.laneOffsetY =
    (worker.laneOffsetY ?? 0) + (targetOffY - (worker.laneOffsetY ?? 0)) * alpha;

  let budget = worker.speedCellsPerSec * speedMult * dtSeconds;
  while (budget > 0 && worker.pathIndex < worker.path.length - 1) {
    const nextPt = worker.path[worker.pathIndex + 1];

    // Check if upcoming cell was blocked dynamically
    if (state.grid[nextPt.y]?.[nextPt.x]?.type === 'BLOCKED') {
      if (state.resilience.dynamicRerouting) {
        rerouteWorker(state, worker);
      } else {
        worker.state = 'BLOCKED';
      }
      return false;
    }

    const dx = nextPt.x - worker.x;
    const dy = nextPt.y - worker.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 1e-4) {
      worker.headingRad = Math.atan2(dy, dx);
    }

    if (dist <= budget) {
      worker.x = nextPt.x;
      worker.y = nextPt.y;
      worker.pathIndex += 1;
      worker.totalDistanceCells += dist;
      worker.currentOrderTravelCells += dist;
      budget -= dist;
    } else {
      const ratio = budget / dist;
      worker.x += dx * ratio;
      worker.y += dy * ratio;
      worker.totalDistanceCells += budget;
      worker.currentOrderTravelCells += budget;
      budget = 0;
    }
  }

  const hx = Math.max(0, Math.min(state.width - 1, Math.round(worker.x)));
  const hy = Math.max(0, Math.min(state.height - 1, Math.round(worker.y)));
  state.heatmap[hy][hx] = Math.min(10, state.heatmap[hy][hx] + dtSeconds * 1.4);

  return worker.pathIndex >= worker.path.length - 1;
}

function getScannerLagSec(state: SimulationState): number {
  let totalMs = state.chaos.scannerLatencyMs;
  for (const inc of state.incidents) {
    if (inc.kind === 'NETWORK_OUTAGE') totalMs += 2600;
    else if (inc.kind === 'SCANNER_FAULT') totalMs += 1800;
  }
  if (totalMs <= 0) return 0;
  const factor = state.resilience.idempotentRetryDlq ? 0.45 : 1.0;
  return (totalMs / 1000) * factor;
}

export function triggerIncident(
  state: SimulationState,
  kind: IncidentKind,
  payload?: { packStationId?: string; x?: number; y?: number }
): ActiveIncident | null {
  let targetId = 'NET-HUB';
  let title = 'Network / WMS Outage';
  let actionBadge = 'CALL INFRA';
  let resolvingBadge = 'INFRA';
  let x = state.networkHub.x + 1;
  let y = state.networkHub.y + 0.3;
  let cooldownSec = 9;

  if (kind === 'PRINT_ERROR') {
    const ps =
      state.packStations.find((p) => p.id === payload?.packStationId) ??
      state.packStations[0];
    if (!ps) return null;
    targetId = ps.id;
    title = `${ps.label} Label Printer Error`;
    actionBadge = 'FIX PRINTER';
    resolvingBadge = 'PRINTER';
    x = ps.x + 1;
    y = ps.y - 0.5;
    cooldownSec = 6;
    ps.printerError = true;
  } else if (kind === 'NETWORK_OUTAGE') {
    state.networkHub.status = 'OUTAGE';
  } else if (kind === 'SCANNER_FAULT') {
    targetId = 'RF-ZONE-B';
    title = 'RF Scanner Sync Fault';
    actionBadge = 'REBOOT RF';
    resolvingBadge = 'RF RESET';
    x = 21;
    y = 13;
    cooldownSec = 6;
  } else if (kind === 'PACK_JAM') {
    const ps =
      state.packStations.find((p) => p.id === payload?.packStationId) ??
      state.packStations[1] ??
      state.packStations[0];
    if (!ps) return null;
    targetId = ps.id;
    title = `${ps.label} Conveyor Jam`;
    actionBadge = 'FIX JAM';
    resolvingBadge = 'CLEARING';
    x = ps.x + 1;
    y = ps.y - 0.5;
    cooldownSec = 5;
    ps.jammed = true;
  } else if (kind === 'AISLE_HAZARD') {
    if (payload?.x === undefined || payload?.y === undefined) return null;
    const res = toggleAisleBlock(state, payload.x, payload.y);
    if (res !== 'BLOCKED') return null;
    targetId = `${payload.x},${payload.y}`;
    title = `Aisle Spill (${payload.x}, ${payload.y})`;
    actionBadge = 'CLEAR SPILL';
    resolvingBadge = 'SWEEP';
    x = payload.x + 0.5;
    y = payload.y - 0.4;
    cooldownSec = 5;
  }

  const existing = state.incidents.find(
    (inc) => inc.kind === kind && inc.targetId === targetId
  );
  if (existing) return existing;

  state.nextIncidentSeq += 1;
  const incident: ActiveIncident = {
    id: `INC-${state.nextIncidentSeq}`,
    kind,
    status: 'ACTIVE',
    title,
    actionBadge,
    resolvingBadge,
    targetId,
    x,
    y,
    cooldownSec,
    remainingSec: cooldownSec,
    autoTriggerDelaySec: 1.2,
  };
  state.incidents.push(incident);
  appendEvent(state, 'INCIDENT_TRIGGERED', `INCIDENT: ${title}`, targetId);
  rebuildManualPrompts(state);
  return incident;
}

function stepIncidents(state: SimulationState, dtSeconds: number): void {
  // In Autopilot mode, detect standalone station jams/printer faults so crew repairs them visibly
  if (!state.manualOperations) {
    for (const ps of state.packStations) {
      if (
        ps.jammed &&
        !state.incidents.some(
          (i) => i.kind === 'PACK_JAM' && i.targetId === ps.id
        )
      ) {
        triggerIncident(state, 'PACK_JAM', { packStationId: ps.id });
      }
      if (
        ps.printerError &&
        !state.incidents.some(
          (i) => i.kind === 'PRINT_ERROR' && i.targetId === ps.id
        )
      ) {
        triggerIncident(state, 'PRINT_ERROR', { packStationId: ps.id });
      }
    }
  }

  if (state.incidents.length === 0) return;

  const remaining: ActiveIncident[] = [];
  for (const inc of state.incidents) {
    // Autopilot crew automatically begins fixing after a brief realistic reaction delay
    if (!state.manualOperations && inc.status === 'ACTIVE') {
      const delay = (inc.autoTriggerDelaySec ?? 1.2) - dtSeconds;
      if (delay <= 0) {
        inc.status = 'RESOLVING';
        inc.autoTriggerDelaySec = 0;
        if (inc.kind === 'NETWORK_OUTAGE') {
          state.networkHub.status = 'RESOLVING';
        }
        appendEvent(
          state,
          'INCIDENT_RESOLVING',
          `AUTO-RESPONSE: ${inc.title} (${Math.ceil(inc.cooldownSec)}s)`,
          inc.targetId
        );
      } else {
        inc.autoTriggerDelaySec = delay;
      }
    }

    if (inc.status === 'RESOLVING') {
      inc.remainingSec -= dtSeconds;
      if (inc.remainingSec <= 0) {
        if (inc.kind === 'PRINT_ERROR') {
          const ps = state.packStations.find((p) => p.id === inc.targetId);
          if (ps) ps.printerError = false;
        } else if (inc.kind === 'PACK_JAM') {
          const ps = state.packStations.find((p) => p.id === inc.targetId);
          if (ps) ps.jammed = false;
          state.manualJamsCleared += 1;
        } else if (inc.kind === 'NETWORK_OUTAGE') {
          state.networkHub.status = 'ONLINE';
        } else if (inc.kind === 'AISLE_HAZARD') {
          const [xs, ys] = inc.targetId.split(',');
          runToggleAisleBlock(state, Number(xs), Number(ys));
        }
        state.incidentsResolvedCount += 1;
        appendEvent(
          state,
          'INCIDENT_RESOLVED',
          `RESOLVED: ${inc.title} restored`,
          inc.targetId
        );
        continue;
      }
    }
    remaining.push(inc);
  }
  state.incidents = remaining;
}

function recordDlqEntry(
  state: SimulationState,
  entry: Omit<DlqEntry, 'id' | 'simSec'>
): DlqEntry {
  state.nextDlqSeq += 1;
  const full: DlqEntry = {
    id: `DLQ-${state.nextDlqSeq}`,
    simSec: state.simSeconds,
    ...entry,
  };
  state.dlq.unshift(full);
  if (state.dlq.length > MAX_DLQ_ENTRIES) {
    state.dlq.length = MAX_DLQ_ENTRIES;
  }
  return full;
}

function handleGhostStockException(
  state: SimulationState,
  worker: Worker,
  stop: PickStop
): boolean {
  const bin = state.bins[stop.binId];
  const binCode = bin?.code ?? stop.binId;

  appendEvent(
    state,
    'SHORT_PICK_EXCEPTION',
    `Short-pick ghost stock at ${binCode} (${stop.sku}) for ${stop.orderId}`,
    stop.orderId
  );

  if (state.resilience.idempotentRetryDlq) {
    recordDlqEntry(state, {
      orderId: stop.orderId,
      sku: stop.sku,
      binCode,
      reason: 'SHORT_PICK_GHOST_STOCK',
      retries: 1,
      status: 'RECOVERED',
    });

    // Find alternate bin for the same SKU
    const altCandidates = state.binList.filter(
      (b) => b.sku === stop.sku && b.id !== stop.binId && b.totalQty >= stop.qty
    );
    const workerPos = { x: Math.round(worker.x), y: Math.round(worker.y) };
    let altBin = altCandidates[0];
    let bestDist = Infinity;
    for (const candidate of altCandidates) {
      const d =
        Math.abs(candidate.accessPoint.x - workerPos.x) +
        Math.abs(candidate.accessPoint.y - workerPos.y);
      if (d < bestDist) {
        bestDist = d;
        altBin = candidate;
      }
    }

    if (altBin) {
      const reallocatedStop: PickStop = {
        ...stop,
        binId: altBin.id,
        accessPoint: altBin.accessPoint,
        binPoint: { x: altBin.x, y: altBin.y },
        reallocated: true,
      };
      worker.pickQueue.unshift(reallocatedStop);
      const altPath = findRoute(
        state.grid,
        workerPos,
        altBin.accessPoint,
        state.wms.routingAlgorithm,
        state.heatmap
      );
      if (altPath.length > 0) {
        worker.path = altPath;
        worker.pathIndex = 0;
        worker.state = 'TRAVELING_TO_PICK';
        appendEvent(
          state,
          'DLQ_RECOVERED',
          `Idempotent retry reallocated ${stop.sku} from ${binCode} → ${altBin.code}`,
          stop.orderId
        );
        return true;
      }
    }

    // Fallback: instant cycle-count verify on current bin
    worker.pickQueue.unshift({ ...stop, reallocated: true });
    worker.dwellTimerSec = 0.6;
    appendEvent(
      state,
      'DLQ_RECOVERED',
      `Cycle-count verified ${binCode} for ${stop.orderId}`,
      stop.orderId
    );
    return true;
  }

  // Resilience OFF: log PENDING DLQ & impose 3.5s exception stall
  recordDlqEntry(state, {
    orderId: stop.orderId,
    sku: stop.sku,
    binCode,
    reason: 'SHORT_PICK_GHOST_STOCK',
    retries: 0,
    status: 'PENDING',
  });
  worker.pickQueue.unshift({ ...stop, reallocated: true });
  worker.dwellTimerSec = 3.5;
  return true;
}

function stepWorkers(state: SimulationState, dtSeconds: number): void {
  const scannerLag = getScannerLagSec(state);

  for (const worker of state.workers) {
    if (worker.state !== 'IDLE') {
      worker.busySec += dtSeconds;
    }

    switch (worker.state) {
      case 'IDLE':
        decayLaneOffset(worker, dtSeconds);
        break;

      case 'BLOCKED': {
        if (state.resilience.dynamicRerouting) {
          rerouteWorker(state, worker);
        }
        break;
      }

      case 'TRAVELING_TO_PICK': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (arrived) {
          const stop = worker.pickQueue[0];
          if (stop) {
            const order = state.orders[stop.orderId];
            if (order && order.status === 'ASSIGNED') {
              order.status = 'PICKING';
            }
          }
          worker.state = 'PICKING';
          const baseDwell =
            worker.kind === 'AMR' ? AMR_DWELL_SEC : PICKER_DWELL_SEC;
          worker.dwellTimerSec = baseDwell + scannerLag;
        }
        break;
      }

      case 'PICKING': {
        worker.dwellTimerSec -= dtSeconds;
        if (worker.dwellTimerSec > 0) break;

        const stop = worker.pickQueue.shift();
        if (stop) {
          const triggerGhost =
            !stop.reallocated &&
            (state.pendingManualGhostStock ||
              (state.chaos.ghostStockRate > 0 &&
                nextSeededRandom(state) < state.chaos.ghostStockRate));

          if (triggerGhost) {
            state.pendingManualGhostStock = false;
            handleGhostStockException(state, worker, stop);
            break;
          }

          const bin = state.bins[stop.binId];
          const order = state.orders[stop.orderId];
          if (bin) {
            const { picked } = deductFromBin(
              state,
              bin,
              stop.qty,
              state.wms.allocationStrategy
            );
            worker.unitsPicked += picked;
            state.totalUnitsPicked += picked;
            if (order) {
              const line = order.lines.find((l) => l.sku === stop.sku);
              if (line) line.pickedQty += picked;
            }
          }
        }

        if (worker.pickQueue.length > 0) {
          const nextStop = worker.pickQueue[0];
          const nextPath = findRoute(
            state.grid,
            { x: Math.round(worker.x), y: Math.round(worker.y) },
            nextStop.accessPoint,
            state.wms.routingAlgorithm,
            state.heatmap
          );
          if (nextPath.length > 0) {
            worker.path = nextPath;
            worker.pathIndex = 0;
            worker.state = 'TRAVELING_TO_PICK';
          } else {
            worker.state = 'BLOCKED';
          }
        } else {
          const packStation = selectLeastBusyPackStation(state);
          const packPath = findRoute(
            state.grid,
            { x: Math.round(worker.x), y: Math.round(worker.y) },
            packStation.accessPoint,
            state.wms.routingAlgorithm,
            state.heatmap
          );
          if (packPath.length > 0) {
            worker.targetPackStationId = packStation.id;
            worker.path = packPath;
            worker.pathIndex = 0;
            worker.state = 'TRAVELING_TO_PACK';
          } else {
            worker.state = 'BLOCKED';
          }
        }
        break;
      }

      case 'TRAVELING_TO_PACK': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (!arrived) break;

        const ps = state.packStations.find(
          (p) => p.id === worker.targetPackStationId
        );
        const orderCount = Math.max(1, worker.activeOrderIds.length);
        const amortizedTravel = worker.currentOrderTravelCells / orderCount;

        for (const orderId of worker.activeOrderIds) {
          const order = state.orders[orderId];
          if (!order) continue;

          if (order.pendingZoneCount > 0) {
            order.travelDistanceCells += amortizedTravel;
            order.pendingZoneCount -= 1;
            if (order.pendingZoneCount === 0) {
              order.status = 'PACKING';
              order.packStationId = ps?.id;
              if (ps) ps.queueOrderIds.push(orderId);
            }
          } else {
            order.status = 'PACKING';
            order.packStationId = ps?.id;
            order.travelDistanceCells = amortizedTravel;
            if (ps) ps.queueOrderIds.push(orderId);
          }
        }

        appendEvent(
          state,
          'PICK_COMPLETED',
          `${worker.label} dropped ${worker.activeOrderIds.join(', ')} at ${ps?.label ?? 'Pack'}`,
          worker.activeOrderIds[0]
        );

        worker.activeOrderIds = [];
        worker.targetPackStationId = undefined;

        const homePath = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          worker.homePoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (homePath.length > 1) {
          worker.path = homePath;
          worker.pathIndex = 0;
          worker.state = 'RETURNING';
        } else {
          worker.path = [];
          worker.pathIndex = 0;
          worker.state = 'IDLE';
        }
        break;
      }

      case 'PACKING': {
        worker.state = 'IDLE';
        break;
      }

      case 'TRAVELING_TO_RECEIVING': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (arrived) {
          worker.state = 'RECEIVING';
          worker.dwellTimerSec = 0.55;
        }
        break;
      }

      case 'RECEIVING': {
        worker.dwellTimerSec -= dtSeconds;
        if (worker.dwellTimerSec > 0) break;
        const task = worker.activeReceivingTask;
        if (!task) {
          worker.state = 'IDLE';
          break;
        }
        worker.carryingPallet = true;
        const path = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          task.stagingPoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (path.length > 0) {
          worker.path = path;
          worker.pathIndex = 0;
          worker.state = 'STAGING_PALLET';
        } else {
          worker.state = 'BLOCKED';
        }
        break;
      }

      case 'STAGING_PALLET': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (!arrived) break;
        const task = worker.activeReceivingTask;
        if (task) {
          const slot =
            state.stagingSlots.find((s) => s.id === task.stagingSlotId) ??
            state.stagingSlots[0];
          if (slot) {
            const room = Math.max(0, slot.capacity - slot.units);
            const deposited = Math.min(room, task.units);
            slot.units += deposited;
            state.putawayBufferUnits += deposited;
            appendEvent(
              state,
              'INBOUND_RECEIVED',
              `${worker.label} staged +${deposited}u pallet at ${slot.id}`,
              slot.id
            );
          }
          worker.palletsMoved = (worker.palletsMoved ?? 0) + 1;
        }
        worker.carryingPallet = false;
        worker.activeReceivingTask = null;

        const homePath = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          worker.homePoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (homePath.length > 1) {
          worker.path = homePath;
          worker.pathIndex = 0;
          worker.state = 'RETURNING';
        } else {
          worker.path = [];
          worker.pathIndex = 0;
          worker.state = 'IDLE';
        }
        break;
      }

      case 'TRAVELING_TO_STAGING': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (!arrived) break;
        const task = worker.activePutawayTask;
        if (!task) {
          worker.state = 'IDLE';
          break;
        }
        const slot = task.stagingSlotId
          ? state.stagingSlots.find((s) => s.id === task.stagingSlotId)
          : state.stagingSlots.find((s) => s.units > 0);
        let pickedUnits = task.units;
        if (slot && slot.units > 0) {
          pickedUnits = Math.min(task.units, slot.units);
          slot.units -= pickedUnits;
          state.putawayBufferUnits = Math.max(
            0,
            state.putawayBufferUnits - pickedUnits
          );
        } else if (state.putawayBufferUnits > 0) {
          pickedUnits = Math.min(task.units, state.putawayBufferUnits);
          state.putawayBufferUnits -= pickedUnits;
        } else {
          // Emergency floor reserve when staging is depleted
          pickedUnits = Math.min(task.units, 14);
        }
        task.units = pickedUnits;
        worker.carryingPallet = true;

        const binPath = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          task.binAccessPoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (binPath.length > 0) {
          worker.path = binPath;
          worker.pathIndex = 0;
          worker.state = 'PUTAWAY_TRAVEL';
        } else {
          worker.state = 'BLOCKED';
        }
        break;
      }

      case 'PUTAWAY_TRAVEL': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (arrived) {
          worker.state = 'RESTOCKING';
          worker.dwellTimerSec = 0.65;
        }
        break;
      }

      case 'RESTOCKING': {
        worker.dwellTimerSec -= dtSeconds;
        if (worker.dwellTimerSec > 0) break;
        const task = worker.activePutawayTask;
        if (task) {
          const bin = state.bins[task.binId];
          if (bin) {
            const space = Math.max(0, bin.capacity - bin.totalQty);
            const added = Math.min(space, Math.max(8, task.units));
            if (added > 0) {
              bin.lots.push({
                lotId: `LOT-FLT${state.tick}-${bin.code}`,
                expiryDay: 42 + (state.tick % 28),
                receivedTick: state.tick + 500,
                quantity: added,
              });
              bin.totalQty += added;
            }
            bin.needsRestock = false;
            bin.restockInProgress = false;
            appendEvent(
              state,
              'MANUAL_RESTOCK',
              `${worker.label} stocked ${bin.code} (+${added}u)`,
              bin.id
            );
          }
          worker.palletsMoved = (worker.palletsMoved ?? 0) + 1;
        }
        worker.carryingPallet = false;
        worker.activePutawayTask = null;

        const homePath = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          worker.homePoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (homePath.length > 1) {
          worker.path = homePath;
          worker.pathIndex = 0;
          worker.state = 'RETURNING';
        } else {
          worker.path = [];
          worker.pathIndex = 0;
          worker.state = 'IDLE';
        }
        break;
      }

      case 'TRAVELING_TO_CONVEYOR': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (arrived) {
          worker.state = 'PICKING_PARCEL';
          worker.dwellTimerSec = 0.14;
        }
        break;
      }

      case 'PICKING_PARCEL': {
        worker.dwellTimerSec -= dtSeconds;
        if (worker.dwellTimerSec > 0) break;
        const task = worker.activeOutboundTask;
        if (!task) {
          worker.state = 'IDLE';
          break;
        }
        worker.carryingPallet = true;
        const dockPath = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          task.dockApronPoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (dockPath.length > 0) {
          worker.path = dockPath;
          worker.pathIndex = 0;
          worker.state = 'LOADING_TRAVEL';
        } else {
          worker.state = 'BLOCKED';
        }
        break;
      }

      case 'LOADING_TRAVEL': {
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (arrived) {
          worker.state = 'LOADING_TRUCK';
          worker.dwellTimerSec = 0.18;
        }
        break;
      }

      case 'LOADING_TRUCK': {
        worker.dwellTimerSec -= dtSeconds;
        if (worker.dwellTimerSec > 0) break;
        const task = worker.activeOutboundTask;
        if (task) {
          const order = state.orders[task.orderId];
          const dock = state.outboundDocks.find((d) => d.id === task.dockId);
          if (
            dock &&
            dock.delayed &&
            dock.stagedOrderIds.length >= dock.stagingCapacity
          ) {
            worker.dwellTimerSec = 0.2;
            break;
          }
          if (order && dock) {
            completeOutboundLoad(state, order, dock, worker.label);
          }
          worker.palletsMoved = (worker.palletsMoved ?? 0) + 1;
        }
        worker.carryingPallet = false;
        worker.activeOutboundTask = null;

        if (state.outboundLoadTasks.length > 0) {
          worker.path = [];
          worker.pathIndex = 0;
          worker.state = 'IDLE';
          break;
        }

        const homePath = findRoute(
          state.grid,
          { x: Math.round(worker.x), y: Math.round(worker.y) },
          worker.homePoint,
          state.wms.routingAlgorithm,
          state.heatmap
        );
        if (homePath.length > 1) {
          worker.path = homePath;
          worker.pathIndex = 0;
          worker.state = 'RETURNING';
        } else {
          worker.path = [];
          worker.pathIndex = 0;
          worker.state = 'IDLE';
        }
        break;
      }

      case 'RETURNING': {
        const hasWork =
          worker.kind === 'PALLET_JACK'
            ? state.receivingTasks.length > 0
            : worker.kind === 'FORKLIFT'
              ? state.putawayTasks.length > 0
              : worker.kind === 'DOCK_LOADER'
                ? state.outboundLoadTasks.length > 0
                : state.queuedOrderIds.length > 0 ||
                  state.zoneTaskQueues[worker.assignedZone].length > 0;
        if (hasWork) {
          worker.state = 'IDLE';
          worker.path = [];
          worker.pathIndex = 0;
          break;
        }
        const arrived = advanceWorkerAlongPath(state, worker, dtSeconds);
        if (arrived) {
          worker.path = [];
          worker.pathIndex = 0;
          worker.state = 'IDLE';
        }
        break;
      }
    }
  }
}

function getTargetDockForOrder(
  state: SimulationState,
  order: Order
) {
  if (order.priority === 'EXPRESS') {
    const expressDocks = state.outboundDocks.filter(
      (d) => d.priority === 'EXPRESS'
    );
    if (expressDocks.length > 0) {
      return expressDocks[
        Math.floor(nextSeededRandom(state) * expressDocks.length)
      ];
    }
  }
  const standardDocks = state.outboundDocks.filter(
    (d) => d.priority === 'STANDARD'
  );
  const freightDocks = state.outboundDocks.filter(
    (d) => d.priority === 'FREIGHT'
  );
  if (nextSeededRandom(state) < 0.8 && standardDocks.length > 0) {
    return standardDocks[0];
  }
  return freightDocks[0] ?? state.outboundDocks[state.outboundDocks.length - 1];
}

function interpolatePolyline(waypoints: Point[], progress: number): Point {
  if (waypoints.length === 0) return { x: 0, y: 0 };
  if (waypoints.length === 1 || progress <= 0) return waypoints[0];
  if (progress >= 1) return waypoints[waypoints.length - 1];

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = Math.hypot(
      waypoints[i + 1].x - waypoints[i].x,
      waypoints[i + 1].y - waypoints[i].y
    );
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen <= 0) return waypoints[waypoints.length - 1];

  let targetDist = progress * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const segLen = segLens[i];
    if (targetDist <= segLen || i === segLens.length - 1) {
      const t = segLen > 0 ? Math.min(1, Math.max(0, targetDist / segLen)) : 1;
      return {
        x: waypoints[i].x + (waypoints[i + 1].x - waypoints[i].x) * t,
        y: waypoints[i].y + (waypoints[i + 1].y - waypoints[i].y) * t,
      };
    }
    targetDist -= segLen;
  }
  return waypoints[waypoints.length - 1];
}

function completeOutboundLoad(
  state: SimulationState,
  order: Order,
  dock: OutboundDock,
  loaderLabel: string
): void {
  if (order.status === 'SHIPPED') return;

  if (state.manualOperations) {
    if (!dock.delayed) {
      const loadedTruck = loadOrderIntoDockedTruck(state, dock.id, order.id);
      if (loadedTruck) {
        order.status = 'STAGED';
        appendEvent(
          state,
          'PACK_COMPLETED',
          `${loaderLabel} loaded ${order.id} onto ${loadedTruck.label} at ${dock.label}`,
          order.id
        );
        return;
      }
    }

    order.status = 'STAGED';
    if (!dock.stagedOrderIds.includes(order.id)) {
      dock.stagedOrderIds.push(order.id);
    }
    return;
  }

  // Free Sandbox auto-dispatch flow
  const fullWaitingTruck = state.trucks.some(
    (t) =>
      t.direction === 'OUTBOUND' &&
      t.dockId === dock.id &&
      t.phase === 'DOCKED' &&
      t.awaitingAction === 'DISPATCH' &&
      t.cargoCount >= t.cargoCapacity
  );

  if (dock.delayed || fullWaitingTruck) {
    order.status = 'STAGED';
    if (!dock.stagedOrderIds.includes(order.id)) {
      dock.stagedOrderIds.push(order.id);
    }
    return;
  }

  const { cycleTime, slaMet } = finalizeOrderShipment(state, order, dock);
  appendEvent(
    state,
    'ORDER_SHIPPED',
    `${loaderLabel} loaded & shipped ${order.id} via ${dock.label} (${cycleTime.toFixed(1)}s${slaMet ? '' : ' · SLA Late'})`,
    order.id
  );
}

function stepPackStations(state: SimulationState, dtSeconds: number): void {
  const scannerLag = getScannerLagSec(state);

  for (const ps of state.packStations) {
    if (ps.jammed || ps.printerError) {
      continue;
    }

    if (!ps.activeOrderId && ps.queueOrderIds.length > 0) {
      ps.activeOrderId = ps.queueOrderIds.shift();
      ps.packTimerSec = ps.packDurationSec + scannerLag;
    }

    if (!ps.activeOrderId) continue;

    ps.packTimerSec -= dtSeconds;
    if (ps.packTimerSec > 0) continue;

    const order = state.orders[ps.activeOrderId];
    if (!order) {
      ps.activeOrderId = undefined;
      ps.packTimerSec = 0;
      continue;
    }

    const dock =
      order.dockId
        ? (state.outboundDocks.find((d) => d.id === order.dockId) ??
          getTargetDockForOrder(state, order))
        : getTargetDockForOrder(state, order);
    order.dockId = dock.id;

    // Backpressure stall if target dock cannot accept more staged orders
    const fullWaitingTruck =
      state.manualOperations &&
      !dock.delayed &&
      state.trucks.some(
        (t) =>
          t.direction === 'OUTBOUND' &&
          t.dockId === dock.id &&
          t.phase === 'DOCKED' &&
          t.awaitingAction === 'DISPATCH' &&
          t.cargoCount >= t.cargoCapacity
      );

    const inFlightToDock =
      state.conveyorParcels.filter((p) => p.dockId === dock.id).length +
      state.outboundLoadTasks.filter((t) => t.dockId === dock.id).length +
      state.workers.filter((w) => w.activeOutboundTask?.dockId === dock.id)
        .length;

    if (
      (dock.delayed || fullWaitingTruck) &&
      dock.stagedOrderIds.length + inFlightToDock >= dock.stagingCapacity
    ) {
      ps.packTimerSec = 0;
      continue;
    }

    // Release pack station and induct carton onto motorized outfeed conveyor
    order.status = 'STAGED';
    ps.activeOrderId = undefined;
    ps.packTimerSec = 0;
    ps.ordersPacked += 1;

    const dockMidY = Math.round((dock.yStart + dock.yEnd) / 2);
    const waypoints: Point[] = [
      { x: ps.x + ps.width, y: ps.y },
      { x: 39, y: ps.y },
      { x: 39, y: dockMidY },
    ];
    state.nextChoreSeq += 1;
    const parcel: ConveyorParcel = {
      id: `PCL-${state.nextChoreSeq}`,
      orderId: order.id,
      packStationId: ps.id,
      dockId: dock.id,
      priority: order.priority,
      waypoints,
      progress: 0,
      durationSec: 0.75,
      x: waypoints[0].x,
      y: waypoints[0].y,
    };
    state.conveyorParcels.push(parcel);
  }
}

function stepConveyors(state: SimulationState, dtSeconds: number): void {
  if (state.conveyorParcels.length === 0) return;
  if (state.networkHub.status === 'OUTAGE') return;

  const stillInTransit: ConveyorParcel[] = [];
  for (const parcel of state.conveyorParcels) {
    const srcPack = state.packStations.find(
      (p) => p.id === parcel.packStationId
    );
    if ((srcPack?.jammed || srcPack?.printerError) && parcel.progress < 0.25) {
      stillInTransit.push(parcel);
      continue;
    }

    const nextProgress = Math.min(
      1,
      parcel.progress + dtSeconds / Math.max(0.2, parcel.durationSec)
    );
    const nextPos = interpolatePolyline(parcel.waypoints, nextProgress);

    let blockedByLeader = false;
    if (parcel.progress < 0.92) {
      for (const other of state.conveyorParcels) {
        if (other.id === parcel.id || other.progress <= parcel.progress) {
          continue;
        }
        if (Math.hypot(other.x - nextPos.x, other.y - nextPos.y) < 0.6) {
          blockedByLeader = true;
          break;
        }
      }
    }

    if (blockedByLeader) {
      stillInTransit.push(parcel);
      continue;
    }

    parcel.progress = nextProgress;
    parcel.x = nextPos.x;
    parcel.y = nextPos.y;

    if (parcel.progress >= 1) {
      const dock = state.outboundDocks.find((d) => d.id === parcel.dockId);
      const dockMidY = dock ? Math.round((dock.yStart + dock.yEnd) / 2) : Math.round(nextPos.y);
      state.nextChoreSeq += 1;
      state.outboundLoadTasks.push({
        id: `OUT-${state.nextChoreSeq}`,
        orderId: parcel.orderId,
        dockId: parcel.dockId,
        pickupPoint: { x: 39, y: dockMidY },
        dockApronPoint: { x: 40, y: dockMidY },
      });
    } else {
      stillInTransit.push(parcel);
    }
  }
  state.conveyorParcels = stillInTransit;
}

function updateHeatmap(state: SimulationState, dtSeconds: number): void {
  const decay = Math.exp(-HEATMAP_DECAY_PER_SEC * dtSeconds);
  for (let y = 0; y < state.height; y++) {
    const row = state.heatmap[y];
    for (let x = 0; x < state.width; x++) {
      const val = row[x];
      if (val > 0.01) {
        row[x] = val * decay;
      } else if (val !== 0) {
        row[x] = 0;
      }
    }
  }
}

function computeMetrics(state: SimulationState): MetricsSnapshot {
  const allOrders = Object.values(state.orders);
  const zoneQueuedOrders = new Set<string>();
  for (const z of STORAGE_ZONES) {
    for (const t of state.zoneTaskQueues[z]) {
      zoneQueuedOrders.add(t.orderId);
    }
  }

  const ordersQueued =
    state.queuedOrderIds.length +
    state.waveBufferOrderIds.length +
    state.backpressureBufferOrderIds.length +
    zoneQueuedOrders.size;
  let ordersPicking = 0;
  let ordersPacking = 0;
  let ordersShipped = 0;
  let overdueUnshipped = 0;

  for (const o of allOrders) {
    if (o.status === 'ASSIGNED' || o.status === 'PICKING') {
      if (!zoneQueuedOrders.has(o.id)) ordersPicking += 1;
    } else if (o.status === 'PACKING' || o.status === 'STAGED') {
      ordersPacking += 1;
    } else if (o.status === 'SHIPPED') {
      ordersShipped += 1;
    }

    if (o.status !== 'SHIPPED' && state.simSeconds > o.slaDueSec) {
      overdueUnshipped += 1;
    }
  }

  const uph =
    state.simSeconds > 1
      ? Math.round((state.totalUnitsPicked / state.simSeconds) * 3600)
      : 0;

  let avgCycleTimeSec = 0;
  let p95CycleTimeSec = 0;
  if (state.completedCycleTimesSec.length > 0) {
    const sum = state.completedCycleTimesSec.reduce((a, b) => a + b, 0);
    avgCycleTimeSec = sum / state.completedCycleTimesSec.length;
    const sorted = [...state.completedCycleTimesSec].sort((a, b) => a - b);
    const p95Idx = Math.min(
      sorted.length - 1,
      Math.floor(sorted.length * 0.95)
    );
    p95CycleTimeSec = sorted[p95Idx];
  }

  const effectiveSlaTotal =
    state.slaTotalCount + (state.manualOperations ? overdueUnshipped : 0);
  const slaCompliancePct =
    effectiveSlaTotal > 0 ? (state.slaMetCount / effectiveSlaTotal) * 100 : 100;

  const avgTravelDistanceM =
    state.completedTravelCells.length > 0
      ? (state.completedTravelCells.reduce((a, b) => a + b, 0) /
          state.completedTravelCells.length) *
        METERS_PER_CELL
      : 0;

  const activeWorkers = state.workers.filter((w) => w.state !== 'IDLE').length;
  const blockedWorkers = state.workers.filter(
    (w) => w.state === 'BLOCKED'
  ).length;
  const totalBusy = state.workers.reduce((sum, w) => sum + w.busySec, 0);
  const fleetUtilizationPct =
    state.simSeconds > 0 && state.workers.length > 0
      ? Math.min(100, (totalBusy / (state.simSeconds * state.workers.length)) * 100)
      : 0;

  let dlqPending = 0;
  let dlqRecovered = 0;
  for (const entry of state.dlq) {
    if (entry.status === 'PENDING') dlqPending += 1;
    else dlqRecovered += 1;
  }

  const blockedAisles = state.chaos.blockedCells.length;
  const activeExceptions = blockedWorkers + dlqPending;
  const lowStockBins = state.binList.filter(
    (b) => b.totalQty < Math.ceil(b.capacity * 0.25)
  ).length;

  return {
    uph,
    avgCycleTimeSec,
    p95CycleTimeSec,
    slaCompliancePct,
    avgTravelDistanceM,
    fleetUtilizationPct,
    activeWorkers,
    totalWorkers: state.workers.length,
    ordersQueued,
    ordersPicking,
    ordersPacking,
    ordersShipped,
    unitsPicked: state.totalUnitsPicked,
    activeExceptions,
    dlqPending,
    dlqRecovered,
    blockedAisles,
    backpressureActive: state.backpressureBufferOrderIds.length > 0,
    inboundTrucksReceived: state.inboundTrucksReceived,
    outboundTrucksDispatched: state.outboundTrucksDispatched,
    lowStockBins,
    manualRestocksCompleted: state.manualRestocksCompleted,
    pendingManualActions: state.manualPrompts.filter(
      (p) => !p.resolving && !p.statusOnly
    ).length,
    putawayBufferUnits: state.putawayBufferUnits,
    conveyorParcelsInTransit: state.conveyorParcels.length,
  };
}

export function releaseWaveNow(state: SimulationState): number {
  const count = state.waveBufferOrderIds.length;
  state.wms.waveCountdownSec = state.wms.waveIntervalSec;
  if (count === 0) return 0;

  const released = state.waveBufferOrderIds.splice(0, count);
  for (const oid of released) {
    const order = state.orders[oid];
    if (order) {
      insertOrderInQueue(state, order);
    }
  }

  appendEvent(
    state,
    'WAVE_RELEASED',
    `Wave released · ${count} order${count > 1 ? 's' : ''} dispatched to floor`
  );
  return count;
}

export function setOrderRate(state: SimulationState, rate: number): void {
  if (state.missionRules?.orderRateLocked) return;
  const minRate = state.missionRules?.minOrderRate ?? 6;
  const maxRate = state.missionRules?.maxOrderRate ?? 40;
  state.orderRatePerMin = Math.max(minRate, Math.min(maxRate, rate));
}

export function setPickingStrategy(
  state: SimulationState,
  strategy: PickingStrategy
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedPicking.includes(strategy)
  ) {
    return;
  }
  if (state.wms.pickingStrategy === strategy) return;
  const previous = state.wms.pickingStrategy;
  state.wms.pickingStrategy = strategy;

  if (previous === 'WAVE' && state.waveBufferOrderIds.length > 0) {
    releaseWaveNow(state);
  }

  if (strategy === 'WAVE') {
    state.wms.waveCountdownSec = state.wms.waveIntervalSec;
  }

  appendEvent(
    state,
    'ORDER_ASSIGNED',
    `Picking strategy switched to ${strategy}`
  );
}

export function setAllocationStrategy(
  state: SimulationState,
  strategy: AllocationStrategy
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedAllocation.includes(strategy)
  ) {
    return;
  }
  if (state.wms.allocationStrategy === strategy) return;
  state.wms.allocationStrategy = strategy;
  appendEvent(
    state,
    'ORDER_ASSIGNED',
    `Allocation rule switched to ${strategy}`
  );
}

export function setRoutingAlgorithm(
  state: SimulationState,
  algorithm: RoutingAlgorithm
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedRouting.includes(algorithm)
  ) {
    return;
  }
  if (state.wms.routingAlgorithm === algorithm) return;
  state.wms.routingAlgorithm = algorithm;
  appendEvent(
    state,
    'ORDER_ASSIGNED',
    `Routing engine switched to ${algorithm}`
  );
}

export function runAutoReslot(state: SimulationState): ReslotReport | null {
  if (
    state.missionRules &&
    (!state.missionRules.allowAutoReslot ||
      state.reslotsUsed >= state.missionRules.maxReslotsPerShift)
  ) {
    return null;
  }
  const report = optimizeAbcSlotting(state);
  state.reslotsUsed += 1;
  appendEvent(
    state,
    'SLOTTING_OPTIMIZED',
    `ABC Auto-Reslot moved ${report.movedBins} bins (${report.beforeAvgDistM}m → ${report.afterAvgDistM}m, -${report.estimatedSavingsPct}%)`
  );
  return report;
}

export function runSimulateDrift(state: SimulationState): void {
  if (state.missionRules !== null) return;
  simulateSlottingDrift(state);
  appendEvent(
    state,
    'REPLENISHED',
    'Slotting drift restored (mixed Class A/B/C across zones)'
  );
}

export function toggleScannerLatency(state: SimulationState): void {
  if (state.missionRules && !state.missionRules.allowManualFaultInjection) {
    return;
  }
  const next = state.chaos.scannerLatencyMs > 0 ? 0 : 2200;
  state.chaos.scannerLatencyMs = next;
  appendEvent(
    state,
    'CHAOS_INJECTED',
    next > 0
      ? `Chaos: Scanner/API p99 latency spike (+${next}ms)`
      : 'Chaos cleared: Scanner/API latency restored'
  );
}

export function toggleGhostStock(state: SimulationState): void {
  if (state.missionRules && !state.missionRules.allowManualFaultInjection) {
    return;
  }
  const next = state.chaos.ghostStockRate > 0 ? 0 : 0.25;
  state.chaos.ghostStockRate = next;
  appendEvent(
    state,
    'CHAOS_INJECTED',
    next > 0
      ? 'Chaos: Ghost Stock discrepancy rate set to 25%'
      : 'Chaos cleared: Inventory accuracy restored'
  );
}

export function triggerGhostStockNow(state: SimulationState): void {
  if (state.missionRules && !state.missionRules.allowManualFaultInjection) {
    return;
  }
  state.pendingManualGhostStock = true;
  appendEvent(
    state,
    'CHAOS_INJECTED',
    'Chaos: Armed Ghost Stock short-pick on next bin confirmation'
  );
}

export function toggleFlashSale(state: SimulationState): void {
  if (state.missionRules && !state.missionRules.allowManualFaultInjection) {
    return;
  }
  state.chaos.flashSaleActive = !state.chaos.flashSaleActive;
  appendEvent(
    state,
    'CHAOS_INJECTED',
    state.chaos.flashSaleActive
      ? 'Chaos: Flash Sale 3x order intake surge activated'
      : 'Chaos cleared: Order intake normalized (1x)'
  );
}

export function toggleDockDelay(state: SimulationState, dockId: string): void {
  const dock = state.outboundDocks.find((d) => d.id === dockId);
  if (!dock) return;
  if (state.missionRules) {
    if (!dock.delayed && !state.missionRules.allowManualFaultInjection) return;
    if (dock.delayed && !state.missionRules.allowClearDockDelay) return;
  }
  const nextDelayed = !dock.delayed;
  const flushed = setDockDelayed(state, dockId, nextDelayed);
  appendEvent(
    state,
    nextDelayed ? 'CHAOS_INJECTED' : 'ORDER_SHIPPED',
    nextDelayed
      ? `Chaos: Outbound ${dock.label} (${dock.id}) carrier delayed`
      : `${dock.label} (${dock.id}) cleared · flushed ${flushed} staged order${flushed === 1 ? '' : 's'}`
  );
}

export function toggleResilience(
  state: SimulationState,
  key: keyof ResilienceConfig
): void {
  if (
    state.missionRules &&
    !state.missionRules.allowedGuardrails.includes(key)
  ) {
    return;
  }
  state.resilience[key] = !state.resilience[key];
  const enabled = state.resilience[key];

  if (key === 'dynamicRerouting' && enabled) {
    const recovered = rerouteAllBlockedWorkers(state);
    appendEvent(
      state,
      'DLQ_RECOVERED',
      `Dynamic Rerouting enabled · rerouted ${recovered} blocked worker${recovered === 1 ? '' : 's'}`
    );
    return;
  }

  if (key === 'idempotentRetryDlq' && enabled) {
    const retried = retryPendingDlqEntries(state);
    appendEvent(
      state,
      'DLQ_RECOVERED',
      `Idempotent Retry + DLQ enabled · recovered ${retried} pending exception${retried === 1 ? '' : 's'}`
    );
    return;
  }

  if (key === 'waveBackpressure' && !enabled) {
    drainBackpressureBuffer(state);
  }

  appendEvent(
    state,
    'SCENARIO_LOADED',
    `Guardrail ${key} ${enabled ? 'ENABLED' : 'DISABLED'}`
  );
}

export function setAllResilience(
  state: SimulationState,
  enabled: boolean
): void {
  const allowed: Array<keyof ResilienceConfig> = state.missionRules
    ? state.missionRules.allowedGuardrails
    : ['waveBackpressure', 'dynamicRerouting', 'idempotentRetryDlq'];

  if (allowed.length === 0) return;

  for (const key of allowed) {
    state.resilience[key] = enabled;
  }

  if (enabled) {
    const rerouted = allowed.includes('dynamicRerouting')
      ? rerouteAllBlockedWorkers(state)
      : 0;
    const retried = allowed.includes('idempotentRetryDlq')
      ? retryPendingDlqEntries(state)
      : 0;
    appendEvent(
      state,
      'DLQ_RECOVERED',
      `Unlocked resilience guardrails ENABLED (rerouted ${rerouted}, DLQ recovered ${retried})`
    );
  } else {
    if (allowed.includes('waveBackpressure')) {
      drainBackpressureBuffer(state);
    }
    appendEvent(
      state,
      'CHAOS_INJECTED',
      'Unlocked resilience guardrails DISABLED'
    );
  }
}

export function runToggleAisleBlock(
  state: SimulationState,
  x: number,
  y: number
): 'BLOCKED' | 'CLEARED' | 'IGNORED' {
  if (state.missionRules && !state.missionRules.allowManualFaultInjection) {
    if (state.grid[y]?.[x]?.type !== 'BLOCKED') {
      return 'IGNORED';
    }
  }
  const res = toggleAisleBlock(state, x, y);
  if (res === 'BLOCKED') {
    appendEvent(state, 'AISLE_BLOCKED', `Aisle blocked at (${x}, ${y})`);
  } else if (res === 'CLEARED') {
    appendEvent(state, 'AISLE_CLEARED', `Aisle cleared at (${x}, ${y})`);
  }
  return res;
}

export function runDropRandomHazard(state: SimulationState): Point | null {
  if (state.missionRules && !state.missionRules.allowManualFaultInjection) {
    return null;
  }
  const pt = dropRandomAisleBlock(state);
  if (pt) {
    appendEvent(
      state,
      'AISLE_BLOCKED',
      `Hazard cone dropped in picking aisle (${pt.x}, ${pt.y})`
    );
  }
  return pt;
}

export function runClearAllHazards(state: SimulationState): number {
  const cleared = clearAllBlockedAisles(state);
  if (cleared > 0) {
    appendEvent(
      state,
      'AISLE_CLEARED',
      `Cleared ${cleared} blocked aisle hazard${cleared === 1 ? '' : 's'}`
    );
  }
  return cleared;
}

export function runRetryDlq(state: SimulationState): number {
  if (state.missionRules && !state.missionRules.allowRetryDlq) {
    return 0;
  }
  const count = retryPendingDlqEntries(state);
  if (count > 0) {
    appendEvent(
      state,
      'DLQ_RETRY',
      `Manually retried & recovered ${count} DLQ exception${count === 1 ? '' : 's'}`
    );
  }
  return count;
}

export function runDispatchSupplyTruck(
  state: SimulationState,
  bypassRules = false
): boolean {
  if (
    !bypassRules &&
    state.missionRules &&
    (!state.missionRules.allowSupplyDispatch ||
      state.supplyDispatchesUsed >=
        state.missionRules.maxSupplyDispatchesPerShift)
  ) {
    return false;
  }
  const truck = dispatchInboundSupplyTruck(state);
  if (truck) {
    if (!bypassRules) {
      state.supplyDispatchesUsed += 1;
    }
    appendEvent(
      state,
      'INBOUND_TRUCK_ARRIVED',
      `Manager dispatched supply truck ${truck.label} to ${truck.dockId}`,
      truck.id
    );
    return true;
  }
  return false;
}

function autopilotGerundBadge(kind: IncidentKind): string {
  switch (kind) {
    case 'PACK_JAM':
      return 'FIXING';
    case 'PRINT_ERROR':
      return 'REPAIRING';
    case 'NETWORK_OUTAGE':
      return 'CALLING INFRA';
    case 'SCANNER_FAULT':
      return 'REBOOTING RF';
    case 'AISLE_HAZARD':
      return 'CLEARING';
  }
}

export function setSandboxOperationMode(
  state: SimulationState,
  mode: SandboxOperationMode
): void {
  const isManual = mode === 'MANUAL';
  state.manualOperations = isManual;

  if (!isManual) {
    // Transition pending manual prompts smoothly into autonomous operations
    for (const trk of state.trucks) {
      if (trk.direction === 'INBOUND' && trk.awaitingAction === 'UNLOAD') {
        trk.awaitingAction = null;
        trk.dwellTimerSec = 0;
        enqueueReceivingTasksForTruck(state, trk.dockId, 60, 2);
      } else if (
        trk.direction === 'OUTBOUND' &&
        trk.awaitingAction === 'DISPATCH'
      ) {
        trk.awaitingAction = null;
        trk.dispatchReason = null;
        trk.dispatchingTimerSec = 1.5;
      }
    }
    state.activeRestockPromptBinIds = [];
    assignMachineChores(state);
    appendEvent(
      state,
      'SCENARIO_LOADED',
      'Sandbox mode switched to AUTOPILOT — warehouse operating autonomously'
    );
  } else {
    // Seed a few low-stock opportunities if none currently exist so Manual mode feels active immediately
    const hasLow = state.binList.some(
      (b) => !b.restockInProgress && (b.needsRestock || b.totalQty <= 4)
    );
    if (!hasLow) {
      const candidates = [...state.binList]
        .filter((b) => !b.restockInProgress)
        .sort((a, b) => a.totalQty - b.totalQty)
        .slice(0, 3);
      for (const bin of candidates) {
        bin.needsRestock = true;
      }
    }
    state.nextRestockPromptAtSec = 0;
    appendEvent(
      state,
      'SCENARIO_LOADED',
      'Sandbox mode switched to MANUAL — floor popups require operator action'
    );
  }

  rebuildManualPrompts(state);
  state.metrics = computeMetrics(state);
}

export function rebuildManualPrompts(
  state: SimulationState
): ManualActionPrompt[] {
  if (!state.manualOperations) {
    // Autopilot Mode: render calm, non-clickable live operational status pills
    const statusPills: ManualActionPrompt[] = [];

    for (const inc of state.incidents) {
      const gerund = autopilotGerundBadge(inc.kind);
      const isResolving = inc.status === 'RESOLVING';
      const rem = Math.max(1, Math.ceil(inc.remainingSec));
      const progressPct = isResolving
        ? Math.min(
            100,
            Math.max(
              0,
              Math.round(
                ((inc.cooldownSec - inc.remainingSec) / inc.cooldownSec) * 100
              )
            )
          )
        : 8;
      statusPills.push({
        id: `AUTO-INC-${inc.id}`,
        kind: 'RESOLVE_INCIDENT',
        targetId: inc.id,
        label: isResolving ? `${gerund} ${inc.title} · ${rem}s` : `${inc.title}`,
        badgeText: isResolving ? `${gerund} · ${rem}s` : `${gerund}...`,
        x: inc.x,
        y: inc.y,
        severity: isResolving ? 'indigo' : 'rose',
        resolving: true,
        statusOnly: true,
        progressPct,
      });
    }

    for (const trk of state.trucks) {
      if (
        trk.direction === 'INBOUND' &&
        trk.phase === 'DOCKED' &&
        trk.awaitingAction !== 'UNLOAD'
      ) {
        const rem = Math.max(1, Math.ceil(trk.maxDwellSec - trk.dwellTimerSec));
        const pct = Math.min(
          100,
          Math.max(0, Math.round((trk.dwellTimerSec / trk.maxDwellSec) * 100))
        );
        statusPills.push({
          id: `AUTO-UNLOAD-${trk.id}`,
          kind: 'UNLOAD_TRUCK',
          targetId: trk.id,
          label: `Unloading ${trk.label} · ${rem}s`,
          badgeText: `UNLOADING · ${rem}s`,
          x: trk.x + 1.4,
          y: trk.y - 0.9,
          severity: 'indigo',
          resolving: true,
          statusOnly: true,
          progressPct: pct,
        });
      }

      if (
        trk.direction === 'OUTBOUND' &&
        trk.phase === 'DOCKED' &&
        trk.dispatchingTimerSec !== undefined
      ) {
        const rem = Math.max(1, Math.ceil(trk.dispatchingTimerSec));
        const pct = Math.min(
          100,
          Math.max(0, Math.round(((1.5 - trk.dispatchingTimerSec) / 1.5) * 100))
        );
        statusPills.push({
          id: `AUTO-DISP-${trk.id}`,
          kind: 'DISPATCH_TRUCK',
          targetId: trk.id,
          label: `Dispatching ${trk.label} · ${rem}s`,
          badgeText: `DISPATCHING · ${rem}s`,
          x: trk.x + 1.4,
          y: trk.y - 0.9,
          severity: 'emerald',
          resolving: true,
          statusOnly: true,
          progressPct: pct,
        });
      }
    }

    const restockingBins = state.binList
      .filter((b) => b.restockInProgress)
      .slice(0, 3);
    for (const bin of restockingBins) {
      statusPills.push({
        id: `AUTO-RESTOCK-${bin.id}`,
        kind: 'RESTOCK_BIN',
        targetId: bin.id,
        label: `Restocking ${bin.code}`,
        badgeText: 'RESTOCKING',
        x: bin.x + 0.5,
        y: bin.y - 0.4,
        severity: 'amber',
        resolving: true,
        statusOnly: true,
        progressPct: 60,
      });
    }

    state.manualPrompts = statusPills;
    return statusPills;
  }

  const prompts: ManualActionPrompt[] = [];

  // 0. Real-World Active / Resolving Incidents with 5s-9s cooldowns
  const incidentJamStations = new Set<string>();
  const incidentHazardCells = new Set<string>();
  for (const inc of state.incidents) {
    if (inc.kind === 'PACK_JAM') incidentJamStations.add(inc.targetId);
    if (inc.kind === 'AISLE_HAZARD') incidentHazardCells.add(inc.targetId);

    const isResolving = inc.status === 'RESOLVING';
    const rem = Math.max(1, Math.ceil(inc.remainingSec));
    const progressPct = Math.min(
      100,
      Math.max(
        0,
        Math.round(((inc.cooldownSec - inc.remainingSec) / inc.cooldownSec) * 100)
      )
    );
    prompts.push({
      id: `PROMPT-INC-${inc.id}`,
      kind: 'RESOLVE_INCIDENT',
      targetId: inc.id,
      label: isResolving ? `${inc.title} (${rem}s)` : inc.title,
      badgeText: isResolving ? `${inc.resolvingBadge} · ${rem}s` : inc.actionBadge,
      x: inc.x,
      y: inc.y,
      severity: isResolving ? 'indigo' : 'rose',
      resolving: isResolving,
      progressPct,
    });
  }

  // 1. Standalone Pack Station Jams not tracked as an ActiveIncident
  for (const ps of state.packStations) {
    if (ps.jammed && !incidentJamStations.has(ps.id)) {
      prompts.push({
        id: `PROMPT-JAM-${ps.id}`,
        kind: 'CLEAR_PACK_JAM',
        targetId: ps.id,
        label: `Fix ${ps.label} Jam`,
        badgeText: 'FIX JAM',
        x: ps.x + 1,
        y: ps.y - 0.5,
        severity: 'rose',
      });
    }
  }

  // 2. Docked Inbound Trucks awaiting UNLOAD
  for (const trk of state.trucks) {
    if (
      trk.direction === 'INBOUND' &&
      trk.phase === 'DOCKED' &&
      trk.awaitingAction === 'UNLOAD'
    ) {
      prompts.push({
        id: `PROMPT-UNLOAD-${trk.id}`,
        kind: 'UNLOAD_TRUCK',
        targetId: trk.id,
        label: `Unload ${trk.label}`,
        badgeText: 'UNLOAD',
        x: trk.x + 1.4,
        y: trk.y - 0.9,
        severity: 'indigo',
      });
    }
  }

  // 3. Docked Outbound Trucks awaiting DISPATCH (100% full or ≤15s SLA cutoff override)
  for (const trk of state.trucks) {
    if (
      trk.direction === 'OUTBOUND' &&
      trk.phase === 'DOCKED' &&
      trk.awaitingAction === 'DISPATCH' &&
      !trk.delayed
    ) {
      const isCutoff =
        trk.dispatchReason === 'SLA_CUTOFF' &&
        trk.cargoCount < trk.cargoCapacity;
      prompts.push({
        id: `PROMPT-DISPATCH-${trk.id}`,
        kind: 'DISPATCH_TRUCK',
        targetId: trk.id,
        label: isCutoff
          ? `Cutoff Dispatch ${trk.label} (${trk.cargoCount}/${trk.cargoCapacity})`
          : `Dispatch ${trk.label} (${trk.cargoCount}/${trk.cargoCapacity})`,
        badgeText: isCutoff
          ? `CUTOFF (${trk.cargoCount}/${trk.cargoCapacity})`
          : `DISPATCH (${trk.cargoCount}/${trk.cargoCapacity})`,
        x: trk.x + 1.4,
        y: trk.y - 0.9,
        severity: isCutoff ? 'amber' : 'emerald',
      });
    }
  }

  // 4. Low-stock Rack Bins requiring manual RESTOCK (staggered over time, capped at 3 concurrent)
  const restockCapReached = Boolean(
    state.missionRules &&
      state.manualRestocksCompleted >=
        state.missionRules.maxManualRestocksPerShift
  );
  let activeRestockIds: string[] = [];
  if (!restockCapReached) {
    const eligibleBins = state.binList
      .filter((b) => !b.restockInProgress && (b.needsRestock || b.totalQty <= 4))
      .sort((a, b) => a.totalQty - b.totalQty || a.id.localeCompare(b.id));
    const eligibleSet = new Set(eligibleBins.map((b) => b.id));
    activeRestockIds = state.activeRestockPromptBinIds
      .filter((id) => eligibleSet.has(id))
      .slice(0, MAX_CONCURRENT_RESTOCK_PROMPTS);

    if (
      activeRestockIds.length < MAX_CONCURRENT_RESTOCK_PROMPTS &&
      state.simSeconds >= state.nextRestockPromptAtSec
    ) {
      const nextBin = eligibleBins.find((b) => !activeRestockIds.includes(b.id));
      if (nextBin) {
        activeRestockIds.push(nextBin.id);
        state.nextRestockPromptAtSec =
          state.simSeconds + RESTOCK_STAGGER_INTERVAL_SEC;
      }
    }
  }
  state.activeRestockPromptBinIds = activeRestockIds;

  for (const binId of activeRestockIds) {
    const bin = state.bins[binId];
    if (!bin) continue;
    prompts.push({
      id: `PROMPT-RESTOCK-${bin.id}`,
      kind: 'RESTOCK_BIN',
      targetId: bin.id,
      label: `Restock ${bin.code}`,
      badgeText: 'RESTOCK',
      x: bin.x + 0.5,
      y: bin.y - 0.4,
      severity: 'amber',
    });
  }

  // 5. Blocked Aisle Hazards (not already tracked as an ActiveIncident)
  for (const pt of state.chaos.blockedCells) {
    const coord = `${pt.x},${pt.y}`;
    if (incidentHazardCells.has(coord)) continue;
    prompts.push({
      id: `PROMPT-CLEAR-${pt.x}-${pt.y}`,
      kind: 'CLEAR_HAZARD',
      targetId: coord,
      label: `Clear (${pt.x},${pt.y})`,
      badgeText: 'CLEAR',
      x: pt.x + 0.5,
      y: pt.y - 0.4,
      severity: 'rose',
    });
  }

  state.manualPrompts = prompts;
  return prompts;
}

export function executeManualAction(
  state: SimulationState,
  kind: ManualActionKind,
  targetId: string
): boolean {
  switch (kind) {
    case 'RESTOCK_BIN': {
      if (
        state.missionRules &&
        state.manualRestocksCompleted >=
          state.missionRules.maxManualRestocksPerShift
      ) {
        return false;
      }
      const bin = state.bins[targetId];
      if (!bin || bin.restockInProgress) return false;

      bin.restockInProgress = true;
      state.manualRestocksCompleted += 1;
      state.activeRestockPromptBinIds = state.activeRestockPromptBinIds.filter(
        (id) => id !== targetId
      );
      if (state.activeRestockPromptBinIds.length === 0) {
        state.nextRestockPromptAtSec = Math.min(
          Math.max(state.nextRestockPromptAtSec, state.simSeconds),
          state.simSeconds + RESTOCK_AFTER_COMPLETE_COOLDOWN_SEC
        );
      }

      const fullestSlot = [...state.stagingSlots].sort(
        (a, b) => b.units - a.units
      )[0];
      const desired = Math.min(Math.max(12, bin.capacity - bin.totalQty), 24);
      state.nextChoreSeq += 1;
      state.putawayTasks.push({
        id: `PUT-${state.nextChoreSeq}`,
        binId: bin.id,
        binAccessPoint: bin.accessPoint,
        stagingSlotId: fullestSlot?.id ?? null,
        stagingPoint: fullestSlot
          ? { x: fullestSlot.x, y: fullestSlot.y }
          : { x: 8, y: 11 },
        units: desired,
      });

      assignMachineChores(state);
      appendEvent(
        state,
        'MANUAL_RESTOCK',
        `Dispatched Forklift to restock ${bin.code} from ${fullestSlot?.id ?? 'Staging'}`,
        bin.id
      );
      rebuildManualPrompts(state);
      state.metrics = computeMetrics(state);
      return true;
    }

    case 'UNLOAD_TRUCK': {
      const truck = state.trucks.find((t) => t.id === targetId);
      if (!truck || truck.direction !== 'INBOUND' || truck.phase !== 'DOCKED') {
        return false;
      }
      truck.awaitingAction = null;
      enqueueReceivingTasksForTruck(state, truck.dockId, 240, 4);
      assignMachineChores(state);
      appendEvent(
        state,
        'INBOUND_TRUCK_ARRIVED',
        `Unloading authorized for ${truck.label} — EPJ operators staging pallets`,
        truck.id
      );
      rebuildManualPrompts(state);
      state.metrics = computeMetrics(state);
      return true;
    }

    case 'DISPATCH_TRUCK': {
      const truck = state.trucks.find((t) => t.id === targetId);
      if (
        !truck ||
        truck.direction !== 'OUTBOUND' ||
        truck.phase !== 'DOCKED'
      ) {
        return false;
      }
      const dock = state.outboundDocks.find((d) => d.id === truck.dockId);
      if (dock?.delayed) return false;

      if (state.manualOperations) {
        const isFull = truck.cargoCount >= truck.cargoCapacity;
        const isCutoff =
          truck.cargoCount > 0 && hasImminentSlaCutoff(state, truck, 15);
        if (!isFull && !isCutoff) {
          return false;
        }
      }

      truck.awaitingAction = null;
      truck.dispatchReason = null;
      truck.phase = 'DEPARTING';
      state.outboundTrucksDispatched += 1;

      const loadedIds = truck.loadedOrderIds ? [...truck.loadedOrderIds] : [];
      if (dock) {
        for (const oid of loadedIds) {
          const order = state.orders[oid];
          if (order && order.status !== 'SHIPPED') {
            finalizeOrderShipment(state, order, dock, true);
          }
        }
      }
      truck.loadedOrderIds = [];

      const shippedCount = Math.max(loadedIds.length, truck.cargoCount);
      appendEvent(
        state,
        'OUTBOUND_TRUCK_DEPARTED',
        `Dispatched ${truck.label} from ${truck.dockId} with ${shippedCount} order${shippedCount === 1 ? '' : 's'}`,
        truck.id
      );
      rebuildManualPrompts(state);
      state.metrics = computeMetrics(state);
      return true;
    }

    case 'RESOLVE_INCIDENT': {
      const inc = state.incidents.find((i) => i.id === targetId);
      if (!inc || inc.status === 'RESOLVING') return false;
      inc.status = 'RESOLVING';
      inc.remainingSec = inc.cooldownSec;
      if (inc.kind === 'NETWORK_OUTAGE') {
        state.networkHub.status = 'RESOLVING';
      }
      appendEvent(
        state,
        'INCIDENT_RESOLVING',
        `Repair started for ${inc.title} (${inc.cooldownSec}s cooldown)`,
        inc.targetId
      );
      rebuildManualPrompts(state);
      state.metrics = computeMetrics(state);
      return true;
    }

    case 'CLEAR_PACK_JAM': {
      const matchingInc = state.incidents.find(
        (i) => i.kind === 'PACK_JAM' && i.targetId === targetId
      );
      if (matchingInc) {
        return executeManualAction(state, 'RESOLVE_INCIDENT', matchingInc.id);
      }
      const ps = state.packStations.find((p) => p.id === targetId);
      if (!ps || !ps.jammed) return false;
      ps.jammed = false;
      state.manualJamsCleared += 1;
      appendEvent(
        state,
        'PACK_JAM_CLEARED',
        `Cleared conveyor jam at ${ps.label}`,
        ps.id
      );
      rebuildManualPrompts(state);
      state.metrics = computeMetrics(state);
      return true;
    }

    case 'CLEAR_HAZARD': {
      const matchingInc = state.incidents.find(
        (i) => i.kind === 'AISLE_HAZARD' && i.targetId === targetId
      );
      if (matchingInc) {
        return executeManualAction(state, 'RESOLVE_INCIDENT', matchingInc.id);
      }
      const [xs, ys] = targetId.split(',');
      const x = Number(xs);
      const y = Number(ys);
      if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
      const res = runToggleAisleBlock(state, x, y);
      rebuildManualPrompts(state);
      state.metrics = computeMetrics(state);
      return res === 'CLEARED';
    }
  }
}

export function switchLayout(layoutId: LayoutId): SimulationState {
  const next = createInitialSimulation(layoutId);
  appendEvent(
    next,
    'SCENARIO_LOADED',
    `Warehouse layout switched to ${LAYOUT_META[layoutId].name}`
  );
  return next;
}

export function createInitialSimulation(
  layoutId: LayoutId = 'CLASSIC',
  options?: {
    lowInitialStock?: boolean;
    disableAutoReplenish?: boolean;
    inboundTruckIntervalSec?: number;
    missionId?: number | null;
    manualOperations?: boolean;
    seedRestockOpportunities?: boolean;
    seed?: number;
  }
): SimulationState {
  const blueprint = buildWarehouseBlueprint(layoutId, {
    lowInitialStock: options?.lowInitialStock,
    seedRestockOpportunities: options?.seedRestockOpportunities,
  });

  const rngSeed = options?.seed ?? DEFAULT_SIM_SEED;

  const state: SimulationState = {
    tick: 0,
    simSeconds: 0,
    rngSeed,
    rngState: rngSeed,
    layoutId,
    missionId: options?.missionId ?? null,
    missionRules: null,
    reslotsUsed: 0,
    supplyDispatchesUsed: 0,
    activeScenario: 'BASELINE',
    orderRatePerMin: 18,
    orderIntakeAccumulator: 0,
    nextOrderSeq: 0,
    nextEventSeq: 0,
    nextZoneTaskSeq: 0,
    nextDlqSeq: 0,
    nextTruckSeq: 0,
    grid: blueprint.grid,
    width: GRID_WIDTH,
    height: GRID_HEIGHT,
    skus: blueprint.skus,
    skuList: blueprint.skuList,
    bins: blueprint.bins,
    binList: blueprint.binList,
    packStations: blueprint.packStations,
    inboundDocks: blueprint.inboundDocks,
    outboundDocks: blueprint.outboundDocks,
    stagingSlots: blueprint.stagingSlots,
    networkHub: blueprint.networkHub,
    receivingTasks: [],
    putawayTasks: [],
    conveyorParcels: [],
    outboundLoadTasks: [],
    nextChoreSeq: 0,
    incidents: [],
    nextIncidentSeq: 0,
    incidentsResolvedCount: 0,
    trucks: [],
    inboundTruckTimerSec: options?.inboundTruckIntervalSec ?? 35,
    inboundTruckIntervalSec: options?.inboundTruckIntervalSec ?? 35,
    inboundTrucksReceived: 0,
    outboundTrucksDispatched: 0,
    disableAutoReplenish: options?.disableAutoReplenish ?? false,
    manualOperations: options?.manualOperations ?? false,
    putawayBufferUnits: 120,
    manualRestocksCompleted: 0,
    activeRestockPromptBinIds: [],
    nextRestockPromptAtSec: 0,
    manualJamsCleared: 0,
    manualPrompts: [],
    workers: blueprint.workers,
    orders: {},
    queuedOrderIds: [],
    waveBufferOrderIds: [],
    backpressureBufferOrderIds: [],
    zoneTaskQueues: {
      ZONE_A: [],
      ZONE_B: [],
      ZONE_C: [],
    },
    wms: {
      pickingStrategy: 'SINGLE',
      allocationStrategy: 'FIFO',
      routingAlgorithm: 'ASTAR',
      batchSize: 3,
      waveIntervalSec: 12,
      waveCountdownSec: 12,
    },
    chaos: {
      scannerLatencyMs: 0,
      ghostStockRate: 0,
      delayedDockIds: [],
      flashSaleActive: false,
      blockedCells: [],
    },
    resilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    dlq: [],
    telemetry: [],
    telemetryAccumulatorSec: 0,
    pendingManualGhostStock: false,
    reslotReport: null,
    isReslotted: false,
    heatmap: createZeroHeatmap(GRID_WIDTH, GRID_HEIGHT),
    completedCycleTimesSec: [],
    completedTravelCells: [],
    slaMetCount: 0,
    slaTotalCount: 0,
    totalUnitsPicked: 0,
    events: [],
    metrics: {
      uph: 0,
      avgCycleTimeSec: 0,
      p95CycleTimeSec: 0,
      slaCompliancePct: 100,
      avgTravelDistanceM: 0,
      fleetUtilizationPct: 0,
      activeWorkers: 0,
      totalWorkers: blueprint.workers.length,
      ordersQueued: 0,
      ordersPicking: 0,
      ordersPacking: 0,
      ordersShipped: 0,
      unitsPicked: 0,
      activeExceptions: 0,
      dlqPending: 0,
      dlqRecovered: 0,
      blockedAisles: 0,
      backpressureActive: false,
      inboundTrucksReceived: 0,
      outboundTrucksDispatched: 0,
      lowStockBins: 0,
      manualRestocksCompleted: 0,
      pendingManualActions: 0,
      putawayBufferUnits: 120,
      conveyorParcelsInTransit: 0,
    },
  };

  state.trucks = createInitialTrucks(state);

  for (let i = 0; i < 6; i++) {
    enqueueOrder(state, true);
  }
  assignOrdersToIdleWorkers(state);
  appendEvent(
    state,
    'ORDER_CREATED',
    `Shift initialized (${LAYOUT_META[layoutId].name}) · 6 seeded orders released`
  );
  rebuildManualPrompts(state);
  state.metrics = computeMetrics(state);

  return state;
}

export function refreshSimulationMetrics(state: SimulationState): void {
  rebuildManualPrompts(state);
  state.metrics = computeMetrics(state);
}

export function stepSimulation(
  state: SimulationState,
  dtSeconds: number,
  options?: { skipMetrics?: boolean }
): void {
  if (dtSeconds <= 0) return;

  state.tick += 1;
  state.simSeconds += dtSeconds;

  const effectiveRate =
    state.orderRatePerMin * (state.chaos.flashSaleActive ? 3 : 1);
  state.orderIntakeAccumulator += (effectiveRate / 60) * dtSeconds;
  while (state.orderIntakeAccumulator >= 1) {
    state.orderIntakeAccumulator -= 1;
    enqueueOrder(state);
  }

  drainBackpressureBuffer(state);

  if (state.wms.pickingStrategy === 'WAVE') {
    state.wms.waveCountdownSec -= dtSeconds;
    if (state.wms.waveCountdownSec <= 0) {
      releaseWaveNow(state);
    }
  }

  assignOrdersToIdleWorkers(state);
  assignMachineChores(state);
  stepWorkers(state, dtSeconds);
  stepPackStations(state, dtSeconds);
  stepConveyors(state, dtSeconds);
  stepTrucks(state, dtSeconds, appendEvent);
  stepIncidents(state, dtSeconds);
  updateHeatmap(state, dtSeconds);
  if (!options?.skipMetrics) {
    rebuildManualPrompts(state);
    state.metrics = computeMetrics(state);
  }

  state.telemetryAccumulatorSec += dtSeconds;
  if (state.telemetryAccumulatorSec >= TELEMETRY_INTERVAL_SEC) {
    state.telemetryAccumulatorSec -= TELEMETRY_INTERVAL_SEC;
    state.telemetry.push({
      simSec: state.simSeconds,
      uph: state.metrics.uph,
      slaPct: state.metrics.slaCompliancePct,
      cycleTimeSec: state.metrics.avgCycleTimeSec,
      activeExceptions: state.metrics.activeExceptions,
    });
    if (state.telemetry.length > MAX_TELEMETRY_POINTS) {
      state.telemetry.shift();
    }
  }
}
