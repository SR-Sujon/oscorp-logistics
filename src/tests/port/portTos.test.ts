import { describe, expect, it } from 'vitest';
import {
  createInitialPortSimulation,
  runPortYardGrooming,
  runPortYardScramble,
  setCraneDispatchStrategy,
  setTractorPoolingMode,
  stepPortSimulation,
} from '../../engine/port/simulation';
import {
  countBuriedUrgentContainers,
  extractContainerFromStack,
} from '../../engine/port/tos';

describe('Container Port TOS stacking, rehandles, and dual-cycling', () => {
  it('increments rehandles when extracting a buried container and conserves all containers', () => {
    const state = createInitialPortSimulation('FEEDER_PORT');
    const stack = state.yardStackList.find((s) => s.tiers.length >= 2);
    expect(stack).toBeTruthy();
    if (!stack) return;

    const countBefore = state.yardStackList.reduce(
      (sum, s) => sum + s.tiers.length,
      0
    );
    const buriedId = stack.tiers[0].id;
    const expectedRehandles = stack.tiers.length - 1;

    const { container, rehandles } = extractContainerFromStack(
      state,
      stack.id,
      buriedId
    );
    const countAfter = state.yardStackList.reduce(
      (sum, s) => sum + s.tiers.length,
      0
    );

    expect(container?.id).toBe(buriedId);
    expect(rehandles).toBe(expectedRehandles);
    expect(state.totalRehandles).toBeGreaterThanOrEqual(expectedRehandles);
    expect(countAfter).toBe(countBefore - 1);
  });

  it('reduces buried urgent containers via Yard Grooming', () => {
    const state = createInitialPortSimulation('FEEDER_PORT');
    runPortYardScramble(state);
    const buriedBefore = countBuriedUrgentContainers(state);
    expect(buriedBefore).toBeGreaterThan(0);

    runPortYardGrooming(state);
    const buriedAfter = countBuriedUrgentContainers(state);
    expect(buriedAfter).toBeLessThan(buriedBefore);
    expect(state.lastGroomReport).not.toBeNull();
    expect(state.lastGroomReport?.estimatedRehandleSavingsPct).toBeGreaterThan(0);
  });

  it('executes DUAL_CYCLING with POOLED tractors cleanly', () => {
    const state = createInitialPortSimulation('DEEPWATER_HUB');
    setCraneDispatchStrategy(state, 'DUAL_CYCLING');
    setTractorPoolingMode(state, 'POOLED');

    const dt = 1 / 15;
    for (let i = 0; i < Math.round(90 / dt); i++) {
      stepPortSimulation(state, dt, { skipMetrics: i % 5 !== 0 });
    }
    expect(state.dualCyclesCompleted).toBeGreaterThan(0);
    expect(state.teuHandled).toBeGreaterThan(0);
  });
});
