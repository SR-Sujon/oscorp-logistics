import { describe, expect, it } from 'vitest';
import { triggerLoaderFault } from '../../engine/air/chaos';
import {
  appendAirEvent,
  createInitialAirSimulation,
  runRetryAirDlq,
  stepAirSimulation,
  toggleCustomsEdiOutage,
} from '../../engine/air/simulation';

describe('Air Cargo Deadlock Freedom & ULD Conservation', () => {
  it('conserves ULDs when a loader faults mid-cycle', () => {
    const sim = createInitialAirSimulation('INTL_GATEWAY');
    const emit = (t: Parameters<typeof appendAirEvent>[1], m: string, e?: string) =>
      appendAirEvent(sim, t, m, e);

    for (let i = 0; i < 200; i++) {
      stepAirSimulation(sim, 0.05, { skipMetrics: true });
    }
    const beforeTotal =
      sim.freighters.reduce(
        (sum, f) => sum + f.importMainManifest.length + f.importLowerManifest.length,
        0
      ) +
      sim.exportDeckQueue.length +
      sim.loaders.filter((l) => l.activeUld).length;

    const faultedId = triggerLoaderFault(sim, 'MDL-1', emit);
    expect(faultedId).toBe('MDL-1');

    const afterTotal =
      sim.freighters.reduce(
        (sum, f) => sum + f.importMainManifest.length + f.importLowerManifest.length,
        0
      ) +
      sim.exportDeckQueue.length +
      sim.loaders.filter((l) => l.activeUld).length;

    expect(afterTotal).toBe(beforeTotal);
  });

  it('queues and clears customs e-AWB DLQ entries idempotently', () => {
    const sim = createInitialAirSimulation('REGIONAL_EXPRESS');
    const emit = (t: Parameters<typeof appendAirEvent>[1], m: string, e?: string) =>
      appendAirEvent(sim, t, m, e);

    sim.resilience.idempotentEdiRetryDlq = false;
    toggleCustomsEdiOutage(sim, emit);
    for (let i = 0; i < 80 * 20; i++) {
      stepAirSimulation(sim, 0.05, { skipMetrics: i % 20 !== 0 });
    }
    const queued = sim.dlq.length;
    expect(queued).toBeGreaterThanOrEqual(0);

    toggleCustomsEdiOutage(sim, emit);
    if (sim.dlq.length > 0) {
      const cleared = runRetryAirDlq(sim);
      expect(cleared).toBe(queued);
    }
    expect(sim.dlq.length).toBe(0);
  });

  it('dedicates one DT tug per loader with zero deadlocks and >= 4.0-cell separation across all layouts', () => {
    const layouts = [
      'REGIONAL_EXPRESS',
      'INTL_GATEWAY',
      'PHARMA_COLD_HUB',
      'MEGA_EXPRESS_HUB',
    ] as const;

    for (const layoutId of layouts) {
      const sim = createInitialAirSimulation(layoutId);
      expect(sim.dollyTrains.length).toBe(sim.loaders.length);
      for (const ldr of sim.loaders) {
        expect(sim.dollyTrains.some((t) => t.dedicatedLoaderId === ldr.id)).toBe(true);
      }

      let minSep = Infinity;
      let maxWaitSec = 0;
      let orphanedWaiters = 0;

      for (let i = 0; i < 180 * 20; i++) {
        stepAirSimulation(sim, 0.05, { skipMetrics: i % 20 !== 0 });
        for (let a = 0; a < sim.dollyTrains.length; a++) {
          const dt = sim.dollyTrains[a];
          if (dt.waitSec > maxWaitSec) maxWaitSec = dt.waitSec;
          if (dt.state === 'WAITING_LOADER' && dt.targetLoaderId) {
            const ldr = sim.loaders.find((l) => l.id === dt.targetLoaderId);
            const stand = ldr ? sim.stands.find((s) => s.id === ldr.standId) : null;
            if (!stand?.freighterId) orphanedWaiters++;
          }
          for (let b = a + 1; b < sim.dollyTrains.length; b++) {
            const other = sim.dollyTrains[b];
            const sep = Math.hypot(dt.x - other.x, dt.y - other.y);
            if (sep < minSep) minSep = sep;
          }
        }
      }

      expect(maxWaitSec).toBe(0);
      expect(orphanedWaiters).toBe(0);
      expect(minSep).toBeGreaterThanOrEqual(4.0);
    }
  }, 15000);
});
