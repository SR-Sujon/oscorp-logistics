import { describe, expect, it } from 'vitest';
import { findRoute, isWalkable } from '../engine/pathfinding';
import {
  createInitialSimulation,
  runAutoReslot,
  runSimulateDrift,
  setPickingStrategy,
  stepSimulation,
} from '../engine/simulation';
import type { PickingStrategy } from '../engine/types';
import { findBestBinForSku, optimizeAbcSlotting } from '../engine/wms';

describe('WMS operational intelligence', () => {
  it('selects distinct bins/lots for FIFO vs FEFO vs NEAREST', () => {
    const state = createInitialSimulation();
    const sku = 'SKU-A101';
    const matchingBins = state.binList.filter((b) => b.sku === sku);
    expect(matchingBins.length).toBeGreaterThanOrEqual(3);

    // Explicitly craft 3 bins of SKU-A101 with distinct nearest, oldest-received, and soonest-expiry traits
    const [bNear, bOld, bExpiring] = matchingBins;
    bNear.lots = [
      { lotId: 'L-NEAR', expiryDay: 90, receivedTick: 500, quantity: 20 },
    ];
    bNear.totalQty = 20;

    bOld.lots = [
      { lotId: 'L-OLD', expiryDay: 60, receivedTick: 1, quantity: 20 },
    ];
    bOld.totalQty = 20;

    bExpiring.lots = [
      { lotId: 'L-EXP', expiryDay: 2, receivedTick: 300, quantity: 20 },
    ];
    bExpiring.totalQty = 20;

    // Make remaining bins for this SKU empty or newer/later so test targets these 3
    for (let i = 3; i < matchingBins.length; i++) {
      matchingBins[i].lots = [
        { lotId: 'L-OTHER', expiryDay: 120, receivedTick: 999, quantity: 20 },
      ];
      matchingBins[i].totalQty = 20;
    }

    const fromNear = bNear.accessPoint;
    expect(findBestBinForSku(state, sku, fromNear, 1, 'NEAREST')?.id).toBe(
      bNear.id
    );
    expect(findBestBinForSku(state, sku, fromNear, 1, 'FIFO')?.id).toBe(
      bOld.id
    );
    expect(findBestBinForSku(state, sku, fromNear, 1, 'FEFO')?.id).toBe(
      bExpiring.id
    );
  });

  it('Auto-Reslot (ABC) reduces velocity-weighted travel distance and Drift restores mixed state', () => {
    const state = createInitialSimulation();
    expect(state.isReslotted).toBe(false);

    const report = optimizeAbcSlotting(state);
    expect(report.movedBins).toBeGreaterThan(0);
    expect(report.afterAvgDistM).toBeLessThan(report.beforeAvgDistM);
    expect(report.estimatedSavingsPct).toBeGreaterThan(0);
    expect(state.isReslotted).toBe(true);

    // Check Zone A bins now predominantly hold Class A SKUs
    const zoneABins = state.binList.filter((b) => b.zone === 'ZONE_A');
    const classAInZoneA = zoneABins.filter(
      (b) => state.skus[b.sku].abcClass === 'A'
    );
    expect(classAInZoneA.length).toBeGreaterThanOrEqual(36);

    runSimulateDrift(state);
    expect(state.isReslotted).toBe(false);
    expect(state.reslotReport).toBeNull();
  });

  it('processes and ships orders across all 4 picking strategies (SINGLE, BATCH, WAVE, ZONE)', () => {
    const strategies: PickingStrategy[] = ['SINGLE', 'BATCH', 'WAVE', 'ZONE'];

    for (const strategy of strategies) {
      const state = createInitialSimulation();
      setPickingStrategy(state, strategy);

      for (let i = 0; i < 1200; i++) {
        stepSimulation(state, 0.1);
      }

      expect(state.metrics.unitsPicked).toBeGreaterThan(0);
      expect(state.metrics.ordersShipped).toBeGreaterThan(0);
    }
  }, 15000);

  it('produces valid walkable paths for S-Shape and Congestion-Aware A*', () => {
    const state = createInitialSimulation();
    const start = { x: 33, y: 5 };
    const goal = { x: 13, y: 18 };

    const sshapePath = findRoute(state.grid, start, goal, 'SSHAPE');
    expect(sshapePath.length).toBeGreaterThan(0);
    expect(sshapePath[0]).toEqual(start);
    expect(sshapePath[sshapePath.length - 1]).toEqual(goal);
    for (let i = 0; i < sshapePath.length; i++) {
      expect(isWalkable(state.grid, sshapePath[i].x, sshapePath[i].y)).toBe(
        true
      );
      if (i > 0) {
        const d =
          Math.abs(sshapePath[i].x - sshapePath[i - 1].x) +
          Math.abs(sshapePath[i].y - sshapePath[i - 1].y);
        expect(d).toBe(1);
      }
    }

    const congPath = findRoute(
      state.grid,
      start,
      goal,
      'CONGESTION_ASTAR',
      state.heatmap
    );
    expect(congPath.length).toBeGreaterThan(0);

    // Also verify runAutoReslot helper logs event cleanly
    const res = runAutoReslot(state);
    expect(res).not.toBeNull();
    expect(res!.movedBins).toBeGreaterThan(0);
    expect(state.events[0]?.type).toBe('SLOTTING_OPTIMIZED');
  });
});
