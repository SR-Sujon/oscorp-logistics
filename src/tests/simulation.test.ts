import { describe, expect, it } from 'vitest';
import { findPath, isWalkable } from '../engine/pathfinding';
import {
  createInitialSimulation,
  stepSimulation,
} from '../engine/simulation';
import type { LayoutId } from '../engine/types';

describe('warehouse simulation across all 5 layouts (48x28)', () => {
  it('initializes all 5 layouts with 100% reachable rack bins, pack stations, staging slots, IT hub, and valid worker spawns', () => {
    const layouts: LayoutId[] = [
      'CLASSIC',
      'NARROW_AISLE',
      'SPLIT_WING',
      'CROSS_DOCK',
      'MEGA_HUB',
    ];

    for (const layoutId of layouts) {
      const state = createInitialSimulation(layoutId);
      expect(state.width).toBe(48);
      expect(state.height).toBe(28);
      expect(state.binList.length).toBeGreaterThanOrEqual(120);
      expect(state.packStations.length).toBeGreaterThanOrEqual(4);
      expect(state.inboundDocks.length).toBeGreaterThanOrEqual(2);
      expect(state.outboundDocks.length).toBeGreaterThanOrEqual(3);
      expect(state.stagingSlots.length).toBe(8);
      expect(state.networkHub.status).toBe('ONLINE');
      expect(state.workers.length).toBeGreaterThanOrEqual(16);
      expect(state.workers.some((w) => w.kind === 'PALLET_JACK')).toBe(true);
      expect(state.workers.some((w) => w.kind === 'FORKLIFT')).toBe(true);
      expect(state.workers.some((w) => w.kind === 'DOCK_LOADER')).toBe(true);

      const origin = { x: 34, y: 3 };
      expect(isWalkable(state.grid, origin.x, origin.y)).toBe(true);

      for (const slot of state.stagingSlots) {
        expect(isWalkable(state.grid, slot.x, slot.y)).toBe(true);
        expect(findPath(state.grid, origin, { x: slot.x, y: slot.y }).length).toBeGreaterThan(0);
      }

      for (const bin of state.binList) {
        expect(isWalkable(state.grid, bin.accessPoint.x, bin.accessPoint.y)).toBe(
          true
        );
        const path = findPath(state.grid, origin, bin.accessPoint);
        expect(path.length).toBeGreaterThan(0);
      }

      for (const ps of state.packStations) {
        expect(isWalkable(state.grid, ps.accessPoint.x, ps.accessPoint.y)).toBe(
          true
        );
        const path = findPath(state.grid, origin, ps.accessPoint);
        expect(path.length).toBeGreaterThan(0);
      }

      for (const w of state.workers) {
        expect(isWalkable(state.grid, w.homePoint.x, w.homePoint.y)).toBe(true);
      }
    }
  });

  it('picks, packs, and ships orders over 120 simulated seconds', () => {
    const state = createInitialSimulation('CLASSIC');
    const dt = 0.1;
    const steps = 1200;

    for (let i = 0; i < steps; i++) {
      stepSimulation(state, dt);
    }

    expect(state.simSeconds).toBeCloseTo(120, 1);
    expect(state.metrics.unitsPicked).toBeGreaterThan(0);
    expect(state.metrics.ordersShipped).toBeGreaterThan(0);
    expect(state.metrics.uph).toBeGreaterThan(0);
    expect(state.metrics.avgCycleTimeSec).toBeGreaterThan(0);

    for (const worker of state.workers) {
      expect(worker.x).toBeGreaterThanOrEqual(0);
      expect(worker.x).toBeLessThan(state.width);
      expect(worker.y).toBeGreaterThanOrEqual(0);
      expect(worker.y).toBeLessThan(state.height);
    }

    const totalDockLoads = state.workers
      .filter((w) => w.kind === 'DOCK_LOADER')
      .reduce((sum, w) => sum + (w.palletsMoved ?? 0), 0);
    expect(totalDockLoads).toBeGreaterThan(0);
  });

  it('transports packed orders along conveyor belts before dock loaders stage or ship them', () => {
    const state = createInitialSimulation('CLASSIC');
    state.orderRatePerMin = 30;
    let sawConveyorParcel = false;

    for (let i = 0; i < 600; i++) {
      stepSimulation(state, 0.1);
      if (state.conveyorParcels.length > 0) {
        sawConveyorParcel = true;
      }
    }

    expect(sawConveyorParcel).toBe(true);
    const totalDockLoads = state.workers
      .filter((w) => w.kind === 'DOCK_LOADER')
      .reduce((sum, w) => sum + (w.palletsMoved ?? 0), 0);
    expect(totalDockLoads).toBeGreaterThan(0);
    expect(state.metrics.ordersShipped).toBeGreaterThan(0);
  });
});
