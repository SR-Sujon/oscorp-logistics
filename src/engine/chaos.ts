import { findRoute, isWalkable } from './pathfinding';
import { nextSeededRandom } from './prng';
import {
  loadOrderIntoDockedTruck,
  loadOrderOntoOutboundTruck,
} from './trucks';
import type {
  Order,
  OutboundDock,
  Point,
  SimulationState,
  Worker,
} from './types';

export function finalizeOrderShipment(
  state: SimulationState,
  order: Order,
  dock: OutboundDock,
  skipTruckLoad = false
): { cycleTime: number; slaMet: boolean } {
  order.status = 'SHIPPED';
  order.dockId = dock.id;
  order.completedAtSec = state.simSeconds;
  dock.shippedCount += 1;
  if (!skipTruckLoad) {
    loadOrderOntoOutboundTruck(state, dock.id);
  }

  const cycleTime = order.completedAtSec - order.createdAtSec;
  state.completedCycleTimesSec.push(cycleTime);
  if (state.completedCycleTimesSec.length > 300) {
    state.completedCycleTimesSec.shift();
  }

  state.completedTravelCells.push(order.travelDistanceCells);
  if (state.completedTravelCells.length > 300) {
    state.completedTravelCells.shift();
  }

  state.slaTotalCount += 1;
  const slaMet = order.completedAtSec <= order.slaDueSec;
  if (slaMet) {
    state.slaMetCount += 1;
  }

  return { cycleTime, slaMet };
}

export function canBlockCell(
  state: SimulationState,
  x: number,
  y: number
): boolean {
  if (y < 1 || y >= state.height - 1 || x < 12 || x > 35) {
    return false;
  }
  const cell = state.grid[y]?.[x];
  if (!cell || cell.type !== 'AISLE') {
    return false;
  }

  // Keep Pack Station access points clear so pack drop-off stays reachable
  for (const ps of state.packStations) {
    if (ps.accessPoint.x === x && ps.accessPoint.y === y) {
      return false;
    }
  }

  // Avoid blocking directly underneath a worker
  for (const w of state.workers) {
    if (Math.hypot(w.x - x, w.y - y) < 0.75) {
      return false;
    }
  }

  return true;
}

function getNearestWalkableStart(state: SimulationState, worker: Worker): Point {
  const rx = Math.round(worker.x);
  const ry = Math.round(worker.y);
  if (isWalkable(state.grid, rx, ry)) {
    return { x: rx, y: ry };
  }
  const candidates = [
    { x: Math.floor(worker.x), y: Math.floor(worker.y) },
    { x: Math.ceil(worker.x), y: Math.floor(worker.y) },
    { x: Math.floor(worker.x), y: Math.ceil(worker.y) },
    { x: Math.ceil(worker.x), y: Math.ceil(worker.y) },
    { x: rx + 1, y: ry },
    { x: rx - 1, y: ry },
    { x: rx, y: ry + 1 },
    { x: rx, y: ry - 1 },
  ];
  for (const pt of candidates) {
    if (isWalkable(state.grid, pt.x, pt.y)) {
      return pt;
    }
  }
  return worker.homePoint;
}

export function rerouteWorker(
  state: SimulationState,
  worker: Worker
): boolean {
  let goal: Point | null = null;
  let targetState = worker.state;

  if (worker.activeReceivingTask) {
    if (worker.carryingPallet) {
      goal = worker.activeReceivingTask.stagingPoint;
      targetState = 'STAGING_PALLET';
    } else {
      goal = worker.activeReceivingTask.dockPoint;
      targetState = 'TRAVELING_TO_RECEIVING';
    }
  } else if (worker.activePutawayTask) {
    if (worker.carryingPallet) {
      goal = worker.activePutawayTask.binAccessPoint;
      targetState = 'PUTAWAY_TRAVEL';
    } else {
      goal = worker.activePutawayTask.stagingPoint;
      targetState = 'TRAVELING_TO_STAGING';
    }
  } else if (worker.activeOutboundTask) {
    if (worker.carryingPallet) {
      goal = worker.activeOutboundTask.dockApronPoint;
      targetState = 'LOADING_TRAVEL';
    } else {
      goal = worker.activeOutboundTask.pickupPoint;
      targetState = 'TRAVELING_TO_CONVEYOR';
    }
  } else if (worker.pickQueue.length > 0) {
    goal = worker.pickQueue[0].accessPoint;
    targetState = 'TRAVELING_TO_PICK';
  } else if (worker.activeOrderIds.length > 0 && worker.targetPackStationId) {
    const ps = state.packStations.find(
      (p) => p.id === worker.targetPackStationId
    );
    if (ps) {
      goal = ps.accessPoint;
      targetState = 'TRAVELING_TO_PACK';
    }
  } else if (
    worker.state === 'RETURNING' ||
    worker.state === 'BLOCKED'
  ) {
    goal = worker.homePoint;
    targetState = 'RETURNING';
  }

  if (!goal) return false;

  const start = getNearestWalkableStart(state, worker);
  const newPath = findRoute(
    state.grid,
    start,
    goal,
    'CONGESTION_ASTAR',
    state.heatmap
  );

  if (newPath.length === 0) {
    worker.state = 'BLOCKED';
    return false;
  }

  worker.x = start.x;
  worker.y = start.y;
  worker.path = newPath;
  worker.pathIndex = 0;
  worker.state = targetState;
  return true;
}

export function handleBlockedPathWorkers(state: SimulationState): number {
  let affected = 0;
  for (const worker of state.workers) {
    if (
      worker.state !== 'TRAVELING_TO_PICK' &&
      worker.state !== 'TRAVELING_TO_PACK' &&
      worker.state !== 'RETURNING'
    ) {
      continue;
    }

    let pathBlocked = false;
    for (let i = worker.pathIndex; i < worker.path.length; i++) {
      const pt = worker.path[i];
      if (state.grid[pt.y]?.[pt.x]?.type === 'BLOCKED') {
        pathBlocked = true;
        break;
      }
    }

    if (!pathBlocked) continue;
    affected += 1;

    if (state.resilience.dynamicRerouting) {
      rerouteWorker(state, worker);
    } else {
      worker.state = 'BLOCKED';
    }
  }
  return affected;
}

export function rerouteAllBlockedWorkers(state: SimulationState): number {
  let recovered = 0;
  for (const worker of state.workers) {
    if (worker.state === 'BLOCKED') {
      if (rerouteWorker(state, worker)) {
        recovered += 1;
      }
    }
  }
  return recovered;
}

export function toggleAisleBlock(
  state: SimulationState,
  x: number,
  y: number
): 'BLOCKED' | 'CLEARED' | 'IGNORED' {
  const cell = state.grid[y]?.[x];
  if (!cell) return 'IGNORED';

  if (cell.type === 'BLOCKED') {
    cell.type = 'AISLE';
    state.chaos.blockedCells = state.chaos.blockedCells.filter(
      (p) => p.x !== x || p.y !== y
    );
    rerouteAllBlockedWorkers(state);
    return 'CLEARED';
  }

  if (!canBlockCell(state, x, y)) {
    return 'IGNORED';
  }

  cell.type = 'BLOCKED';
  state.chaos.blockedCells.push({ x, y });
  handleBlockedPathWorkers(state);
  return 'BLOCKED';
}

export function dropRandomAisleBlock(state: SimulationState): Point | null {
  const preferredXs = [13, 17, 21, 25, 29, 33, 19, 26];
  const candidates: Point[] = [];

  for (const x of preferredXs) {
    for (let y = 3; y <= state.height - 4; y++) {
      if (canBlockCell(state, x, y)) {
        candidates.push({ x, y });
      }
    }
  }

  if (candidates.length === 0) return null;
  const pick =
    candidates[Math.floor(nextSeededRandom(state) * candidates.length)];
  const result = toggleAisleBlock(state, pick.x, pick.y);
  return result === 'BLOCKED' ? pick : null;
}

export function clearAllBlockedAisles(state: SimulationState): number {
  const count = state.chaos.blockedCells.length;
  for (const pt of state.chaos.blockedCells) {
    if (state.grid[pt.y]?.[pt.x]?.type === 'BLOCKED') {
      state.grid[pt.y][pt.x].type = 'AISLE';
    }
  }
  state.chaos.blockedCells = [];
  rerouteAllBlockedWorkers(state);
  return count;
}

export function retryPendingDlqEntries(state: SimulationState): number {
  let retried = 0;
  for (const entry of state.dlq) {
    if (entry.status === 'PENDING') {
      entry.retries += 1;
      entry.status = 'RECOVERED';
      retried += 1;
    }
  }
  return retried;
}

export function setDockDelayed(
  state: SimulationState,
  dockId: string,
  delayed: boolean
): number {
  const dock = state.outboundDocks.find((d) => d.id === dockId);
  if (!dock) return 0;

  dock.delayed = delayed;
  if (delayed) {
    if (!state.chaos.delayedDockIds.includes(dockId)) {
      state.chaos.delayedDockIds.push(dockId);
    }
    return 0;
  }

  state.chaos.delayedDockIds = state.chaos.delayedDockIds.filter(
    (id) => id !== dockId
  );

  // In Campaign (manualOperations), transfer staged orders onto docked truck for manual dispatch;
  // in Sandbox, flush staged orders directly to SHIPPED.
  let flushed = 0;
  if (state.manualOperations) {
    while (dock.stagedOrderIds.length > 0) {
      const oid = dock.stagedOrderIds[0];
      const loaded = loadOrderIntoDockedTruck(state, dock.id, oid);
      if (!loaded) break;
      dock.stagedOrderIds.shift();
      flushed += 1;
    }
    return flushed;
  }

  while (dock.stagedOrderIds.length > 0) {
    const oid = dock.stagedOrderIds.shift();
    if (!oid) continue;
    const order = state.orders[oid];
    if (order) {
      finalizeOrderShipment(state, order, dock);
      flushed += 1;
    }
  }
  return flushed;
}
