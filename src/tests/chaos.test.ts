import { describe, expect, it } from 'vitest';
import {
  canBlockCell,
  setDockDelayed,
  toggleAisleBlock,
} from '../engine/chaos';
import { applyScenario } from '../engine/scenarios';
import {
  createInitialSimulation,
  setAllResilience,
  stepSimulation,
  triggerGhostStockNow,
} from '../engine/simulation';
import type { ScenarioId } from '../engine/types';

describe('Chaos Mode and Resilience Guardrails', () => {
  it('blocks workers when dynamicRerouting is OFF and recovers them when turned ON', () => {
    const state = createInitialSimulation();
    setAllResilience(state, false);

    // Pick an active traveling worker and a blockable aisle cell along their remaining path
    let worker = undefined;
    let targetCell = undefined;
    for (const w of state.workers) {
      const candidate = w.path
        .slice(w.pathIndex + 1)
        .find((pt) => canBlockCell(state, pt.x, pt.y));
      if (candidate) {
        worker = w;
        targetCell = candidate;
        break;
      }
    }
    expect(worker).toBeDefined();
    expect(targetCell).toBeDefined();
    if (!worker || !targetCell) return;

    expect(state.grid[targetCell.y][targetCell.x].type).toBe('AISLE');

    const res = toggleAisleBlock(state, targetCell.x, targetCell.y);
    expect(res).toBe('BLOCKED');
    expect(worker.state).toBe('BLOCKED');

    // Enabling resilience reroutes the blocked worker cleanly
    setAllResilience(state, true);
    expect(worker.state).not.toBe('BLOCKED');
  });

  it('recovers Ghost Stock exceptions with idempotentRetryDlq ON vs leaves DLQ pending when OFF', () => {
    // Resilience ON -> RECOVERED
    const resilientState = createInitialSimulation();
    setAllResilience(resilientState, true);
    triggerGhostStockNow(resilientState);

    for (let i = 0; i < 150; i++) {
      stepSimulation(resilientState, 0.1);
    }

    expect(resilientState.dlq.length).toBeGreaterThanOrEqual(1);
    expect(resilientState.metrics.dlqRecovered).toBeGreaterThanOrEqual(1);
    expect(resilientState.metrics.dlqPending).toBe(0);

    // Resilience OFF -> PENDING
    const fragileState = createInitialSimulation();
    setAllResilience(fragileState, false);
    triggerGhostStockNow(fragileState);

    for (let i = 0; i < 150; i++) {
      stepSimulation(fragileState, 0.1);
    }

    expect(fragileState.dlq.length).toBeGreaterThanOrEqual(1);
    expect(fragileState.metrics.dlqPending).toBeGreaterThanOrEqual(1);
  });

  it('stages Express orders when DOCK-1 is delayed and ships them once cleared', () => {
    const state = createInitialSimulation();
    setDockDelayed(state, 'DOCK-1', true);
    const dock1 = state.outboundDocks[0];
    expect(dock1.delayed).toBe(true);

    // Force all initial orders to EXPRESS so DOCK-1 receives staged orders
    for (const order of Object.values(state.orders)) {
      order.priority = 'EXPRESS';
    }

    for (let i = 0; i < 400; i++) {
      stepSimulation(state, 0.1);
    }

    expect(dock1.stagedOrderIds.length).toBeGreaterThan(0);
    expect(dock1.stagedOrderIds.length).toBeLessThanOrEqual(
      dock1.stagingCapacity
    );

    const stagedBeforeClear = dock1.stagedOrderIds.length;
    const shippedBeforeClear = dock1.shippedCount;

    const flushed = setDockDelayed(state, 'DOCK-1', false);
    expect(flushed).toBe(stagedBeforeClear);
    expect(dock1.stagedOrderIds.length).toBe(0);
    expect(dock1.shippedCount).toBe(shippedBeforeClear + stagedBeforeClear);
  });

  it('initializes and steps all 3 scenarios cleanly without invalid bounds', () => {
    const scenarioIds: ScenarioId[] = [
      'BASELINE',
      'BLACK_FRIDAY',
      'CHAOS_DRILL',
    ];

    for (const id of scenarioIds) {
      const state = applyScenario(id);
      expect(state.activeScenario).toBe(id);

      for (let i = 0; i < 600; i++) {
        stepSimulation(state, 0.1);
      }

      expect(state.telemetry.length).toBeGreaterThan(10);
      for (const w of state.workers) {
        expect(w.x).toBeGreaterThanOrEqual(0);
        expect(w.x).toBeLessThan(state.width);
        expect(w.y).toBeGreaterThanOrEqual(0);
        expect(w.y).toBeLessThan(state.height);
      }
    }
  });
});
