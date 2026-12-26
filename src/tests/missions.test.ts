import { describe, expect, it } from 'vitest';
import {
  isMissionUnlocked,
  recordMissionCompletion,
  resetCampaignProgress,
  setUnlockAllMissions,
  verifyUnlockCode,
} from '../engine/campaignProgress';
import { dropRandomAisleBlock, setDockDelayed } from '../engine/chaos';
import {
  createMissionSimulation,
  gradeMissionResult,
  MISSIONS,
  processMissionTick,
} from '../engine/missions';
import {
  createInitialSimulation,
  executeManualAction,
  rebuildManualPrompts,
  runAutoReslot,
  runDispatchSupplyTruck,
  runDropRandomHazard,
  setAllocationStrategy,
  setOrderRate,
  setPickingStrategy,
  setRoutingAlgorithm,
  stepSimulation,
  toggleDockDelay,
  toggleFlashSale,
  toggleGhostStock,
  toggleResilience,
  toggleScannerLatency,
  triggerIncident,
} from '../engine/simulation';

describe('10-Mission Progressive Campaign & Manual Operations', () => {
  it('defines 10 missions with strictly increasing durations (90s -> 300s)', () => {
    expect(MISSIONS.length).toBe(10);
    expect(MISSIONS[0].durationSec).toBe(90);
    expect(MISSIONS[MISSIONS.length - 1].durationSec).toBe(300);

    for (let i = 0; i < MISSIONS.length; i++) {
      const m = MISSIONS[i];
      expect(m.id).toBe(i + 1);
      expect(m.objectives.length).toBeGreaterThanOrEqual(3);
      expect(m.realWorldLesson.trim().length).toBeGreaterThan(20);
      if (i > 0) {
        expect(m.durationSec).toBeGreaterThan(MISSIONS[i - 1].durationSec);
      }
    }
  });

  it('achieves ZERO objectives, 0 shipped, and 0 pts when doing nothing (AFK) across all 10 missions', () => {
    for (const m of MISSIONS) {
      const { state, mission } = createMissionSimulation(m.id);
      const fired = new Set<string>();
      const dt = 0.25;
      const steps = Math.ceil(mission.durationSec / dt);

      for (let i = 0; i < steps; i++) {
        stepSimulation(state, dt);
        processMissionTick(state, mission, fired);
      }

      const result = gradeMissionResult(state, mission);
      const metCount = result.objectives.filter((o) => o.met).length;
      expect(result.passed).toBe(false);
      expect(metCount).toBe(0);
      expect(result.summary.ordersShipped).toBe(0);
      expect(result.score).toBe(0);
      expect(result.rank).toBe('F');
    }
  }, 15000);

  it('passes Mission 1 cleanly when the manager actively reslots, restocks bins, and dispatches trucks', () => {
    const { state, mission } = createMissionSimulation(1);
    const fired = new Set<string>();
    expect(runAutoReslot(state)).not.toBeNull();

    const dt = 0.25;
    const steps = Math.ceil(mission.durationSec / dt);
    for (let i = 0; i < steps; i++) {
      stepSimulation(state, dt);
      processMissionTick(state, mission, fired);

      for (const prompt of [...state.manualPrompts]) {
        if (prompt.kind === 'RESTOCK_BIN' && state.manualRestocksCompleted >= 4) {
          continue;
        }
        executeManualAction(state, prompt.kind, prompt.targetId);
      }
    }

    const result = gradeMissionResult(state, mission);
    expect(result.passed).toBe(true);
    expect(result.summary.ordersShipped).toBeGreaterThanOrEqual(10);
    expect(result.summary.slaPct).toBeGreaterThanOrEqual(92);
    expect(result.rank).not.toBe('F');
  });

  it('supports manual on-map actions (RESTOCK, UNLOAD, DISPATCH, FIX JAM, CLEAR)', () => {
    const { state } = createMissionSimulation(1);
    expect(state.manualOperations).toBe(true);
    expect(state.manualPrompts.some((p) => p.kind === 'RESTOCK_BIN')).toBe(
      true
    );

    // 1. RESTOCK_BIN (dispatches Reach Forklift from Temporary Staging to bin)
    const restockPrompt = state.manualPrompts.find(
      (p) => p.kind === 'RESTOCK_BIN'
    )!;
    const targetBin = state.bins[restockPrompt.targetId];
    const beforeQty = targetBin.totalQty;
    expect(
      executeManualAction(state, 'RESTOCK_BIN', restockPrompt.targetId)
    ).toBe(true);
    expect(targetBin.restockInProgress).toBe(true);
    expect(state.manualRestocksCompleted).toBe(1);

    for (let i = 0; i < 120; i++) {
      stepSimulation(state, 0.1);
    }
    expect(targetBin.totalQty).toBeGreaterThan(beforeQty);
    expect(targetBin.restockInProgress).toBe(false);

    // 2. UNLOAD_TRUCK
    const unloadPrompt = state.manualPrompts.find(
      (p) => p.kind === 'UNLOAD_TRUCK'
    );
    expect(unloadPrompt).toBeDefined();
    if (unloadPrompt) {
      expect(
        executeManualAction(state, 'UNLOAD_TRUCK', unloadPrompt.targetId)
      ).toBe(true);
    }

    // 3. DISPATCH_TRUCK (blocked below 100% capacity unless SLA cutoff <= 15s, allowed at 100%)
    const outTruck = state.trucks.find((t) => t.direction === 'OUTBOUND')!;
    const orderIds = Object.keys(state.orders).slice(0, outTruck.cargoCapacity);
    const partialOrder = state.orders[orderIds[0]];
    partialOrder.slaDueSec = state.simSeconds + 60;
    outTruck.loadedOrderIds = [orderIds[0]];
    outTruck.cargoCount = 1;
    expect(
      executeManualAction(state, 'DISPATCH_TRUCK', outTruck.id)
    ).toBe(false);

    outTruck.loadedOrderIds = orderIds;
    outTruck.cargoCount = orderIds.length;
    outTruck.awaitingAction = 'DISPATCH';
    outTruck.dispatchReason = 'FULL';
    rebuildManualPrompts(state);
    expect(
      executeManualAction(state, 'DISPATCH_TRUCK', outTruck.id)
    ).toBe(true);
    expect(state.outboundTrucksDispatched).toBeGreaterThanOrEqual(1);
    expect(state.orders[orderIds[0]].status).toBe('SHIPPED');

    // 4. CLEAR_PACK_JAM
    state.packStations[1].jammed = true;
    rebuildManualPrompts(state);
    expect(
      executeManualAction(state, 'CLEAR_PACK_JAM', state.packStations[1].id)
    ).toBe(true);
    expect(state.packStations[1].jammed).toBe(false);
    expect(state.manualJamsCleared).toBe(1);

    // 5. CLEAR_HAZARD
    const blockedPt = dropRandomAisleBlock(state);
    expect(blockedPt).not.toBeNull();
    rebuildManualPrompts(state);
    expect(
      executeManualAction(
        state,
        'CLEAR_HAZARD',
        `${blockedPt!.x},${blockedPt!.y}`
      )
    ).toBe(true);
    expect(state.chaos.blockedCells.length).toBe(0);
  });

  it('initializes, triggers scripted events, steps, and grades all 10 missions cleanly', () => {
    for (const missionMeta of MISSIONS) {
      const { state, mission } = createMissionSimulation(missionMeta.id);
      const fired = new Set<string>();
      const dt = 0.25;
      const steps = Math.ceil(mission.durationSec / dt);

      for (let i = 0; i < steps; i++) {
        stepSimulation(state, dt);
        processMissionTick(state, mission, fired);
      }

      expect(fired.size).toBe(mission.scriptedEvents.length);

      const result = gradeMissionResult(state, mission);
      expect(result.missionId).toBe(mission.id);
      expect(result.objectives.length).toBe(mission.objectives.length);
      expect(['S', 'A', 'B', 'C', 'F']).toContain(result.rank);

      for (const w of state.workers) {
        expect(w.x).toBeGreaterThanOrEqual(0);
        expect(w.x).toBeLessThan(state.width);
        expect(w.y).toBeGreaterThanOrEqual(0);
        expect(w.y).toBeLessThan(state.height);
      }
    }
  }, 15000);

  it('enforces M1 level locks and upper operational limits (reslots, supply dispatch, restocks)', () => {
    const { state, mission } = createMissionSimulation(1);
    expect(state.missionRules).not.toBeNull();
    expect(state.missionRules!.allowChaosTab).toBe(false);

    // Ops & order rate locks in M1
    setPickingStrategy(state, 'BATCH');
    expect(state.wms.pickingStrategy).toBe('SINGLE');
    setAllocationStrategy(state, 'FEFO');
    expect(state.wms.allocationStrategy).toBe('FIFO');
    setRoutingAlgorithm(state, 'CONGESTION_ASTAR');
    expect(state.wms.routingAlgorithm).toBe('ASTAR');
    setOrderRate(state, 40);
    expect(state.orderRatePerMin).toBe(mission.orderRatePerMin);

    // Supply dispatch locked in M1
    expect(runDispatchSupplyTruck(state)).toBe(false);
    expect(state.supplyDispatchesUsed).toBe(0);

    // Auto-Reslot upper limit (max 1 in M1)
    expect(runAutoReslot(state)).not.toBeNull();
    expect(state.reslotsUsed).toBe(1);
    expect(runAutoReslot(state)).toBeNull();
    expect(state.reslotsUsed).toBe(1);

    // Manual Restock upper limit (max 6 in M1)
    for (let i = 0; i < mission.rules.maxManualRestocksPerShift; i++) {
      const target = state.binList[i];
      expect(executeManualAction(state, 'RESTOCK_BIN', target.id)).toBe(true);
    }
    expect(state.manualRestocksCompleted).toBe(
      mission.rules.maxManualRestocksPerShift
    );
    expect(
      executeManualAction(state, 'RESTOCK_BIN', state.binList[10].id)
    ).toBe(false);
    rebuildManualPrompts(state);
    expect(state.manualPrompts.some((p) => p.kind === 'RESTOCK_BIN')).toBe(
      false
    );
  });

  it('unlocks Chaos controls progressively (M7 Wave Backpressure, M9 Dock Clear) while blocking manual faults', () => {
    // M7 unlocks Chaos tab and Wave Backpressure only, blocks manual faults & other guardrails
    const { state: m7 } = createMissionSimulation(7);
    expect(m7.missionRules!.allowChaosTab).toBe(true);
    expect(m7.resilience.waveBackpressure).toBe(false);
    toggleResilience(m7, 'waveBackpressure');
    expect(m7.resilience.waveBackpressure).toBe(true);

    // dynamicRerouting is locked in M7 (starts true -> stays true even when toggled)
    expect(m7.resilience.dynamicRerouting).toBe(true);
    toggleResilience(m7, 'dynamicRerouting');
    expect(m7.resilience.dynamicRerouting).toBe(true);

    // Manual fault injectors blocked in Campaign
    toggleFlashSale(m7);
    toggleGhostStock(m7);
    toggleScannerLatency(m7);
    expect(m7.chaos.flashSaleActive).toBe(false);
    expect(m7.chaos.ghostStockRate).toBe(0);
    expect(m7.chaos.scannerLatencyMs).toBe(0);
    expect(runDropRandomHazard(m7)).toBeNull();

    // M9 allows clearing a scripted DOCK-1 delay, but NOT creating one manually
    const { state: m9 } = createMissionSimulation(9);
    toggleDockDelay(m9, 'DOCK-1');
    expect(m9.outboundDocks[0].delayed).toBe(false);
    setDockDelayed(m9, 'DOCK-1', true);
    expect(m9.outboundDocks[0].delayed).toBe(true);
    toggleDockDelay(m9, 'DOCK-1');
    expect(m9.outboundDocks[0].delayed).toBe(false);

    // Scripted supply dispatch bypasses manual dispatch counter
    expect(runDispatchSupplyTruck(m9, true)).toBe(true);
    expect(m9.supplyDispatchesUsed).toBe(0);
  });

  it('keeps Free Sandbox completely unrestricted (missionRules === null)', () => {
    const sandbox = createInitialSimulation('CLASSIC');
    expect(sandbox.missionRules).toBeNull();
    setPickingStrategy(sandbox, 'ZONE');
    setAllocationStrategy(sandbox, 'FEFO');
    setRoutingAlgorithm(sandbox, 'CONGESTION_ASTAR');
    setOrderRate(sandbox, 36);
    expect(sandbox.wms.pickingStrategy).toBe('ZONE');
    expect(sandbox.wms.allocationStrategy).toBe('FEFO');
    expect(sandbox.wms.routingAlgorithm).toBe('CONGESTION_ASTAR');
    expect(sandbox.orderRatePerMin).toBe(36);
    expect(runAutoReslot(sandbox)).not.toBeNull();
    expect(runAutoReslot(sandbox)).not.toBeNull();
    toggleFlashSale(sandbox);
    expect(sandbox.chaos.flashSaleActive).toBe(true);
  });

  it('unlocks amber SLA cutoff dispatch override when a partial truck order is <= 15s from breach', () => {
    const { state } = createMissionSimulation(1);
    const outTruck = state.trucks.find((t) => t.direction === 'OUTBOUND')!;
    const orderId = Object.keys(state.orders)[0];
    const order = state.orders[orderId];
    order.slaDueSec = state.simSeconds + 10;
    outTruck.loadedOrderIds = [orderId];
    outTruck.cargoCount = 1;

    stepSimulation(state, 0.1);
    expect(outTruck.awaitingAction).toBe('DISPATCH');
    expect(outTruck.dispatchReason).toBe('SLA_CUTOFF');

    const cutoffPrompt = state.manualPrompts.find(
      (p) => p.kind === 'DISPATCH_TRUCK' && p.targetId === outTruck.id
    );
    expect(cutoffPrompt?.severity).toBe('amber');
    expect(
      executeManualAction(state, 'DISPATCH_TRUCK', outTruck.id)
    ).toBe(true);
    expect(state.orders[orderId].status).toBe('SHIPPED');
  });

  it('resetCampaignProgress clears all mission records and unlockAll back to Mission 1', () => {
    let progress = { completed: {}, unlockAll: false };
    progress = recordMissionCompletion(progress, 1, 'S', 950, 3);
    progress = setUnlockAllMissions(progress, true);
    expect(isMissionUnlocked(progress, 5)).toBe(true);

    const reset = resetCampaignProgress();
    expect(reset.completed).toEqual({});
    expect(reset.unlockAll).toBe(false);
    expect(isMissionUnlocked(reset, 1)).toBe(true);
    expect(isMissionUnlocked(reset, 2)).toBe(false);
  });

  it('validates the master unlock passcode case-sensitively', () => {
    expect(verifyUnlockCode('')).toBe(false);
    expect(verifyUnlockCode('wrong')).toBe(false);
    expect(verifyUnlockCode('srs49')).toBe(false);
    expect(verifyUnlockCode('SRS49')).toBe(true);
    expect(verifyUnlockCode(' SRS49 ')).toBe(true);
  });

  it('physically moves pallets from Inbound Dock (EPJ) -> Temporary Staging -> Rack Bin (FORKLIFT)', () => {
    const { state } = createMissionSimulation(2);
    // Drain staging slots first to verify EPJ receiving refills them physically
    for (const slot of state.stagingSlots) {
      slot.units = 0;
    }
    state.putawayBufferUnits = 0;

    for (let i = 0; i < 40; i++) {
      stepSimulation(state, 0.1);
    }
    const unloadPrompt = state.manualPrompts.find(
      (p) => p.kind === 'UNLOAD_TRUCK'
    );
    expect(unloadPrompt).toBeDefined();
    expect(
      executeManualAction(state, 'UNLOAD_TRUCK', unloadPrompt!.targetId)
    ).toBe(true);

    // Step 10s while EPJ operators haul pallets from dock to STG-1..8
    for (let i = 0; i < 100; i++) {
      stepSimulation(state, 0.1);
    }
    const stagedTotal = state.stagingSlots.reduce((s, slot) => s + slot.units, 0);
    expect(stagedTotal).toBeGreaterThan(0);
    expect(state.putawayBufferUnits).toBeGreaterThan(0);
    const epjMoved = state.workers
      .filter((w) => w.kind === 'PALLET_JACK')
      .reduce((s, w) => s + (w.palletsMoved ?? 0), 0);
    expect(epjMoved).toBeGreaterThanOrEqual(2);

    // Now click RESTOCK on a low bin and watch a Forklift pull from staging & restock it
    const restockPrompt = state.manualPrompts.find(
      (p) => p.kind === 'RESTOCK_BIN'
    )!;
    const bin = state.bins[restockPrompt.targetId];
    const qtyBefore = bin.totalQty;
    expect(executeManualAction(state, 'RESTOCK_BIN', bin.id)).toBe(true);
    for (let i = 0; i < 140; i++) {
      stepSimulation(state, 0.1);
    }
    expect(bin.totalQty).toBeGreaterThan(qtyBefore);
    const fltMoved = state.workers
      .filter((w) => w.kind === 'FORKLIFT')
      .reduce((s, w) => s + (w.palletsMoved ?? 0), 0);
    expect(fltMoved).toBeGreaterThanOrEqual(1);
  });

  it('triggers real-world incidents (PRINT_ERROR, NETWORK_OUTAGE) and resolves them after 6s-9s cooldowns', () => {
    const { state } = createMissionSimulation(6);

    // 1. Label Printer Error (6s cooldown)
    const printInc = triggerIncident(state, 'PRINT_ERROR', {
      packStationId: 'PACK-1',
    })!;
    expect(printInc.kind).toBe('PRINT_ERROR');
    expect(state.packStations[0].printerError).toBe(true);
    expect(
      executeManualAction(state, 'RESOLVE_INCIDENT', printInc.id)
    ).toBe(true);
    expect(printInc.status).toBe('RESOLVING');
    // Double-click during cooldown is rejected cleanly
    expect(
      executeManualAction(state, 'RESOLVE_INCIDENT', printInc.id)
    ).toBe(false);

    // After 3s still resolving
    for (let i = 0; i < 30; i++) stepSimulation(state, 0.1);
    expect(state.packStations[0].printerError).toBe(true);
    const resolvingPrompt = state.manualPrompts.find(
      (p) => p.targetId === printInc.id
    );
    expect(resolvingPrompt?.resolving).toBe(true);

    // After 3.5s more (total 6.5s > 6s cooldown) printer error is resolved
    for (let i = 0; i < 35; i++) stepSimulation(state, 0.1);
    expect(state.packStations[0].printerError).toBe(false);
    expect(state.incidentsResolvedCount).toBe(1);

    // 2. Network Outage / CALL INFRA (9s cooldown)
    const netInc = triggerIncident(state, 'NETWORK_OUTAGE')!;
    expect(state.networkHub.status).toBe('OUTAGE');
    expect(
      executeManualAction(state, 'RESOLVE_INCIDENT', netInc.id)
    ).toBe(true);
    expect(state.networkHub.status).toBe('RESOLVING');

    for (let i = 0; i < 95; i++) stepSimulation(state, 0.1);
    expect(state.networkHub.status).toBe('ONLINE');
    expect(state.incidentsResolvedCount).toBe(2);
  });

  it('passes Mission 4 (Avg Pick Travel <= 80m) with Batch, Nearest, Congestion A*, and Auto-Reslot', () => {
    const { state, mission } = createMissionSimulation(4);
    setPickingStrategy(state, 'BATCH');
    setAllocationStrategy(state, 'NEAREST');
    setRoutingAlgorithm(state, 'CONGESTION_ASTAR');
    expect(runAutoReslot(state)).not.toBeNull();

    const fired = new Set<string>();
    const totalTicks = mission.durationSec * 10;
    for (let t = 0; t < totalTicks; t++) {
      stepSimulation(state, 0.1);
      processMissionTick(state, mission, fired);
      for (const p of [...state.manualPrompts]) {
        if (!p.resolving) {
          executeManualAction(state, p.kind, p.targetId);
        }
      }
    }

    const result = gradeMissionResult(state, mission);
    expect(result.passed).toBe(true);
    expect(state.metrics.avgTravelDistanceM).toBeLessThanOrEqual(80);
    expect(state.metrics.slaCompliancePct).toBeGreaterThanOrEqual(90);
  });

  it('staggers RESTOCK_BIN popups over time instead of flooding at t=0 and caps concurrent active alerts at 3', () => {
    const { state } = createMissionSimulation(1);

    const initialRestocks = state.manualPrompts.filter(
      (p) => p.kind === 'RESTOCK_BIN'
    );
    expect(initialRestocks.length).toBe(1);

    // Step 15 seconds forward (> 14s stagger interval) -> 2nd low bin surfaces
    for (let i = 0; i < 60; i++) {
      stepSimulation(state, 0.25);
    }
    const after15s = state.manualPrompts.filter(
      (p) => p.kind === 'RESTOCK_BIN'
    );
    expect(after15s.length).toBe(2);

    // Step 45 more seconds (total 60s) -> concurrent RESTOCK alerts never exceed 3
    let maxSeen = after15s.length;
    for (let i = 0; i < 180; i++) {
      stepSimulation(state, 0.25);
      const count = state.manualPrompts.filter(
        (p) => p.kind === 'RESTOCK_BIN'
      ).length;
      if (count > maxSeen) maxSeen = count;
    }
    expect(maxSeen).toBe(3);
  });

  it('passes Mission 7 (SLA >= 85%) with Wave Backpressure, Single, Nearest, and Auto-Reslot', () => {
    const { state, mission } = createMissionSimulation(7);
    toggleResilience(state, 'waveBackpressure');
    setPickingStrategy(state, 'SINGLE');
    setAllocationStrategy(state, 'NEAREST');
    setRoutingAlgorithm(state, 'ASTAR');
    expect(runAutoReslot(state)).not.toBeNull();

    const fired = new Set<string>();
    const totalTicks = mission.durationSec * 10;
    for (let t = 0; t < totalTicks; t++) {
      stepSimulation(state, 0.1);
      processMissionTick(state, mission, fired);
      for (const p of [...state.manualPrompts]) {
        if (!p.resolving) {
          executeManualAction(state, p.kind, p.targetId);
        }
      }
    }

    const result = gradeMissionResult(state, mission);
    expect(result.passed).toBe(true);
    expect(result.summary.ordersShipped).toBeGreaterThanOrEqual(58);
    expect(result.summary.slaPct).toBeGreaterThanOrEqual(85);
  });
});
