import { describe, expect, it } from 'vitest';
import { applyAirScenario } from '../../engine/air/scenarios';
import {
  appendAirEvent,
  createInitialAirSimulation,
  stepAirSimulation,
  toggleChillerOutage,
} from '../../engine/air/simulation';

describe('Air Cargo Chaos & Cold-Chain Physics', () => {
  it('warms CEIV cold room during chiller outage and cools after restore', () => {
    const sim = createInitialAirSimulation('PHARMA_COLD_HUB');
    const emit = (t: Parameters<typeof appendAirEvent>[1], m: string, e?: string) =>
      appendAirEvent(sim, t, m, e);

    const startTemp = sim.coldRoomTempC;
    toggleChillerOutage(sim, emit);
    for (let i = 0; i < 400; i++) stepAirSimulation(sim, 0.05, { skipMetrics: true });
    const hotTemp = sim.coldRoomTempC;
    expect(hotTemp).toBeGreaterThan(startTemp + 1.0);

    toggleChillerOutage(sim, emit);
    for (let i = 0; i < 400; i++) stepAirSimulation(sim, 0.05, { skipMetrics: true });
    expect(sim.coldRoomTempC).toBeLessThan(hotTemp);
  });

  it('steps all 3 scenarios for 60s with zero NaN metrics', () => {
    for (const id of ['BASELINE', 'EXPRESS_WAVE', 'FOG_PHARMA_DRILL'] as const) {
      const sim = applyAirScenario(id, 'INTL_GATEWAY');
      for (let i = 0; i < 60 * 20; i++) {
        stepAirSimulation(sim, 0.05, { skipMetrics: i % 20 !== 0 });
      }
      expect(Number.isNaN(sim.metrics.uldsPerHour)).toBe(false);
      expect(Number.isNaN(sim.metrics.coldChainSlaPct)).toBe(false);
      expect(Number.isNaN(sim.metrics.turnaroundSlaPct)).toBe(false);
      expect(Number.isNaN(sim.metrics.coldRoomTempC)).toBe(false);
    }
  });
});
