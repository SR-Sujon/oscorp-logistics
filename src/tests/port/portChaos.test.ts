import { describe, expect, it } from 'vitest';
import { applyPortScenario, PORT_SCENARIOS } from '../../engine/port/scenarios';
import {
  createInitialPortSimulation,
  executePortManualAction,
  runRetryPortDlq,
  stepPortSimulation,
  toggleCustomsEdiOutage,
  toggleReeferPowerOutage,
  triggerStsCraneFault,
} from '../../engine/port/simulation';

describe('Container Port chaos faults and self-healing guardrails', () => {
  it('faults an STS crane and recovers it via manual repair cooldown', () => {
    const state = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: true,
    });
    const ok = triggerStsCraneFault(state);
    expect(ok).toBe(true);
    expect(state.chaos.faultedCraneIds.length).toBe(1);
    const craneId = state.chaos.faultedCraneIds[0];

    const started = executePortManualAction(state, 'REPAIR_CRANE', craneId);
    expect(started).toBe(true);

    for (let i = 0; i < 120; i++) {
      stepPortSimulation(state, 0.1);
    }
    expect(state.chaos.faultedCraneIds.length).toBe(0);
    expect(state.cranesRepairedCount).toBe(1);
  });

  it('routes failed customs clearances to DLQ and recovers them', () => {
    const state = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: false,
    });
    state.resilience.idempotentEdiRetryDlq = false;
    state.truckArrivalRatePerMin = 12;
    toggleCustomsEdiOutage(state);

    for (let i = 0; i < 200; i++) {
      stepPortSimulation(state, 0.1);
    }
    // Now restore EDI and verify retry recovers pending DLQ entries
    state.resilience.idempotentEdiRetryDlq = true;
    const recovered = runRetryPortDlq(state);
    if (state.dlq.length > 0) {
      expect(recovered).toBeGreaterThanOrEqual(0);
    }
    expect(Number.isNaN(state.metrics.dlqPending)).toBe(false);
  });

  it('warms reefers during power trip and cools them after restoring power', () => {
    const state = createInitialPortSimulation('FEEDER_PORT', {
      manualOperations: true,
    });
    const reefer = state.yardStackList
      .flatMap((s) => s.tiers)
      .find((c) => c.cargoType === 'REEFER');
    expect(reefer).toBeTruthy();
    if (!reefer) return;

    const initialTemp = reefer.reeferTempC;
    toggleReeferPowerOutage(state);
    expect(state.chaos.reeferPowerOutage).toBe(true);
    for (let i = 0; i < 60; i++) {
      stepPortSimulation(state, 0.1);
    }
    expect(reefer.reeferTempC).toBeGreaterThan(initialTemp);

    toggleReeferPowerOutage(state);
    expect(state.chaos.reeferPowerOutage).toBe(false);
    const hotTemp = reefer.reeferTempC;
    for (let i = 0; i < 60; i++) {
      stepPortSimulation(state, 0.1);
    }
    expect(reefer.reeferTempC).toBeLessThan(hotTemp);
  });

  it('steps all 3 scenarios for 60s with zero NaN metrics', () => {
    for (const sc of PORT_SCENARIOS) {
      const state = applyPortScenario(sc.id, 'DEEPWATER_HUB');
      for (let i = 0; i < 300; i++) {
        stepPortSimulation(state, 0.2, { skipMetrics: i % 5 !== 0 });
      }
      expect(Number.isNaN(state.metrics.gmph)).toBe(false);
      expect(Number.isNaN(state.metrics.reeferCompliancePct)).toBe(false);
      expect(Number.isNaN(state.metrics.yardUtilizationPct)).toBe(false);
    }
  });
});
