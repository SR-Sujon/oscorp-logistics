import { describe, expect, it } from 'vitest';
import {
  createInitialPortSimulation,
  stepPortSimulation,
} from '../../engine/port/simulation';
import type { PortLayoutId } from '../../engine/port/types';

const ALL_LAYOUTS: PortLayoutId[] = [
  'FEEDER_PORT',
  'DEEPWATER_HUB',
  'INTERMODAL_GATEWAY',
  'AUTOMATED_RMG',
];

describe('Container Port simulation across all 4 layouts (56x36)', () => {
  it('initializes all 4 layouts with valid bounds, berths, cranes, stacks, avenues, and tractors', () => {
    for (const layoutId of ALL_LAYOUTS) {
      const state = createInitialPortSimulation(layoutId);
      expect(state.berths.length).toBeGreaterThanOrEqual(2);
      expect(state.stsCranes.length).toBeGreaterThanOrEqual(4);
      expect(state.yardBlocks.length).toBeGreaterThanOrEqual(4);
      expect(state.yardStackList.length).toBeGreaterThanOrEqual(24);
      expect(state.tractors.length).toBeGreaterThanOrEqual(4);
      expect(state.verticalAvenues.length).toBeGreaterThanOrEqual(2);

      for (const s of state.yardStackList) {
        expect(s.x).toBeGreaterThan(0);
        expect(s.x).toBeLessThan(state.width);
        expect(s.y).toBeGreaterThan(0);
        expect(s.y).toBeLessThan(state.height);
        expect(s.tiers.length).toBeLessThanOrEqual(s.maxTiers);
      }

      if (layoutId === 'INTERMODAL_GATEWAY' || layoutId === 'AUTOMATED_RMG') {
        expect(state.hasRail).toBe(true);
      } else {
        expect(state.hasRail).toBe(false);
      }
    }
  });

  it('discharges vessels, serves gate trucks, and handles rail TEU over 120s', () => {
    const state = createInitialPortSimulation('INTERMODAL_GATEWAY', {
      manualOperations: false,
    });
    const dt = 1 / 15;
    for (let i = 0; i < Math.round(120 / dt); i++) {
      stepPortSimulation(state, dt, { skipMetrics: i % 5 !== 0 });
    }
    expect(state.teuHandled).toBeGreaterThan(0);
    expect(state.grossMoves).toBeGreaterThan(0);
    expect(state.trucksServed).toBeGreaterThan(0);
    expect(state.railTeuLoaded).toBeGreaterThan(0);
    expect(Number.isNaN(state.metrics.gmph)).toBe(false);
    expect(Number.isNaN(state.metrics.rehandleRatePct)).toBe(false);
    expect(Number.isNaN(state.metrics.berthSlaPct)).toBe(false);
  });

  it('enforces zero vessel hull overlap over 180s on 2-berth and 3-berth layouts', () => {
    for (const layoutId of ['FEEDER_PORT', 'DEEPWATER_HUB'] as PortLayoutId[]) {
      const state = createInitialPortSimulation(layoutId, {
        manualOperations: false,
      });
      const dt = 1 / 15;
      const steps = Math.round(180 / dt);
      const overlaps: string[] = [];
      for (let step = 0; step < steps; step++) {
        stepPortSimulation(state, dt, { skipMetrics: step % 10 !== 0 });
        for (let i = 0; i < state.vessels.length; i++) {
          for (let j = i + 1; j < state.vessels.length; j++) {
            const a = state.vessels[i];
            const b = state.vessels[j];
            const xOverlap =
              Math.abs(a.x - b.x) < (a.lengthCells + b.lengthCells) / 2 - 0.1;
            const yOverlap = Math.abs(a.y - b.y) < 1.9;
            if (xOverlap && yOverlap) {
              overlaps.push(
                `${layoutId} t=${state.simSeconds.toFixed(1)}s: ${a.id}(${a.x.toFixed(1)},${a.y.toFixed(1)}) overlaps ${b.id}(${b.x.toFixed(1)},${b.y.toFixed(1)})`
              );
            }
          }
        }
      }
      expect(overlaps).toEqual([]);
    }
  });

  it('keeps ITVs/AGVs strictly on roads and out of yard stack footprints', () => {
    const state = createInitialPortSimulation('DEEPWATER_HUB', {
      manualOperations: false,
    });
    const dt = 1 / 15;
    const steps = Math.round(180 / dt);
    const hits: string[] = [];
    for (let step = 0; step < steps; step++) {
      stepPortSimulation(state, dt, { skipMetrics: step % 10 !== 0 });
      for (const t of state.tractors) {
        for (const s of state.yardStackList) {
          if (Math.abs(t.x - s.x) < 0.55 && Math.abs(t.y - s.y) < 0.45) {
            hits.push(
              `t=${state.simSeconds.toFixed(1)}s: ${t.id}(${t.x.toFixed(1)},${t.y.toFixed(1)}) hit ${s.code}(${s.x.toFixed(1)},${s.y.toFixed(1)})`
            );
          }
        }
      }
    }
    expect(hits).toEqual([]);
  });

  it('seeds BASELINE with low natural buried count while scrambleYard forces high buried count', () => {
    const baseline = createInitialPortSimulation('DEEPWATER_HUB');
    expect(baseline.metrics.buriedUrgentCount).toBeLessThanOrEqual(15);

    const scrambled = createInitialPortSimulation('DEEPWATER_HUB', {
      scrambleYard: true,
    });
    expect(scrambled.metrics.buriedUrgentCount).toBeGreaterThanOrEqual(20);
  });
});
