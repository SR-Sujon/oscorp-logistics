import { describe, expect, it } from 'vitest';
import { findPath, isWalkable } from '../engine/pathfinding';
import {
  createInitialSimulation,
  stepSimulation,
} from '../engine/simulation';

describe('warehouse simulation MVP', () => {
  it('initializes 120 reachable rack bins, 4 pack stations, and 10 workers', () => {
    const state = createInitialSimulation();

    expect(state.binList.length).toBe(120);
    expect(state.packStations.length).toBe(4);
    expect(state.outboundDocks.length).toBe(3);
    expect(state.workers.length).toBe(10);

    const origin = { x: 25, y: 3 };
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
  });

  it('picks, packs, and ships orders over 120 simulated seconds', () => {
    const state = createInitialSimulation();
    const dt = 0.1;
    const steps = 1200; // 120 simulated seconds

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
  });
});
