import type {
  AirOptimizationReport,
  AirSimulationState,
  AwbPallet,
  Freighter,
  Uld,
  UldRackBay,
  XRayTunnel,
} from './types';

export function preferredZoneForUld(uld: Uld): UldRackBay['zone'] {
  if (uld.type === 'RKN') return 'PHARMA_COLD';
  if (uld.type === 'DGR' || uld.type === 'VAL') return 'DGR_VAULT';
  if (uld.flow === 'EXPORT') return 'EXPORT_STAGE';
  return 'GENERAL';
}

export function isBayIdealForUld(bay: UldRackBay, uld: Uld): boolean {
  return bay.zone === preferredZoneForUld(uld);
}

export function countMisplacedBays(state: AirSimulationState): {
  misplaced: number;
  coldRisks: number;
} {
  let misplaced = 0;
  let coldRisks = 0;
  for (const bay of state.rackBayList) {
    if (!bay.uld) continue;
    if (!isBayIdealForUld(bay, bay.uld)) misplaced++;
    if (bay.uld.type === 'RKN' && !bay.isColdPowered) coldRisks++;
  }
  return { misplaced, coldRisks };
}

export function selectBayForUld(
  state: AirSimulationState,
  uld: Uld,
  fromX: number
): UldRackBay | null {
  const empty = state.rackBayList.filter((b) => b.uld === null);
  if (empty.length === 0) return null;

  const strategy = state.cms.bayAllocation;

  if (strategy === 'NEAREST') {
    return empty.reduce((best, b) =>
      Math.abs(b.x - fromX) < Math.abs(best.x - fromX) ? b : best
    );
  }

  const wantedZone = preferredZoneForUld(uld);
  const matching = empty.filter((b) => b.zone === wantedZone);
  const pool = matching.length > 0 ? matching : empty;

  if (strategy === 'FLIGHT_WAVE') {
    // Place urgent/early-cutoff ULDs closer to east export deck or center BUP lane
    const anchorX = uld.flow === 'EXPORT' ? 44 : 26;
    return pool.reduce((best, b) =>
      Math.abs(b.x - anchorX) < Math.abs(best.x - anchorX) ? b : best
    );
  }

  // ZONE_SEGREGATED: nearest bay within matching zone
  return pool.reduce((best, b) =>
    Math.abs(b.x - fromX) < Math.abs(best.x - fromX) ? b : best
  );
}

export function optimizeAirTerminalBays(
  state: AirSimulationState
): AirOptimizationReport {
  const before = countMisplacedBays(state);
  const occupiedUlds: Uld[] = [];

  for (const bay of state.rackBayList) {
    if (bay.uld) {
      occupiedUlds.push(bay.uld);
      bay.uld = null;
    }
  }

  // Place RKN first, then DGR/VAL, then EXPORT, then GENERAL so specialized zones never starve
  const priority = (u: Uld) => {
    if (u.type === 'RKN') return 0;
    if (u.type === 'DGR' || u.type === 'VAL') return 1;
    if (u.flow === 'EXPORT') return 2;
    return 3;
  };
  occupiedUlds.sort((a, b) => priority(a) - priority(b) || a.cutoffSec - b.cutoffSec);

  for (const uld of occupiedUlds) {
    const wanted = preferredZoneForUld(uld);
    const matching = state.rackBayList.filter((b) => b.uld === null && b.zone === wanted);
    const target =
      matching[0] ?? state.rackBayList.find((b) => b.uld === null) ?? null;
    if (target) {
      target.uld = uld;
      if (target.isColdPowered && uld.type === 'RKN') {
        uld.tempC = Math.min(uld.tempC, Math.max(state.coldRoomTempC, 4.0));
        uld.tempAlarm = uld.tempC > 8.0;
      }
    }
  }

  const after = countMisplacedBays(state);
  const improvementPct =
    before.misplaced > 0
      ? Math.round(((before.misplaced - after.misplaced) / before.misplaced) * 100)
      : 0;

  state.rackRevision++;
  state.optimizationsUsed++;
  const report: AirOptimizationReport = {
    misplacedBefore: before.misplaced,
    misplacedAfter: after.misplaced,
    coldRisksFixed: Math.max(0, before.coldRisks - after.coldRisks),
    improvementPct,
    simSeconds: state.simSeconds,
  };
  state.lastOptimizationReport = report;
  return report;
}

export function scrambleAirHall(state: AirSimulationState): number {
  const ulds: Uld[] = [];
  for (const bay of state.rackBayList) {
    if (bay.uld) {
      ulds.push(bay.uld);
      bay.uld = null;
    }
  }
  if (ulds.length === 0) return 0;

  // Deliberately place RKN into non-cold bays and mix zones
  let moved = 0;
  for (const uld of ulds) {
    const wrong = state.rackBayList.filter(
      (b) => b.uld === null && !isBayIdealForUld(b, uld)
    );
    const target =
      wrong[0] ?? state.rackBayList.find((b) => b.uld === null) ?? null;
    if (target) {
      target.uld = uld;
      if (uld.type === 'RKN' && !target.isColdPowered) {
        uld.tempC = Math.max(uld.tempC, 7.6);
      }
      moved++;
    }
  }
  state.rackRevision++;
  return moved;
}

export function selectXrayTunnel(
  state: AirSimulationState,
  pallet: AwbPallet
): XRayTunnel | null {
  const usable = state.xrayTunnels.filter(
    (t) => t.state !== 'FAULTED' && t.state !== 'REPAIRING'
  );
  if (usable.length === 0) {
    return state.xrayTunnels[0] ?? null;
  }

  if (state.cms.screeningPolicy === 'SPX_FAST_TRACK' && pallet.knownConsignor) {
    // Fast-track known consignor pallets bypass the queue cleanly
    pallet.securityStatus = 'SPX';
    state.spxFastTrackedCount++;
    return null;
  }

  if (state.cms.screeningPolicy === 'LOAD_BALANCED') {
    return usable.reduce((best, t) => {
      const loadT = t.queue.length + (t.activePallet ? 1 : 0) + (t.state === 'ETD_ALARM' ? 2 : 0);
      const loadB = best.queue.length + (best.activePallet ? 1 : 0) + (best.state === 'ETD_ALARM' ? 2 : 0);
      return loadT < loadB ? t : best;
    });
  }

  // STANDARD: round-robin / first lowest queue
  return usable.reduce((best, t) =>
    t.queue.length < best.queue.length ? t : best
  );
}

export function pickFreighterPriority(
  state: AirSimulationState,
  a: Freighter,
  b: Freighter
): number {
  const mode = state.cms.standDispatch;
  if (mode === 'EARLIEST_STD') {
    return a.stdCutoffSec - b.stdCutoffSec;
  }
  if (mode === 'PRIORITY_CARGO') {
    const score = (f: Freighter) =>
      [...f.importMainManifest, ...f.importLowerManifest].filter(
        (u) => u.type === 'RKN' || u.type === 'VAL'
      ).length;
    return score(b) - score(a) || a.stdCutoffSec - b.stdCutoffSec;
  }
  return a.arrivalSec - b.arrivalSec;
}
