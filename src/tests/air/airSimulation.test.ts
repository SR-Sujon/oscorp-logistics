import { describe, expect, it } from 'vitest';
import { AIR_LAYOUT_META } from '../../engine/air/layout';
import {
  createInitialAirSimulation,
  stepAirSimulation,
} from '../../engine/air/simulation';
import type { AirLayoutId } from '../../engine/air/types';

const LAYOUTS = Object.keys(AIR_LAYOUT_META) as AirLayoutId[];

describe('Air Cargo Terminal Simulation (60x38)', () => {
  it('initializes all 4 terminal layouts cleanly', () => {
    for (const id of LAYOUTS) {
      const sim = createInitialAirSimulation(id);
      expect(sim.stands.length).toBeGreaterThanOrEqual(2);
      expect(sim.loaders.length).toBe(sim.stands.length * 2);
      expect(sim.rackBayList.length).toBeGreaterThanOrEqual(24);
      expect(sim.etvs.length).toBeGreaterThanOrEqual(1);
      expect(sim.xrayTunnels.length).toBeGreaterThanOrEqual(2);
      expect(sim.docks.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('handles ULDs, completes freighter turns, and serves forwarder trucks over 180s', () => {
    const sim = createInitialAirSimulation('INTL_GATEWAY');
    for (let i = 0; i < 180 * 20; i++) {
      stepAirSimulation(sim, 0.05, { skipMetrics: i % 20 !== 0 });
    }
    expect(sim.uldsHandled).toBeGreaterThan(0);
    expect(sim.flightsTurned).toBeGreaterThan(0);
    expect(sim.trucksCompleted).toBeGreaterThan(0);
    expect(Number.isFinite(sim.metrics.turnaroundSlaPct)).toBe(true);
    expect(Number.isFinite(sim.metrics.coldChainSlaPct)).toBe(true);
  });

  it('maintains zero freighter wingtip/hull overlap over 180s on 2-stand & 3-stand layouts', () => {
    for (const id of ['REGIONAL_EXPRESS', 'INTL_GATEWAY', 'MEGA_EXPRESS_HUB'] as AirLayoutId[]) {
      const sim = createInitialAirSimulation(id);
      for (let i = 0; i < 180 * 20; i++) {
        stepAirSimulation(sim, 0.05, { skipMetrics: true });
        for (let a = 0; a < sim.freighters.length; a++) {
          for (let b = a + 1; b < sim.freighters.length; b++) {
            const f1 = sim.freighters[a];
            const f2 = sim.freighters[b];
            const sameBand = Math.abs(f1.y - f2.y) < 3.0;
            if (sameBand) {
              const dist = Math.abs(f1.x - f2.x);
              const minClear = (f1.wingspanCells + f2.wingspanCells) * 0.42;
              expect(dist).toBeGreaterThan(minClear * 0.65);
            }
          }
        }
      }
    }
  });
});
