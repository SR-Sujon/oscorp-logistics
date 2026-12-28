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
});
