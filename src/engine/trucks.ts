import type {
  DeliveryTruck,
  OutboundDock,
  SimEventType,
  SimulationState,
  TruckVehicleType,
} from './types';

const TRUCK_SPEED_CELLS_PER_SEC = 3.8;
const INBOUND_UNLOAD_SEC = 4.2;

function outboundSpecForDock(
  dock: OutboundDock,
  manualOperations = false
): {
  vehicleType: TruckVehicleType;
  labelPrefix: string;
  capacity: number;
  maxDwellSec: number;
} {
  if (dock.priority === 'EXPRESS') {
    return {
      vehicleType: 'EXPRESS_VAN',
      labelPrefix: 'EXP',
      capacity: manualOperations ? 4 : 6,
      maxDwellSec: manualOperations ? 14 : 28,
    };
  }
  if (dock.priority === 'STANDARD') {
    return {
      vehicleType: 'GROUND_BOX',
      labelPrefix: 'GND',
      capacity: manualOperations ? 5 : 10,
      maxDwellSec: manualOperations ? 18 : 36,
    };
  }
  return {
    vehicleType: 'FREIGHT_SEMI',
    labelPrefix: 'LTL',
    capacity: manualOperations ? 3 : 12,
    maxDwellSec: manualOperations ? 20 : 45,
  };
}

function spawnOutboundTruck(
  state: SimulationState,
  dock: OutboundDock,
  startDocked: boolean
): DeliveryTruck {
  state.nextTruckSeq += 1;
  const spec = outboundSpecForDock(dock, state.manualOperations);
  const midY = (dock.yStart + dock.yEnd) / 2;
  const dockX = 43.3;
  const spawnX = 49.0;

  return {
    id: `TRK-${state.nextTruckSeq}`,
    label: `${spec.labelPrefix}-${String(state.nextTruckSeq).padStart(2, '0')}`,
    direction: 'OUTBOUND',
    vehicleType: spec.vehicleType,
    dockId: dock.id,
    x: startDocked ? dockX : spawnX,
    y: midY,
    dockX,
    spawnX,
    phase: startDocked ? 'DOCKED' : 'ARRIVING',
    cargoCount: 0,
    cargoCapacity: spec.capacity,
    dwellTimerSec: 0,
    maxDwellSec: spec.maxDwellSec,
    delayed: dock.delayed,
    dispatchReason: null,
    loadedOrderIds: [],
  };
}

export function createInitialTrucks(state: SimulationState): DeliveryTruck[] {
  const trucks: DeliveryTruck[] = [];

  for (const dock of state.outboundDocks) {
    trucks.push(spawnOutboundTruck(state, dock, true));
  }

  if (state.inboundDocks.length > 0) {
    const firstInb = state.inboundDocks[0];
    state.nextTruckSeq += 1;
    const midY = (firstInb.yStart + firstInb.yEnd) / 2;
    trucks.push({
      id: `TRK-${state.nextTruckSeq}`,
      label: `SUP-${String(state.nextTruckSeq).padStart(2, '0')}`,
      direction: 'INBOUND',
      vehicleType: 'SUPPLY_SEMI',
      dockId: firstInb.id,
      x: -2.5,
      y: midY,
      dockX: 1.6,
      spawnX: -3.8,
      phase: 'ARRIVING',
      cargoCount: 240,
      cargoCapacity: 240,
      dwellTimerSec: 0,
      maxDwellSec: INBOUND_UNLOAD_SEC,
      delayed: false,
    });
  }

  return trucks;
}

export function dispatchInboundSupplyTruck(
  state: SimulationState
): DeliveryTruck | null {
  const occupiedDockIds = new Set(
    state.trucks
      .filter((t) => t.direction === 'INBOUND')
      .map((t) => t.dockId)
  );

  const openDock = state.inboundDocks.find(
    (d) => !occupiedDockIds.has(d.id)
  );
  if (!openDock) return null;

  state.nextTruckSeq += 1;
  const midY = (openDock.yStart + openDock.yEnd) / 2;
  const truck: DeliveryTruck = {
    id: `TRK-${state.nextTruckSeq}`,
    label: `SUP-${String(state.nextTruckSeq).padStart(2, '0')}`,
    direction: 'INBOUND',
    vehicleType: 'SUPPLY_SEMI',
    dockId: openDock.id,
    x: -3.8,
    y: midY,
    dockX: 1.6,
    spawnX: -3.8,
    phase: 'ARRIVING',
    cargoCount: 240,
    cargoCapacity: 240,
    dwellTimerSec: 0,
    maxDwellSec: INBOUND_UNLOAD_SEC,
    delayed: false,
  };

  state.trucks.push(truck);
  return truck;
}

export function enqueueReceivingTasksForTruck(
  state: SimulationState,
  dockId: string,
  totalUnits = 240,
  palletCount = 4
): void {
  const dock = state.inboundDocks.find((d) => d.id === dockId);
  if (!dock || state.stagingSlots.length === 0) return;

  const dockY = Math.round((dock.yStart + dock.yEnd) / 2);
  const perPallet = Math.max(10, Math.round(totalUnits / palletCount));
  let remaining = totalUnits;

  for (let i = 0; i < palletCount; i++) {
    const qty = i === palletCount - 1 ? Math.max(10, remaining) : Math.min(perPallet, remaining);
    if (qty <= 0) break;
    remaining -= qty;

    // Prefer lowest-fill staging slots so pallets fan out evenly
    const sortedSlots = [...state.stagingSlots].sort((a, b) => a.units - b.units);
    const slot = sortedSlots[i % sortedSlots.length];
    state.nextChoreSeq += 1;
    state.receivingTasks.push({
      id: `RCV-${state.nextChoreSeq}`,
      dockId: dock.id,
      dockPoint: { x: 7, y: dockY },
      stagingSlotId: slot.id,
      stagingPoint: { x: slot.x, y: slot.y },
      units: qty,
    });
  }
}

export function hasImminentSlaCutoff(
  state: SimulationState,
  truck: DeliveryTruck,
  thresholdSec = 15
): boolean {
  const ids = truck.loadedOrderIds;
  if (!ids || ids.length === 0) return false;
  for (const oid of ids) {
    const order = state.orders[oid];
    if (
      order &&
      order.status !== 'SHIPPED' &&
      order.slaDueSec - state.simSeconds <= thresholdSec
    ) {
      return true;
    }
  }
  return false;
}

export function loadOrderIntoDockedTruck(
  state: SimulationState,
  dockId: string,
  orderId: string
): DeliveryTruck | null {
  const truck = state.trucks.find(
    (t) =>
      t.direction === 'OUTBOUND' &&
      t.dockId === dockId &&
      t.phase === 'DOCKED' &&
      !t.delayed &&
      t.awaitingAction !== 'DISPATCH' &&
      t.cargoCount < t.cargoCapacity
  );
  if (!truck) return null;

  if (!truck.loadedOrderIds) {
    truck.loadedOrderIds = [];
  }
  if (!truck.loadedOrderIds.includes(orderId)) {
    truck.loadedOrderIds.push(orderId);
  }
  truck.cargoCount = truck.loadedOrderIds.length;
  if (truck.cargoCount >= truck.cargoCapacity) {
    truck.awaitingAction = 'DISPATCH';
    truck.dispatchReason = 'FULL';
  }
  return truck;
}

export function loadOrderOntoOutboundTruck(
  state: SimulationState,
  dockId: string
): void {
  const truck = state.trucks.find(
    (t) =>
      t.direction === 'OUTBOUND' &&
      t.dockId === dockId &&
      t.phase === 'DOCKED'
  );
  if (truck) {
    truck.cargoCount += 1;
  }
}

function replenishLowestBinsFromTruck(state: SimulationState): number {
  const sortedByLowest = [...state.binList].sort(
    (a, b) => a.totalQty / a.capacity - b.totalQty / b.capacity
  );

  let totalAdded = 0;
  const targetBins = sortedByLowest.slice(0, 14);
  for (const bin of targetBins) {
    const space = Math.max(0, bin.capacity - bin.totalQty);
    const addQty = Math.min(space, 20);
    if (addQty <= 0) continue;

    bin.lots.push({
      lotId: `LOT-SUP${state.tick}-${bin.code}`,
      expiryDay: 40 + (state.tick % 35),
      receivedTick: state.tick + 500,
      quantity: addQty,
    });
    bin.totalQty += addQty;
    totalAdded += addQty;
  }
  return totalAdded;
}

function computeAllowedHorizontalStep(
  allTrucks: DeliveryTruck[],
  truck: DeliveryTruck,
  targetX: number,
  maxStep: number
): number {
  const dx = targetX - truck.x;
  if (Math.abs(dx) <= 1e-6) return 0;
  const dir = Math.sign(dx);
  let allowed = Math.min(Math.abs(dx), maxStep);
  const MIN_HEADWAY = 3.2;

  for (const other of allTrucks) {
    if (other.id === truck.id) continue;
    const sameLane =
      other.dockId === truck.dockId || Math.abs(other.y - truck.y) < 1.2;
    if (!sameLane) continue;
    const delta = other.x - truck.x;
    if (Math.sign(delta) !== dir) continue;
    const gap = Math.abs(delta);
    if (gap < MIN_HEADWAY + allowed) {
      allowed = Math.max(0, Math.min(allowed, gap - MIN_HEADWAY));
    }
  }
  return dir * allowed;
}

export function stepTrucks(
  state: SimulationState,
  dtSeconds: number,
  appendEvent: (
    state: SimulationState,
    type: SimEventType,
    message: string,
    entityId?: string
  ) => void
): void {
  // Periodic scheduled inbound supply truck
  state.inboundTruckTimerSec -= dtSeconds;
  if (state.inboundTruckTimerSec <= 0) {
    state.inboundTruckTimerSec = state.inboundTruckIntervalSec;
    const spawned = dispatchInboundSupplyTruck(state);
    if (spawned) {
      appendEvent(
        state,
        'INBOUND_TRUCK_ARRIVED',
        `Inbound supply truck ${spawned.label} pulling into ${spawned.dockId}`,
        spawned.id
      );
    }
  }

  const remaining: DeliveryTruck[] = [];

  for (const truck of state.trucks) {
    if (truck.phase === 'ARRIVING') {
      const dx = truck.dockX - truck.x;
      const step = TRUCK_SPEED_CELLS_PER_SEC * dtSeconds;
      if (Math.abs(dx) <= step) {
        truck.x = truck.dockX;
        truck.phase = 'DOCKED';
        truck.dwellTimerSec = 0;
        if (state.manualOperations && truck.direction === 'INBOUND') {
          truck.awaitingAction = 'UNLOAD';
        } else if (!state.manualOperations && truck.direction === 'INBOUND') {
          enqueueReceivingTasksForTruck(state, truck.dockId, 60, 2);
        } else if (
          state.manualOperations &&
          truck.direction === 'OUTBOUND' &&
          !truck.delayed
        ) {
          const dock = state.outboundDocks.find((d) => d.id === truck.dockId);
          if (dock && dock.stagedOrderIds.length > 0) {
            while (dock.stagedOrderIds.length > 0) {
              const oid = dock.stagedOrderIds[0];
              const loaded = loadOrderIntoDockedTruck(state, dock.id, oid);
              if (!loaded) break;
              dock.stagedOrderIds.shift();
            }
          }
        }
      } else {
        truck.x += computeAllowedHorizontalStep(
          state.trucks,
          truck,
          truck.dockX,
          step
        );
      }
      remaining.push(truck);
      continue;
    }

    if (truck.phase === 'DOCKED') {
      if (truck.direction === 'INBOUND') {
        if (truck.awaitingAction === 'UNLOAD') {
          remaining.push(truck);
          continue;
        }

        truck.dwellTimerSec += dtSeconds;
        const progress = Math.min(1, truck.dwellTimerSec / truck.maxDwellSec);
        truck.cargoCount = Math.max(
          0,
          Math.round(truck.cargoCapacity * (1 - progress))
        );

        if (truck.dwellTimerSec >= truck.maxDwellSec) {
          let unitsAdded = 0;
          if (state.manualOperations) {
            // EPJ Receiving Operators physically stage the 240u pallet loads into STG-1..8;
            // top up only critically empty bins (<= 1 unit) directly at dock turnaround.
            const criticalBins = state.binList
              .filter((b) => b.totalQty <= 1)
              .slice(0, 4);
            for (const bin of criticalBins) {
              const add = Math.min(16, bin.capacity - bin.totalQty);
              if (add > 0) {
                bin.lots.push({
                  lotId: `LOT-SUP${state.tick}-${bin.code}`,
                  expiryDay: 45 + (state.tick % 30),
                  receivedTick: state.tick + 500,
                  quantity: add,
                });
                bin.totalQty += add;
                bin.needsRestock = false;
                unitsAdded += add;
              }
            }
          } else {
            unitsAdded = replenishLowestBinsFromTruck(state);
          }

          const dock = state.inboundDocks.find((d) => d.id === truck.dockId);
          if (dock) {
            dock.trucksReceived += 1;
            dock.unitsReceived += state.manualOperations ? 240 + unitsAdded : unitsAdded;
          }
          state.inboundTrucksReceived += 1;
          truck.awaitingAction = null;
          truck.phase = 'DEPARTING';
          appendEvent(
            state,
            'INBOUND_RECEIVED',
            `${truck.label} ${state.manualOperations ? 'discharged 240u to EPJ receiving' : `unloaded +${unitsAdded} units`} at ${truck.dockId}`,
            truck.id
          );
        }
        remaining.push(truck);
        continue;
      }

      // OUTBOUND DOCKED
      const dock = state.outboundDocks.find((d) => d.id === truck.dockId);
      truck.delayed = Boolean(dock?.delayed);

      if (!truck.delayed) {
        if (state.manualOperations) {
          if (truck.cargoCount > 0) {
            truck.dwellTimerSec += dtSeconds;
          }
          if (truck.cargoCount >= truck.cargoCapacity) {
            truck.awaitingAction = 'DISPATCH';
            truck.dispatchReason = 'FULL';
          } else if (
            truck.cargoCount > 0 &&
            hasImminentSlaCutoff(state, truck, 15)
          ) {
            truck.awaitingAction = 'DISPATCH';
            truck.dispatchReason = 'SLA_CUTOFF';
          } else {
            truck.awaitingAction = null;
            truck.dispatchReason = null;
          }
        } else {
          if (truck.dispatchingTimerSec !== undefined) {
            truck.dispatchingTimerSec -= dtSeconds;
            if (truck.dispatchingTimerSec <= 0) {
              truck.dispatchingTimerSec = undefined;
              state.outboundTrucksDispatched += 1;
              truck.phase = 'DEPARTING';
              appendEvent(
                state,
                'OUTBOUND_TRUCK_DEPARTED',
                `${truck.label} departed ${truck.dockId} with ${truck.cargoCount} orders`,
                truck.id
              );
            }
          } else {
            truck.dwellTimerSec += dtSeconds;
            const isFull = truck.cargoCount >= truck.cargoCapacity;
            const cutoffReady =
              truck.cargoCount > 0 && truck.dwellTimerSec >= truck.maxDwellSec;

            if (isFull || cutoffReady) {
              truck.dispatchingTimerSec = 1.5;
            }
          }
        }
      }
      remaining.push(truck);
      continue;
    }

    // DEPARTING
    const dx = truck.spawnX - truck.x;
    const step = TRUCK_SPEED_CELLS_PER_SEC * dtSeconds;
    if (Math.abs(dx) <= step) {
      // Truck exited yard; remove from active list
      continue;
    }
    truck.x += computeAllowedHorizontalStep(
      state.trucks,
      truck,
      truck.spawnX,
      step
    );
    remaining.push(truck);
  }

  state.trucks = remaining;

  // Ensure every OutboundDock has an active, arriving, or clearing outbound truck
  for (const dock of state.outboundDocks) {
    const hasTruck = state.trucks.some(
      (t) => t.direction === 'OUTBOUND' && t.dockId === dock.id
    );
    if (!hasTruck) {
      state.trucks.push(spawnOutboundTruck(state, dock, false));
    }
  }
}
