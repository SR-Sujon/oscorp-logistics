import { placeContainerInStack, selectYardStackForContainer } from './tos';
import type {
  PortDlqEntry,
  PortDlqReason,
  PortEventType,
  PortIncident,
  PortSimulationState,
} from './types';

export function enqueuePortDlq(
  state: PortSimulationState,
  containerId: string,
  reason: PortDlqReason,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): PortDlqEntry {
  state.nextDlqSeq += 1;
  const entry: PortDlqEntry = {
    id: `PDLQ-${state.nextDlqSeq}`,
    simSec: state.simSeconds,
    containerId,
    reason,
    retries: 0,
    status: 'PENDING',
  };
  state.dlq.unshift(entry);
  if (state.dlq.length > 80) state.dlq.length = 80;

  if (emitEvent) {
    emitEvent(
      'INCIDENT_TRIGGERED',
      `DLQ queued ${containerId} (${reason})`,
      containerId
    );
  }
  return entry;
}

export function runRetryPortDlq(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): number {
  let recovered = 0;
  for (const entry of state.dlq) {
    if (entry.status !== 'PENDING') continue;
    entry.retries += 1;
    // Allow recovery if EDI is back online or Idempotent Retry guardrail retries successfully
    if (!state.chaos.customsEdiOutage || state.resilience.idempotentEdiRetryDlq) {
      entry.status = 'RECOVERED';
      recovered += 1;
      // Clear customs status on matching yard container if present
      for (const stack of state.yardStackList) {
        const match = stack.tiers.find((c) => c.id === entry.containerId);
        if (match && match.customsStatus !== 'CLEARED') {
          match.customsStatus = 'CLEARED';
        }
      }
      for (const truck of state.trucks) {
        if (
          truck.customsBlocked &&
          (truck.container?.id === entry.containerId ||
            truck.blockedContainerId === entry.containerId)
        ) {
          truck.customsBlocked = false;
          truck.blockedContainerId = undefined;
          if (truck.container) {
            truck.container.customsStatus = 'CLEARED';
          }
        }
      }
    }
  }
  if (recovered > 0 && emitEvent) {
    emitEvent(
      'DLQ_RECOVERED',
      `Recovered ${recovered} Customs EDI message${recovered > 1 ? 's' : ''} from DLQ`
    );
  }
  return recovered;
}

function addOrFindIncident(
  state: PortSimulationState,
  incident: Omit<PortIncident, 'id'>
): PortIncident {
  const existing = state.incidents.find(
    (inc) => inc.kind === incident.kind && inc.targetId === incident.targetId
  );
  if (existing) return existing;
  state.nextIncidentSeq += 1;
  const created: PortIncident = {
    ...incident,
    id: `PINC-${state.nextIncidentSeq}`,
  };
  state.incidents.push(created);
  return created;
}

export function triggerStsCraneFault(
  state: PortSimulationState,
  craneId?: string,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): boolean {
  const candidate =
    (craneId
      ? state.stsCranes.find((c) => c.id === craneId)
      : state.stsCranes.find(
          (c) => c.state !== 'FAULTED' && c.state !== 'REPAIRING'
        )) ?? null;
  if (!candidate) return false;
  if (candidate.state === 'FAULTED' || candidate.state === 'REPAIRING') {
    return false;
  }

  if (candidate.activeContainer) {
    const inFlight = candidate.activeContainer;
    if (candidate.state === 'DISCHARGING' || candidate.state === 'DUAL_CYCLING') {
      const targetVessel = state.vessels.find(
        (v) => v.id === candidate.targetVesselId
      );
      if (targetVessel) {
        targetVessel.importManifest.unshift(inFlight);
      } else {
        const stack = selectYardStackForContainer(state, inFlight, candidate.x);
        if (stack) placeContainerInStack(state, stack.id, inFlight);
      }
    } else {
      const stack = selectYardStackForContainer(state, inFlight, candidate.x);
      if (stack) placeContainerInStack(state, stack.id, inFlight);
    }
    candidate.activeContainer = null;
  }
  candidate.cycleTimerSec = 0;
  candidate.state = 'FAULTED';
  candidate.faultRemainingSec = 6;
  // Release any tractor assigned to wait under or drive to this faulted crane (conserving export boxes!)
  for (const t of state.tractors) {
    if (
      t.targetCraneId === candidate.id &&
      (t.state === 'TO_QUAY' || t.state === 'WAITING_CRANE' || t.state === 'TO_YARD_PICKUP' || t.state === 'WAITING_YARD_CRANE') &&
      t.taskKind !== 'RAIL_HAUL'
    ) {
      if (t.carrying) {
        const stack = selectYardStackForContainer(state, t.carrying, t.x);
        if (stack) placeContainerInStack(state, stack.id, t.carrying);
        t.carrying = null;
      }
      if (t.pendingPickupContainer) {
        const stack =
          (t.targetStackId ? state.yardStacks[t.targetStackId] : null) ??
          selectYardStackForContainer(state, t.pendingPickupContainer, t.x);
        if (stack) placeContainerInStack(state, stack.id, t.pendingPickupContainer);
        t.pendingPickupContainer = null;
      }
      t.state = 'IDLE';
      t.targetCraneId = undefined;
      t.targetStackId = undefined;
      t.waypoints = [];
      t.dwellTimerSec = 0;
      t.dwellTotalSec = undefined;
    }
  }
  if (!state.chaos.faultedCraneIds.includes(candidate.id)) {
    state.chaos.faultedCraneIds.push(candidate.id);
  }

  addOrFindIncident(state, {
    kind: 'CRANE_FAULT',
    status: 'ACTIVE',
    title: `${candidate.label} Drive Fault`,
    actionBadge: 'REPAIR CRANE',
    resolvingBadge: 'REPAIRING',
    targetId: candidate.id,
    x: candidate.x,
    y: candidate.y,
    cooldownSec: 6,
    remainingSec: 6,
  });

  if (emitEvent) {
    emitEvent(
      'CHAOS_INJECTED',
      `STS crane ${candidate.label} faulted — dispatch maintenance`,
      candidate.id
    );
  }
  return true;
}

export function startCraneRepair(
  state: PortSimulationState,
  craneId: string,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): boolean {
  const crane = state.stsCranes.find((c) => c.id === craneId);
  if (!crane) return false;
  const inc = state.incidents.find(
    (i) => i.kind === 'CRANE_FAULT' && i.targetId === craneId
  );
  if (inc && inc.status === 'ACTIVE') {
    inc.status = 'RESOLVING';
    crane.state = 'REPAIRING';
    if (emitEvent) {
      emitEvent(
        'INCIDENT_RESOLVING',
        `Repair crew servicing ${crane.label} (${inc.cooldownSec}s)`,
        crane.id
      );
    }
    return true;
  }
  return false;
}

export function repairStsCraneImmediate(
  state: PortSimulationState,
  craneId: string,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  const crane = state.stsCranes.find((c) => c.id === craneId);
  if (crane) {
    crane.state = 'IDLE';
    crane.activeContainer = null;
    crane.cycleTimerSec = 0;
    crane.faultRemainingSec = 0;
  }
  state.chaos.faultedCraneIds = state.chaos.faultedCraneIds.filter(
    (id) => id !== craneId
  );
  state.incidents = state.incidents.filter(
    (i) => !(i.kind === 'CRANE_FAULT' && i.targetId === craneId)
  );
  state.cranesRepairedCount += 1;
  state.incidentsResolvedCount += 1;
  if (emitEvent) {
    emitEvent('INCIDENT_RESOLVED', `STS crane ${craneId} back online`, craneId);
  }
}

export function toggleHighWind(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  state.chaos.highWindActive = !state.chaos.highWindActive;
  if (state.chaos.highWindActive) {
    addOrFindIncident(state, {
      kind: 'HIGH_WIND',
      status: 'ACTIVE',
      title: 'High Wind Berth Alert',
      actionBadge: 'CLEAR WIND',
      resolvingBadge: 'CLEARING',
      targetId: 'PORT-WIND',
      x: state.width * 0.5,
      y: 4.5,
      cooldownSec: 5,
      remainingSec: 5,
    });
    if (emitEvent) {
      emitEvent(
        'CHAOS_INJECTED',
        'High-wind gusts active — STS crane cycle speed reduced'
      );
    }
  } else {
    state.incidents = state.incidents.filter((i) => i.kind !== 'HIGH_WIND');
    if (emitEvent) {
      emitEvent('INCIDENT_RESOLVED', 'Wind advisory cleared — normal crane speed');
    }
  }
}

export function toggleCustomsEdiOutage(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  state.chaos.customsEdiOutage = !state.chaos.customsEdiOutage;
  if (state.chaos.customsEdiOutage) {
    addOrFindIncident(state, {
      kind: 'CUSTOMS_EDI',
      status: 'ACTIVE',
      title: 'Customs EDI Timeout',
      actionBadge: 'RESTORE EDI',
      resolvingBadge: 'RESTORING',
      targetId: 'EDI-HUB',
      x: state.ediHub.x + state.ediHub.width / 2,
      y: state.ediHub.y + 0.5,
      cooldownSec: 7,
      remainingSec: 7,
    });
    if (emitEvent) {
      emitEvent(
        'CHAOS_INJECTED',
        'Customs EDI gateway offline — clearances routing to DLQ'
      );
    }
  } else {
    state.incidents = state.incidents.filter((i) => i.kind !== 'CUSTOMS_EDI');
    for (const truck of state.trucks) {
      if (truck.customsBlocked) {
        truck.customsBlocked = false;
        truck.blockedContainerId = undefined;
      }
    }
    if (state.resilience.idempotentEdiRetryDlq) {
      runRetryPortDlq(state, emitEvent);
    }
    if (emitEvent) {
      emitEvent('INCIDENT_RESOLVED', 'Customs EDI gateway restored');
    }
  }
}

export function toggleReeferPowerOutage(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  state.chaos.reeferPowerOutage = !state.chaos.reeferPowerOutage;
  const reeferBlock = state.yardBlocks.find((b) => b.kind === 'REEFER');
  if (state.chaos.reeferPowerOutage) {
    addOrFindIncident(state, {
      kind: 'REEFER_POWER',
      status: 'ACTIVE',
      title: 'Reefer Power Trip',
      actionBadge: 'RESTORE PWR',
      resolvingBadge: 'RESTORING',
      targetId: reeferBlock?.id ?? 'BLK-R1',
      x: reeferBlock ? (reeferBlock.xStart + reeferBlock.xEnd) / 2 : 11,
      y: reeferBlock ? reeferBlock.yStart + 0.5 : 18,
      cooldownSec: 5,
      remainingSec: 5,
    });
    if (emitEvent) {
      emitEvent(
        'CHAOS_INJECTED',
        'Reefer block power trip — cold-chain temps climbing!'
      );
    }
  } else {
    state.incidents = state.incidents.filter((i) => i.kind !== 'REEFER_POWER');
    for (const stack of state.yardStackList) {
      for (const c of stack.tiers) {
        if (c.cargoType === 'REEFER') {
          c.reeferAlarm = false;
        }
      }
    }
    if (emitEvent) {
      emitEvent('INCIDENT_RESOLVED', 'Reefer shore power restored — cooling');
    }
  }
}

export function toggleDrayageSurge(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  state.chaos.drayageSurgeActive = !state.chaos.drayageSurgeActive;
  if (emitEvent) {
    emitEvent(
      state.chaos.drayageSurgeActive ? 'CHAOS_INJECTED' : 'INCIDENT_RESOLVED',
      state.chaos.drayageSurgeActive
        ? 'Drayage Gate Surge (3× truck arrivals active)'
        : 'Drayage truck arrival rate normalized'
    );
  }
}

export function stepPortIncidents(
  state: PortSimulationState,
  dtSec: number,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  // In Autopilot mode, auto-begin resolving active incidents after a brief visible alert
  if (!state.manualOperations) {
    for (const inc of state.incidents) {
      if (inc.status === 'ACTIVE') {
        inc.status = 'RESOLVING';
        if (inc.kind === 'CRANE_FAULT') {
          const crane = state.stsCranes.find((c) => c.id === inc.targetId);
          if (crane) crane.state = 'REPAIRING';
        }
      }
    }
  }

  for (let i = state.incidents.length - 1; i >= 0; i--) {
    const inc = state.incidents[i];
    if (inc.status !== 'RESOLVING') continue;
    inc.remainingSec = Math.max(0, inc.remainingSec - dtSec);
    if (inc.remainingSec > 0) continue;

    if (inc.kind === 'CRANE_FAULT') {
      repairStsCraneImmediate(state, inc.targetId, emitEvent);
    } else if (inc.kind === 'CUSTOMS_EDI') {
      state.chaos.customsEdiOutage = false;
      state.incidents.splice(i, 1);
      state.incidentsResolvedCount += 1;
      for (const truck of state.trucks) {
        if (truck.customsBlocked) {
          truck.customsBlocked = false;
          truck.blockedContainerId = undefined;
        }
      }
      runRetryPortDlq(state, emitEvent);
      if (emitEvent) {
        emitEvent('INCIDENT_RESOLVED', 'Customs EDI gateway restored');
      }
    } else if (inc.kind === 'REEFER_POWER') {
      state.chaos.reeferPowerOutage = false;
      state.incidents.splice(i, 1);
      state.incidentsResolvedCount += 1;
      for (const stack of state.yardStackList) {
        for (const c of stack.tiers) {
          if (c.cargoType === 'REEFER') c.reeferAlarm = false;
        }
      }
      if (emitEvent) {
        emitEvent('INCIDENT_RESOLVED', 'Reefer power restored — temps stabilizing');
      }
    } else if (inc.kind === 'HIGH_WIND') {
      state.chaos.highWindActive = false;
      state.incidents.splice(i, 1);
      state.incidentsResolvedCount += 1;
      if (emitEvent) {
        emitEvent('INCIDENT_RESOLVED', 'Wind advisory cleared');
      }
    }
  }
}
