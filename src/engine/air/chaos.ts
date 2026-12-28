import type { AirEventType, AirSimulationState } from './types';

type EmitFn = (type: AirEventType, message: string, entityId?: string) => void;

export const LOADER_REPAIR_COOLDOWN_SEC = 6;
export const XRAY_REPAIR_COOLDOWN_SEC = 5;

export function triggerLoaderFault(
  state: AirSimulationState,
  loaderId: string | undefined,
  emit: EmitFn
): string | null {
  const target = loaderId
    ? state.loaders.find((l) => l.id === loaderId)
    : state.loaders.find(
        (l) => l.state !== 'FAULTED' && l.state !== 'REPAIRING'
      );
  if (!target) return null;

  // Conserve any in-flight ULD back to the freighter manifest or export deck
  if (target.activeUld) {
    const freighter = state.freighters.find((f) => f.id === target.targetFreighterId);
    if (target.state === 'UNLOADING' && freighter) {
      if (target.kind === 'MDL') {
        freighter.importMainManifest.unshift(target.activeUld);
      } else {
        freighter.importLowerManifest.unshift(target.activeUld);
      }
    } else if (target.state === 'LOADING') {
      state.exportDeckQueue.unshift(target.activeUld);
    }
    target.activeUld = null;
  }

  target.state = 'FAULTED';
  target.faultRemainingSec = LOADER_REPAIR_COOLDOWN_SEC;
  target.cycleTimerSec = 0;
  if (!state.chaos.faultedLoaderIds.includes(target.id)) {
    state.chaos.faultedLoaderIds.push(target.id);
  }
  emit('FAULT_TRIGGERED', `${target.label} hydraulic fault — repair required`, target.id);
  return target.id;
}

export function repairLoader(
  state: AirSimulationState,
  loaderId: string,
  emit: EmitFn
): boolean {
  const loader = state.loaders.find((l) => l.id === loaderId);
  if (!loader || loader.state !== 'FAULTED') return false;
  loader.state = 'REPAIRING';
  loader.faultRemainingSec = LOADER_REPAIR_COOLDOWN_SEC;
  emit('MANUAL_ACTION', `Dispatching maintenance crew to ${loader.label}`, loader.id);
  return true;
}

export function triggerXrayFault(
  state: AirSimulationState,
  xrayId: string | undefined,
  emit: EmitFn
): string | null {
  const target = xrayId
    ? state.xrayTunnels.find((x) => x.id === xrayId)
    : state.xrayTunnels.find(
        (x) => x.state !== 'FAULTED' && x.state !== 'REPAIRING'
      );
  if (!target) return null;

  if (target.activePallet) {
    target.queue.unshift(target.activePallet);
    target.activePallet = null;
  }
  target.state = 'FAULTED';
  target.faultRemainingSec = XRAY_REPAIR_COOLDOWN_SEC;
  target.timerSec = 0;
  if (!state.chaos.faultedXrayIds.includes(target.id)) {
    state.chaos.faultedXrayIds.push(target.id);
  }
  emit('FAULT_TRIGGERED', `${target.label} scanner fault — queue paused`, target.id);
  return target.id;
}

export function repairXray(
  state: AirSimulationState,
  xrayId: string,
  emit: EmitFn
): boolean {
  const tunnel = state.xrayTunnels.find((x) => x.id === xrayId);
  if (!tunnel || tunnel.state !== 'FAULTED') return false;
  tunnel.state = 'REPAIRING';
  tunnel.faultRemainingSec = XRAY_REPAIR_COOLDOWN_SEC;
  emit('MANUAL_ACTION', `Technician rebooting ${tunnel.label}`, tunnel.id);
  return true;
}

export function resolveEtdHold(
  state: AirSimulationState,
  xrayId: string,
  emit: EmitFn
): boolean {
  const tunnel = state.xrayTunnels.find((x) => x.id === xrayId);
  if (!tunnel || tunnel.state !== 'ETD_ALARM') return false;
  if (tunnel.activePallet) {
    tunnel.activePallet.securityStatus = 'SPX';
    // Move cleared pallet directly to a Build-Up station buffer
    const bu =
      state.bupStations
        .filter((b) => b.kind === 'BUILDUP')
        .sort((a, b) => a.palletBuffer.length - b.palletBuffer.length)[0] ?? null;
    if (bu) {
      bu.palletBuffer.push(tunnel.activePallet);
    }
    tunnel.scannedCount++;
    tunnel.activePallet = null;
  }
  tunnel.state = 'IDLE';
  tunnel.timerSec = 0;
  state.incidentsResolvedCount++;
  emit('ETD_RESOLVED', `Secondary ETD swab cleared at ${tunnel.label} → SPX`, tunnel.id);
  return true;
}

export function toggleFogGroundStop(state: AirSimulationState, emit: EmitFn): void {
  state.chaos.fogGroundStop = !state.chaos.fogGroundStop;
  if (state.chaos.fogGroundStop) {
    emit('FAULT_TRIGGERED', 'Low-visibility fog hold — taxi & apron GSE slowed');
  } else {
    state.incidentsResolvedCount++;
    emit('FAULT_RESOLVED', 'Fog cleared — normal ATC & apron speeds resumed');
  }
}

export function toggleXrayAlarmSpike(state: AirSimulationState, emit: EmitFn): void {
  state.chaos.xrayAlarmSpike = !state.chaos.xrayAlarmSpike;
  if (state.chaos.xrayAlarmSpike) {
    emit('FAULT_TRIGGERED', 'X-Ray alarm spike — elevated secondary ETD holds');
  } else {
    emit('FAULT_RESOLVED', 'Screening alarm rate returned to nominal');
  }
}

export function toggleCustomsEdiOutage(state: AirSimulationState, emit: EmitFn): void {
  state.chaos.customsEdiOutage = !state.chaos.customsEdiOutage;
  if (state.chaos.customsEdiOutage) {
    emit('FAULT_TRIGGERED', 'e-AWB / Customs EDI outage — releases queued to DLQ');
  } else {
    emit('FAULT_RESOLVED', 'e-AWB / Customs EDI link restored');
    if (state.resilience.idempotentEdiRetryDlq && state.dlq.length > 0) {
      retryAirDlq(state, emit);
    }
  }
}

export function toggleChillerOutage(state: AirSimulationState, emit: EmitFn): void {
  state.chaos.chillerOutage = !state.chaos.chillerOutage;
  if (state.chaos.chillerOutage) {
    emit('CHILLER_ALERT', 'CEIV Pharma chiller trip — cold-room temp rising!');
  } else {
    state.incidentsResolvedCount++;
    emit('FAULT_RESOLVED', 'CEIV Pharma chiller restored — cooling to 4.0°C');
  }
}

export function toggleExpressSurge(state: AirSimulationState, emit: EmitFn): void {
  state.chaos.expressSurge = !state.chaos.expressSurge;
  if (state.chaos.expressSurge) {
    emit('FAULT_TRIGGERED', '3× Express wave surge — heavy forwarder truck inflow');
  } else {
    emit('FAULT_RESOLVED', 'Express surge subsided');
  }
}

export function retryAirDlq(state: AirSimulationState, emit: EmitFn): number {
  if (state.dlq.length === 0) return 0;
  const count = state.dlq.length;
  for (const entry of state.dlq) {
    if (entry.targetTruckId) {
      const truck = state.trucks.find((t) => t.id === entry.targetTruckId);
      if (truck) truck.customsBlocked = false;
    }
    if (entry.uldId) {
      for (const bay of state.rackBayList) {
        if (bay.uld && bay.uld.id === entry.uldId) {
          bay.uld.customsStatus = 'CLEARED';
        }
      }
    }
    for (const dock of state.docks) {
      for (const p of dock.stagedImports) {
        if (p.id === entry.palletId || p.awbId === entry.awbId) {
          p.customsStatus = 'CLEARED';
        }
      }
    }
  }
  state.dlq = [];
  state.incidentsResolvedCount++;
  emit('DLQ_RETRIED', `Idempotent e-AWB replay cleared ${count} pending customs entries`);
  return count;
}

export function stepFaultTimersAndColdChain(
  state: AirSimulationState,
  dt: number,
  emit: EmitFn
): void {
  // Loader repair countdowns
  for (const loader of state.loaders) {
    if (loader.state === 'REPAIRING') {
      loader.faultRemainingSec -= dt;
      if (loader.faultRemainingSec <= 0) {
        loader.faultRemainingSec = 0;
        loader.state = 'IDLE';
        state.chaos.faultedLoaderIds = state.chaos.faultedLoaderIds.filter(
          (id) => id !== loader.id
        );
        state.incidentsResolvedCount++;
        emit('FAULT_RESOLVED', `${loader.label} back online`, loader.id);
      }
    }
  }

  // X-Ray repair countdowns
  for (const tunnel of state.xrayTunnels) {
    if (tunnel.state === 'REPAIRING') {
      tunnel.faultRemainingSec -= dt;
      if (tunnel.faultRemainingSec <= 0) {
        tunnel.faultRemainingSec = 0;
        tunnel.state = 'IDLE';
        state.chaos.faultedXrayIds = state.chaos.faultedXrayIds.filter(
          (id) => id !== tunnel.id
        );
        state.incidentsResolvedCount++;
        emit('FAULT_RESOLVED', `${tunnel.label} restored to service`, tunnel.id);
      }
    }
  }

  // CEIV Pharma cold-room thermal curve
  const riseRate = state.resilience.dynamicGseEtvRebalance ? 0.1 : 0.22;
  if (state.chaos.chillerOutage) {
    state.coldRoomTempC = Math.min(16.0, state.coldRoomTempC + riseRate * dt);
  } else {
    state.coldRoomTempC = Math.max(4.0, state.coldRoomTempC - 0.55 * dt);
  }

  let bayTempDirty = false;
  for (const bay of state.rackBayList) {
    if (bay.isColdPowered) {
      bay.tempC = state.coldRoomTempC;
    }
    if (bay.uld && bay.uld.type === 'RKN') {
      const prevAlarm = bay.uld.tempAlarm;
      if (bay.isColdPowered && !state.chaos.chillerOutage) {
        bay.uld.tempC = Math.max(4.0, bay.uld.tempC - 0.45 * dt);
      } else if (bay.isColdPowered && state.chaos.chillerOutage) {
        bay.uld.tempC = Math.min(16.0, Math.max(bay.uld.tempC, state.coldRoomTempC));
      } else {
        // Non-cold bay warms active RKN container
        bay.uld.tempC = Math.min(16.0, bay.uld.tempC + 0.18 * dt);
      }
      bay.uld.tempAlarm = bay.uld.tempC > 8.0;
      if (bay.uld.tempAlarm !== prevAlarm) bayTempDirty = true;

      state.coldChainSamples++;
      if (!bay.uld.tempAlarm) state.coldChainOkSamples++;
    }
  }
  if (bayTempDirty) {
    state.rackRevision++;
  }
}
