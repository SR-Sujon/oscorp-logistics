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
import { buildWarehouseBlueprint, GRID_HEIGHT, GRID_WIDTH } from './layout';
import { findRoute, orderStopsForRouting } from './pathfinding';
import type {
  AllocationStrategy,
  DlqEntry,
  MetricsSnapshot,
  Order,
  OrderLine,
  OrderPriority,
  PackStation,
  PickingStrategy,
  PickStop,
  Point,
  ResilienceConfig,
  ReslotReport,
  RoutingAlgorithm,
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

function appendEvent(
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

function pickWeightedSku(skuList: SkuDefinition[]): SkuDefinition {
  let totalWeight = 0;
  for (const sku of skuList) {
    totalWeight += sku.velocityWeight;
  }
  let r = Math.random() * totalWeight;
  for (const sku of skuList) {
    r -= sku.velocityWeight;
    if (r <= 0) return sku;
  }
  return skuList[0];
}

function createOrder(state: SimulationState): Order {
  state.nextOrderSeq += 1;
  const id = `ORD-${String(state.nextOrderSeq).padStart(4, '0')}`;
  const priority: OrderPriority = Math.random() < 0.3 ? 'EXPRESS' : 'STANDARD';
  const lineCount = 1 + Math.floor(Math.random() * 3);

  const chosenSkus = new Set<string>();
  const lines: OrderLine[] = [];
  let attempts = 0;
  while (lines.length < lineCount && attempts < 12) {
    attempts += 1;
    const sku = pickWeightedSku(state.skuList);
    if (chosenSkus.has(sku.sku)) continue;
    chosenSkus.add(sku.sku);
    lines.push({
      sku: sku.sku,
      qty: 1 + (Math.random() < 0.25 ? 1 : 0),
      pickedQty: 0,
    });
  }

  const slaWindowSec = priority === 'EXPRESS' ? 60 : 110;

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
        { x: 25, y: 10 },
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

  const isBatchMode =
    state.wms.pickingStrategy === 'BATCH' ||
    state.wms.pickingStrategy === 'WAVE';
  const maxTake = isBatchMode ? state.wms.batchSize : 1;

  for (const worker of state.workers) {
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

function advanceWorkerAlongPath(
  state: SimulationState,
  worker: Worker,
  dtSeconds: number
): boolean {
  if (worker.path.length === 0 || worker.pathIndex >= worker.path.length - 1) {
    return true;
  }

  let budget = worker.speedCellsPerSec * dtSeconds;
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
  if (state.chaos.scannerLatencyMs <= 0) return 0;
  const factor = state.resilience.idempotentRetryDlq ? 0.45 : 1.0;
  return (state.chaos.scannerLatencyMs / 1000) * factor;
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
                Math.random() < state.chaos.ghostStockRate));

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

      case 'RETURNING': {
        const hasWork =
          state.queuedOrderIds.length > 0 ||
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
    return state.outboundDocks[0];
  }
  return Math.random() < 0.8 ? state.outboundDocks[1] : state.outboundDocks[2];
}

function stepPackStations(state: SimulationState, dtSeconds: number): void {
  const scannerLag = getScannerLagSec(state);

  for (const ps of state.packStations) {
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

    if (dock.delayed) {
      if (dock.stagedOrderIds.length < dock.stagingCapacity) {
        dock.stagedOrderIds.push(order.id);
        ps.activeOrderId = undefined;
        ps.packTimerSec = 0;
        ps.ordersPacked += 1;
      } else {
        // Outbound staging full: apply backpressure stall at Pack Station
        ps.packTimerSec = 0;
      }
      continue;
    }

    ps.activeOrderId = undefined;
    ps.packTimerSec = 0;
    ps.ordersPacked += 1;

    const { cycleTime, slaMet } = finalizeOrderShipment(state, order, dock);

    appendEvent(
      state,
      'ORDER_SHIPPED',
      `${order.id} shipped via ${dock.label} (${cycleTime.toFixed(1)}s${slaMet ? '' : ' · SLA Late'})`,
      order.id
    );
  }
}

function updateHeatmap(state: SimulationState, dtSeconds: number): void {
  const decay = Math.exp(-HEATMAP_DECAY_PER_SEC * dtSeconds);
  for (let y = 0; y < state.height; y++) {
    const row = state.heatmap[y];
    for (let x = 0; x < state.width; x++) {
      if (row[x] > 0.01) {
        row[x] *= decay;
      } else {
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

  for (const o of allOrders) {
    if (o.status === 'ASSIGNED' || o.status === 'PICKING') {
      if (!zoneQueuedOrders.has(o.id)) ordersPicking += 1;
    } else if (o.status === 'PACKING') {
      ordersPacking += 1;
    } else if (o.status === 'SHIPPED') {
      ordersShipped += 1;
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

  const slaCompliancePct =
    state.slaTotalCount > 0
      ? (state.slaMetCount / state.slaTotalCount) * 100
      : 100;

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

export function setPickingStrategy(
  state: SimulationState,
  strategy: PickingStrategy
): void {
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
  if (state.wms.routingAlgorithm === algorithm) return;
  state.wms.routingAlgorithm = algorithm;
  appendEvent(
    state,
    'ORDER_ASSIGNED',
    `Routing engine switched to ${algorithm}`
  );
}

export function runAutoReslot(state: SimulationState): ReslotReport {
  const report = optimizeAbcSlotting(state);
  appendEvent(
    state,
    'SLOTTING_OPTIMIZED',
    `ABC Auto-Reslot moved ${report.movedBins} bins (${report.beforeAvgDistM}m → ${report.afterAvgDistM}m, -${report.estimatedSavingsPct}%)`
  );
  return report;
}

export function runSimulateDrift(state: SimulationState): void {
  simulateSlottingDrift(state);
  appendEvent(
    state,
    'REPLENISHED',
    'Slotting drift restored (mixed Class A/B/C across zones)'
  );
}

export function toggleScannerLatency(state: SimulationState): void {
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
  state.pendingManualGhostStock = true;
  appendEvent(
    state,
    'CHAOS_INJECTED',
    'Chaos: Armed Ghost Stock short-pick on next bin confirmation'
  );
}

export function toggleFlashSale(state: SimulationState): void {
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
  state.resilience.waveBackpressure = enabled;
  state.resilience.dynamicRerouting = enabled;
  state.resilience.idempotentRetryDlq = enabled;

  if (enabled) {
    const rerouted = rerouteAllBlockedWorkers(state);
    const retried = retryPendingDlqEntries(state);
    appendEvent(
      state,
      'DLQ_RECOVERED',
      `All resilience guardrails ENABLED (rerouted ${rerouted}, DLQ recovered ${retried})`
    );
  } else {
    drainBackpressureBuffer(state);
    appendEvent(
      state,
      'CHAOS_INJECTED',
      'All resilience guardrails DISABLED'
    );
  }
}

export function runToggleAisleBlock(
  state: SimulationState,
  x: number,
  y: number
): 'BLOCKED' | 'CLEARED' | 'IGNORED' {
  const res = toggleAisleBlock(state, x, y);
  if (res === 'BLOCKED') {
    appendEvent(state, 'AISLE_BLOCKED', `Aisle blocked at (${x}, ${y})`);
  } else if (res === 'CLEARED') {
    appendEvent(state, 'AISLE_CLEARED', `Aisle cleared at (${x}, ${y})`);
  }
  return res;
}

export function runDropRandomHazard(state: SimulationState): Point | null {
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

export function createInitialSimulation(): SimulationState {
  const blueprint = buildWarehouseBlueprint();

  const state: SimulationState = {
    tick: 0,
    simSeconds: 0,
    activeScenario: 'BASELINE',
    orderRatePerMin: 18,
    orderIntakeAccumulator: 0,
    nextOrderSeq: 0,
    nextEventSeq: 0,
    nextZoneTaskSeq: 0,
    nextDlqSeq: 0,
    grid: blueprint.grid,
    width: GRID_WIDTH,
    height: GRID_HEIGHT,
    skus: blueprint.skus,
    skuList: blueprint.skuList,
    bins: blueprint.bins,
    binList: blueprint.binList,
    packStations: blueprint.packStations,
    outboundDocks: blueprint.outboundDocks,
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
    },
  };

  for (let i = 0; i < 6; i++) {
    enqueueOrder(state, true);
  }
  assignOrdersToIdleWorkers(state);
  appendEvent(
    state,
    'ORDER_CREATED',
    'Shift initialized · 6 seeded orders released to floor'
  );
  state.metrics = computeMetrics(state);

  return state;
}

export function stepSimulation(
  state: SimulationState,
  dtSeconds: number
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
  stepWorkers(state, dtSeconds);
  stepPackStations(state, dtSeconds);
  updateHeatmap(state, dtSeconds);
  state.metrics = computeMetrics(state);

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
