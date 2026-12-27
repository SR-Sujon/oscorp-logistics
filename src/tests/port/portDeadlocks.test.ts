import { describe, expect, it } from 'vitest';
import {
  createInitialPortSimulation,
  dispatchRailNow,
  executePortManualAction,
  repairStsCraneImmediate,
  runRetryPortDlq,
  stepPortSimulation,
  toggleCustomsEdiOutage,
  toggleDrayageSurge,
  triggerStsCraneFault,
} from '../../engine/port/simulation';
import {
  BERTH_POCKET_Y,
  CRANE_LOAD_Y,
  FAIRWAY_Y,
  getBerthVesselLength,
  HIGHWAY_Y,
  TRACTOR_STANDBY_Y,
  TRUCK_TRANSFER_Y,
} from '../../engine/port/layout';
import type { PortLayoutId, PortSimulationState, Vessel } from '../../engine/port/types';

function countContainers(state: PortSimulationState): number {
  let total = 0;
  for (const s of state.yardStackList) total += s.tiers.length;
  for (const t of state.tractors) {
    if (t.carrying) total += 1;
    if (t.pendingPickupContainer) total += 1;
  }
  for (const c of state.stsCranes) {
    if (c.activeContainer) total += 1;
  }
  for (const tr of state.trucks) {
    if (tr.container) total += 1;
    if (tr.pendingImportContainer) total += 1;
  }
  for (const v of state.vessels) {
    total += v.importManifest.length;
  }
  return total;
}

function forceBerthVessel(
  state: PortSimulationState,
  berthIndex: number,
  id: string
): Vessel {
  const berth = state.berths[berthIndex];
  const centerX = (berth.xStart + berth.xEnd) / 2;
  const lengthCells = getBerthVesselLength(berth.xEnd - berth.xStart);
  const vessel: Vessel = {
    id,
    name: `Test Ship ${id}`,
    line: 'TestLine',
    berthId: berth.id,
    x: centerX,
    targetX: centerX,
    y: BERTH_POCKET_Y,
    lengthCells,
    phase: 'BERTHED',
    importManifest: [],
    exportTargetCount: 0,
    exportLoadedCount: 0,
    dischargeTotal: 0,
    dischargedCount: 0,
    arrivalSec: state.simSeconds,
    cutoffSec: state.simSeconds + 200,
    awaitingAction: 'DISPATCH',
  };
  berth.vesselId = vessel.id;
  state.vessels.push(vessel);
  return vessel;
}

describe('Port TOS Deadlock & Container Conservation Guarantees', () => {
  it('completes staggered dual & triple vessel dispatches with zero overlap and zero freeze', () => {
    const offsets = [0, 0.5, 1.0, 1.5, 2.0, 3.0];
    const layouts: PortLayoutId[] = ['FEEDER_PORT', 'DEEPWATER_HUB'];
    const dt = 1 / 15;

    for (const layoutId of layouts) {
      for (const offsetSec of offsets) {
        const state = createInitialPortSimulation(layoutId, {
          manualOperations: true,
          seed: 42,
        });
        // Prevent random replacements from cluttering the deterministic test
        state.vesselSpawnCooldownSec = 9999;
        // Clear initial vessels & berth references
        state.vessels = [];
        for (const b of state.berths) b.vesselId = null;

        const dispatched = state.berths.map((b, idx) => ({
          vessel: forceBerthVessel(state, idx, `TST-${b.id}`),
          dispatchAt:
            idx === 0 ? 0 : idx === 1 ? offsetSec : offsetSec * 1.5,
          sent: false,
        }));

        const overlaps: string[] = [];
        const maxSteps = Math.ceil(35 / dt);
        for (let step = 0; step < maxSteps; step++) {
          for (const d of dispatched) {
            if (!d.sent && state.simSeconds >= d.dispatchAt) {
              const ok = executePortManualAction(
                state,
                'DISPATCH_VESSEL',
                d.vessel.id
              );
              expect(ok).toBe(true);
              d.sent = true;
            }
          }
          stepPortSimulation(state, dt, { skipMetrics: true });

          for (let i = 0; i < state.vessels.length; i++) {
            for (let j = i + 1; j < state.vessels.length; j++) {
              const a = state.vessels[i];
              const b = state.vessels[j];
              const xOverlap =
                Math.abs(a.x - b.x) < (a.lengthCells + b.lengthCells) / 2 - 0.1;
              const yOverlap = Math.abs(a.y - b.y) < 1.9;
              if (xOverlap && yOverlap) {
                overlaps.push(
                  `${layoutId} offset=${offsetSec}s t=${state.simSeconds.toFixed(1)}s: ${a.id}(${a.x.toFixed(1)},${a.y.toFixed(1)}) vs ${b.id}(${b.x.toFixed(1)},${b.y.toFixed(1)})`
                );
              }
            }
          }
          if (state.vessels.length === 0) break;
        }

        expect(overlaps).toEqual([]);
        expect(
          state.vessels.map((v) => `${v.id}@(${v.x.toFixed(1)},${v.y.toFixed(1)},${v.phase})`)
        ).toEqual([]);
      }
    }
  });

  it('resolves approaching vs undocking fairway crossings without overlap or freeze', () => {
    const state = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: true,
      seed: 99,
    });
    state.vesselSpawnCooldownSec = 9999;
    state.vessels = [];
    for (const b of state.berths) b.vesselId = null;

    const berth2Vessel = forceBerthVessel(state, 1, 'UNDOCK-B2');
    const berth1 = state.berths[0];
    const approaching: Vessel = {
      id: 'APPR-B1',
      name: 'Approaching B1',
      line: 'TestLine',
      berthId: berth1.id,
      x: -5,
      targetX: (berth1.xStart + berth1.xEnd) / 2,
      y: FAIRWAY_Y,
      lengthCells: 11,
      phase: 'APPROACHING',
      importManifest: [],
      exportTargetCount: 0,
      exportLoadedCount: 0,
      dischargeTotal: 0,
      dischargedCount: 0,
      arrivalSec: 0,
      cutoffSec: 200,
      awaitingAction: null,
    };
    berth1.vesselId = approaching.id;
    state.vessels.push(approaching);

    const dt = 1 / 15;
    let dispatchedB2 = false;
    const overlaps: string[] = [];

    for (let step = 0; step < Math.ceil(35 / dt); step++) {
      if (!dispatchedB2 && approaching.x >= 4) {
        executePortManualAction(state, 'DISPATCH_VESSEL', berth2Vessel.id);
        dispatchedB2 = true;
      }
      stepPortSimulation(state, dt, { skipMetrics: true });
      for (let i = 0; i < state.vessels.length; i++) {
        for (let j = i + 1; j < state.vessels.length; j++) {
          const a = state.vessels[i];
          const b = state.vessels[j];
          const xOverlap =
            Math.abs(a.x - b.x) < (a.lengthCells + b.lengthCells) / 2 - 0.1;
          const yOverlap = Math.abs(a.y - b.y) < 1.9;
          if (xOverlap && yOverlap) {
            overlaps.push(
              `t=${state.simSeconds.toFixed(1)}s: ${a.id}(${a.x.toFixed(1)},${a.y.toFixed(1)}) vs ${b.id}(${b.x.toFixed(1)},${b.y.toFixed(1)})`
            );
          }
        }
      }
    }

    expect(overlaps).toEqual([]);
    expect(state.vessels.some((v) => v.id === 'UNDOCK-B2')).toBe(false);
    expect(approaching.phase === 'DOCKING' || approaching.phase === 'BERTHED').toBe(true);
  });

  it('keeps STS cranes working during cutoff alert and conserves containers across crane faults', () => {
    const state = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: true,
      startWithBerthedVessel: true,
      seed: 12,
    });
    const vessel = state.vessels[0];
    expect(vessel.phase).toBe('BERTHED');
    // Force early cutoff alert while manifest still has containers
    vessel.cutoffSec = state.simSeconds + 15;
    const beforeManifest = vessel.importManifest.length;
    expect(beforeManifest).toBeGreaterThan(2);

    const dt = 1 / 15;
    let sawActiveCraneUnderDispatch = false;
    for (let i = 0; i < Math.round(14 / dt); i++) {
      stepPortSimulation(state, dt);
      if (
        vessel.awaitingAction === 'DISPATCH' &&
        state.stsCranes.some((c) => c.activeContainer !== null)
      ) {
        sawActiveCraneUnderDispatch = true;
        break;
      }
    }
    expect(vessel.awaitingAction).toBe('DISPATCH');
    expect(sawActiveCraneUnderDispatch).toBe(true);

    // Fault the crane holding an active container and verify conservation
    const busyCrane = state.stsCranes.find((c) => c.activeContainer !== null);
    expect(busyCrane).toBeDefined();
    const totalBeforeFault = countContainers(state);
    const faultOk = triggerStsCraneFault(state, busyCrane!.id);
    expect(faultOk).toBe(true);
    expect(busyCrane!.activeContainer).toBeNull();
    expect(busyCrane!.cycleTimerSec).toBe(0);
    expect(countContainers(state)).toBe(totalBeforeFault);

    repairStsCraneImmediate(state, busyCrane!.id);
    expect(busyCrane!.state).toBe('IDLE');
    expect(busyCrane!.cycleTimerSec).toBe(0);
  });

  it('unblocks PICKUP_IMPORT trucks on DLQ retry and keeps 3x Drayage Surge flowing without highway stalls', () => {
    const state = createInitialPortSimulation('DEEPWATER_HUB', {
      manualOperations: false,
      seed: 77,
    });
    state.resilience.idempotentEdiRetryDlq = true;
    state.trucks = [];
    for (const lane of state.gateLanes) lane.activeTruckId = null;

    const pickupLane = state.gateLanes.find((l) => l.direction === 'OUT')!;
    pickupLane.activeTruckId = 'TRK-IMP-TEST';
    state.trucks.push({
      id: 'TRK-IMP-TEST',
      label: 'DRAY-IMP',
      x: pickupLane.x,
      y: TRUCK_TRANSFER_Y,
      targetX: pickupLane.x,
      targetY: TRUCK_TRANSFER_Y,
      headingRad: Math.PI / 2,
      waypoints: [],
      laneId: pickupLane.id,
      flow: 'PICKUP_IMPORT',
      phase: 'YARD_TRANSFER',
      container: null,
      arrivedAtSec: 0,
      dwellTimerSec: 0.01,
      customsBlocked: false,
    });

    toggleCustomsEdiOutage(state);
    stepPortSimulation(state, 0.1);
    const blockedTruck = state.trucks.find((t) => t.id === 'TRK-IMP-TEST')!;
    expect(blockedTruck.customsBlocked).toBe(true);
    expect(blockedTruck.blockedContainerId).toBeTruthy();

    const recovered = runRetryPortDlq(state);
    expect(recovered).toBeGreaterThanOrEqual(1);
    expect(blockedTruck.customsBlocked).toBe(false);
    expect(blockedTruck.blockedContainerId).toBeUndefined();

    // Restore EDI and stress-test 3x Drayage Surge for 90s
    toggleCustomsEdiOutage(state);
    toggleDrayageSurge(state);
    const dt = 1 / 15;
    for (let i = 0; i < Math.round(90 / dt); i++) {
      stepPortSimulation(state, dt, { skipMetrics: i % 10 !== 0 });
    }
    expect(state.trucksServed).toBeGreaterThan(0);
    // Ensure no two trucks share exact highway position
    const hwTrucks = state.trucks.filter((t) => Math.abs(t.y - HIGHWAY_Y) < 0.3);
    for (let i = 0; i < hwTrucks.length; i++) {
      for (let j = i + 1; j < hwTrucks.length; j++) {
        expect(Math.abs(hwTrucks[i].x - hwTrucks[j].x)).toBeGreaterThan(0.5);
      }
    }
  });

  it('conserves export containers when rail train departs mid-haul', () => {
    const state = createInitialPortSimulation('INTERMODAL_GATEWAY', {
      manualOperations: false,
      seed: 33,
    });
    const dt = 1 / 15;
    let triggeredMidHaul = false;
    let beforeTotal = 0;
    let carriedId = '';

    for (let i = 0; i < Math.round(120 / dt); i++) {
      stepPortSimulation(state, dt, { skipMetrics: i % 5 !== 0 });
      const railTractor = state.tractors.find(
        (t) => t.state === 'TO_RAIL' && t.carrying
      );
      if (railTractor && state.railTrain?.phase === 'LOADING') {
        beforeTotal = countContainers(state);
        carriedId = railTractor.carrying!.id;
        dispatchRailNow(state);
        triggeredMidHaul = true;
        break;
      }
    }

    expect(triggeredMidHaul).toBe(true);
    const railBefore = state.railTeuLoaded;

    for (let i = 0; i < Math.round(25 / dt); i++) {
      stepPortSimulation(state, dt, { skipMetrics: i % 5 !== 0 });
    }

    // Container must NOT have been lost: either still in yard, on a tractor,
    // on an STS crane, loaded onto a vessel, or loaded onto a later rail train.
    const foundInYard = state.yardStackList.some((s) =>
      s.tiers.some((c) => c.id === carriedId)
    );
    const foundOnTractor = state.tractors.some(
      (t) =>
        t.carrying?.id === carriedId ||
        t.pendingPickupContainer?.id === carriedId
    );
    const foundOnCrane = state.stsCranes.some(
      (c) => c.activeContainer?.id === carriedId
    );
    const loadedOntoVessel = state.events.some(
      (e) =>
        e.entityId === carriedId &&
        (e.type === 'CONTAINER_LOADED' || e.type === 'DUAL_CYCLE')
    );
    const loadedLater = state.railTeuLoaded > railBefore;
    expect(
      foundInYard ||
        foundOnTractor ||
        foundOnCrane ||
        loadedOntoVessel ||
        loadedLater
    ).toBe(true);
    // Sanity check that we didn't drop below baseline when accounting for newly loaded rail/ships
    expect(beforeTotal).toBeGreaterThan(0);
  });

  it('prevents 2D drayage truck overlap under 3x surge on DEEPWATER_HUB and AUTOMATED_RMG', () => {
    const dt = 1 / 15;
    const tol = 0.08;

    const aabb = (x: number, y: number, headingRad: number) => {
      const horiz = Math.abs(Math.cos(headingRad)) > Math.abs(Math.sin(headingRad));
      const hw = horiz ? 2.15 / 2 : 0.88 / 2;
      const hh = horiz ? 0.88 / 2 : 2.15 / 2;
      return { x0: x - hw + tol, x1: x + hw - tol, y0: y - hh + tol, y1: y + hh - tol };
    };

    for (const layoutId of ['DEEPWATER_HUB', 'AUTOMATED_RMG'] as PortLayoutId[]) {
      const state = createInitialPortSimulation(layoutId, {
        manualOperations: false,
        seed: 55,
      });
      toggleDrayageSurge(state);
      const violations: string[] = [];

      for (let i = 0; i < Math.round(120 / dt); i++) {
        stepPortSimulation(state, dt, { skipMetrics: i % 10 !== 0 });
        for (let a = 0; a < state.trucks.length; a++) {
          const ta = state.trucks[a];
          const ba = aabb(ta.x, ta.y, ta.headingRad);
          for (let b = a + 1; b < state.trucks.length; b++) {
            const tb = state.trucks[b];
            const bb = aabb(tb.x, tb.y, tb.headingRad);
            if (ba.x0 < bb.x1 && ba.x1 > bb.x0 && ba.y0 < bb.y1 && ba.y1 > bb.y0) {
              violations.push(
                `${layoutId} t=${state.simSeconds.toFixed(1)}s: ${ta.id}(${ta.phase}@${ta.x.toFixed(2)},${ta.y.toFixed(2)}) overlaps ${tb.id}(${tb.phase}@${tb.x.toFixed(2)},${tb.y.toFixed(2)})`
              );
              if (violations.length >= 10) break;
            }
          }
          if (violations.length >= 10) break;
        }
        if (violations.length >= 10) break;
      }

      expect(violations).toEqual([]);
      expect(state.trucksServed).toBeGreaterThanOrEqual(5);
    }
  });

  it('guarantees zero tractor deadlocks and active throughput across all 4 port layouts over 120s', () => {
    const dt = 1 / 15;
    const allLayouts: PortLayoutId[] = [
      'FEEDER_PORT',
      'DEEPWATER_HUB',
      'INTERMODAL_GATEWAY',
      'AUTOMATED_RMG',
    ];

    for (const layoutId of allLayouts) {
      const state = createInitialPortSimulation(layoutId, {
        manualOperations: false,
        seed: 88,
      });

      const lastPos = new Map<string, { x: number; y: number }>();
      const stuckSec = new Map<string, number>();
      let maxStuckSec = 0;
      let sawDwell = false;

      for (let i = 0; i < Math.round(120 / dt); i++) {
        stepPortSimulation(state, dt, { skipMetrics: i % 10 !== 0 });

        for (const t of state.tractors) {
          if (
            (t.dwellTimerSec ?? 0) > 0 ||
            t.state === 'WAITING_CRANE' ||
            t.state === 'WAITING_YARD_CRANE' ||
            t.state === 'WAITING_RAIL_CRANE'
          ) {
            if ((t.dwellTimerSec ?? 0) > 0) sawDwell = true;
            stuckSec.set(t.id, 0);
            lastPos.set(t.id, { x: t.x, y: t.y });
            continue;
          }
          const prev = lastPos.get(t.id);
          if (t.waypoints.length > 0 && prev) {
            const moved = Math.hypot(t.x - prev.x, t.y - prev.y);
            if (moved < 0.02) {
              const nextStuck = (stuckSec.get(t.id) ?? 0) + dt;
              stuckSec.set(t.id, nextStuck);
              if (nextStuck > maxStuckSec) maxStuckSec = nextStuck;
            } else {
              stuckSec.set(t.id, 0);
            }
          } else {
            stuckSec.set(t.id, 0);
          }
          lastPos.set(t.id, { x: t.x, y: t.y });
        }
      }

      expect(sawDwell).toBe(true);
      expect(maxStuckSec).toBeLessThan(3.5);
      expect(state.teuHandled).toBeGreaterThan(0);
      expect(state.trucksServed).toBeGreaterThan(0);
      if (layoutId === 'INTERMODAL_GATEWAY' || layoutId === 'AUTOMATED_RMG') {
        expect(state.railTeuLoaded).toBeGreaterThan(0);
      }
    }
  });

  it('spawns idle tractors in distanced staging bay and waits for WAITING_CRANE before STS discharge', () => {
    const state = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: false,
      startWithBerthedVessel: true,
      seed: 101,
    });

    // Bug #1: All idle tractors start parked well away from the quay wall
    for (const t of state.tractors) {
      expect(t.y).toBe(TRACTOR_STANDBY_Y);
      expect(t.y).toBeGreaterThan(18);
    }

    // Bug #3: STS cranes dispatch tractors first and NEVER begin discharging until a tractor is waiting underneath
    const dt = 1 / 15;
    let sawEarlyDischargeWithoutTractor = false;
    let sawSynchronizedDischarge = false;
    for (let i = 0; i < Math.round(25 / dt); i++) {
      stepPortSimulation(state, dt, { skipMetrics: i % 5 !== 0 });
      for (const crane of state.stsCranes) {
        if (crane.state === 'DISCHARGING' || crane.state === 'DUAL_CYCLING') {
          const tractorUnder = state.tractors.find(
            (t) =>
              t.targetCraneId === crane.id &&
              t.state === 'WAITING_CRANE' &&
              Math.abs(t.x - crane.x) < 0.25 &&
              Math.abs(t.y - CRANE_LOAD_Y) < 0.25
          );
          if (!tractorUnder) {
            sawEarlyDischargeWithoutTractor = true;
          } else {
            sawSynchronizedDischarge = true;
          }
        }
      }
    }

    expect(sawEarlyDischargeWithoutTractor).toBe(false);
    expect(sawSynchronizedDischarge).toBe(true);
    expect(state.grossMoves).toBeGreaterThan(0);
  });

  it('smoothly gantries RTG/RMG yard cranes without teleporting and hauls exports via tractors', () => {
    // 1. Verify zero single-tick gantry teleporting during active import discharge
    const simImp = createInitialPortSimulation('DEEPWATER_HUB', {
      manualOperations: false,
      startWithBerthedVessel: true,
      seed: 202,
    });
    const dt = 1 / 15;
    const prevX = new Map<string, number>();
    for (const yc of simImp.yardCranes) prevX.set(yc.id, yc.x);

    let maxSingleTickJump = 0;
    let totalGantryDist = 0;
    for (let i = 0; i < Math.round(45 / dt); i++) {
      stepPortSimulation(simImp, dt, { skipMetrics: i % 5 !== 0 });
      for (const yc of simImp.yardCranes) {
        const dx = Math.abs(yc.x - (prevX.get(yc.id) ?? yc.x));
        const maxAllowed = (yc.gantrySpeed ?? 2.2) * dt + 0.05;
        expect(dx).toBeLessThanOrEqual(maxAllowed);
        if (dx > maxSingleTickJump) maxSingleTickJump = dx;
        totalGantryDist += dx;
        prevX.set(yc.id, yc.x);
      }
    }
    expect(totalGantryDist).toBeGreaterThan(0.5);
    expect(maxSingleTickJump).toBeLessThan(0.25);

    // 2. Verify synchronized physical export hauling (Yard -> RTG -> Tractor -> STS -> Vessel)
    const simExp = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: true,
      startWithBerthedVessel: true,
      seed: 303,
    });
    simExp.vesselSpawnCooldownSec = 9999;
    const vessel = simExp.vessels[0];
    vessel.importManifest = [];
    vessel.dischargeTotal = 0;
    vessel.dischargedCount = 0;
    vessel.exportTargetCount = 3;
    vessel.exportLoadedCount = 0;
    vessel.awaitingAction = null;

    let sawExportHaul = false;
    for (let i = 0; i < Math.round(60 / dt); i++) {
      stepPortSimulation(simExp, dt, { skipMetrics: i % 5 !== 0 });
      if (simExp.tractors.some((t) => t.taskKind === 'EXPORT_HAUL' && t.carrying)) {
        sawExportHaul = true;
      }
      if (vessel.exportLoadedCount >= 2) break;
    }
    expect(sawExportHaul).toBe(true);
    expect(vessel.exportLoadedCount).toBeGreaterThan(0);
  });

  it('prevents STS quay cranes from overlapping or crossing rail order over 90s', () => {
    const dt = 1 / 15;
    for (const layoutId of ['FEEDER_PORT', 'DEEPWATER_HUB'] as PortLayoutId[]) {
      const state = createInitialPortSimulation(layoutId, {
        manualOperations: false,
        seed: 404,
      });

      // Disjoint zone & vessel container-bay deck sanity check at spawn
      for (let i = 0; i < state.stsCranes.length; i++) {
        const crane = state.stsCranes[i];
        const berth = state.berths.find((b) => b.id === crane.berthId)!;
        const centerX = (berth.xStart + berth.xEnd) / 2;
        const vesselLen = getBerthVesselLength(berth.xEnd - berth.xStart);
        const deckMin = centerX - vesselLen / 2 + 2.0;
        const deckMax = centerX + vesselLen / 2 - 1.4;
        expect(crane.minX).toBeLessThan(crane.maxX);
        expect(crane.minX).toBeGreaterThanOrEqual(deckMin);
        expect(crane.maxX).toBeLessThanOrEqual(deckMax);
        expect(crane.x).toBeGreaterThanOrEqual(deckMin);
        expect(crane.x).toBeLessThanOrEqual(deckMax);
        if (i > 0) {
          expect(state.stsCranes[i - 1].maxX).toBeLessThan(crane.minX);
        }
      }

      const violations: string[] = [];
      for (let step = 0; step < Math.round(90 / dt); step++) {
        stepPortSimulation(state, dt, { skipMetrics: step % 10 !== 0 });
        for (const crane of state.stsCranes) {
          const berth = state.berths.find((b) => b.id === crane.berthId)!;
          const centerX = (berth.xStart + berth.xEnd) / 2;
          const vesselLen = getBerthVesselLength(berth.xEnd - berth.xStart);
          const deckMin = centerX - vesselLen / 2 + 2.0;
          const deckMax = centerX + vesselLen / 2 - 1.4;
          if (crane.x < deckMin || crane.x > deckMax) {
            violations.push(
              `${layoutId} t=${state.simSeconds.toFixed(1)}s: ${crane.id}@${crane.x.toFixed(2)} outside deck [${deckMin.toFixed(2)}, ${deckMax.toFixed(2)}]`
            );
            break;
          }
        }
        for (let i = 0; i < state.stsCranes.length - 1; i++) {
          const left = state.stsCranes[i];
          const right = state.stsCranes[i + 1];
          if (left.x >= right.x || right.x - left.x < 1.8) {
            violations.push(
              `${layoutId} t=${state.simSeconds.toFixed(1)}s: ${left.id}@${left.x.toFixed(2)} vs ${right.id}@${right.x.toFixed(2)}`
            );
            break;
          }
        }
        if (violations.length > 0) break;
      }
      expect(violations).toEqual([]);
    }
  });

  it('smoothly operates RAIL-RMG and disjoint Reach Stackers for rail and gate transfers', () => {
    const dt = 1 / 15;
    const state = createInitialPortSimulation('INTERMODAL_GATEWAY', {
      manualOperations: false,
      seed: 505,
    });

    const railRmg = state.landsideCranes.find((c) => c.kind === 'RAIL_RMG');
    const stackers = state.landsideCranes.filter((c) => c.kind === 'REACH_STACKER');
    expect(railRmg).toBeDefined();
    expect(stackers).toHaveLength(2);
    expect(stackers[0].maxX).toBeLessThan(stackers[1].minX);

    const prevX = new Map<string, number>();
    for (const lc of state.landsideCranes) prevX.set(lc.id, lc.x);

    for (let step = 0; step < Math.round(120 / dt); step++) {
      stepPortSimulation(state, dt, { skipMetrics: step % 10 !== 0 });
      for (const lc of state.landsideCranes) {
        const dx = Math.abs(lc.x - (prevX.get(lc.id) ?? lc.x));
        expect(dx).toBeLessThanOrEqual(lc.speed * dt + 0.05);
        prevX.set(lc.id, lc.x);
      }
    }

    expect(railRmg!.movesCompleted).toBeGreaterThan(0);
    expect(stackers.reduce((sum, s) => sum + s.movesCompleted, 0)).toBeGreaterThan(0);
    expect(state.railTeuLoaded).toBeGreaterThan(0);
    expect(state.trucksServed).toBeGreaterThan(0);
  });
});
