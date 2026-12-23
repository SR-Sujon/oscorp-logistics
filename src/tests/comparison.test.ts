import { describe, expect, it } from 'vitest';
import {
  buildComparisonCsv,
  buildComparisonJson,
  COMPARE_PRESETS,
  createComparisonPair,
  evaluateComparisonVerdict,
  fastForwardComparison,
  formatCompareConfigLabel,
} from '../engine/comparison';
import {
  createInitialSimulation,
  rebuildManualPrompts,
  setSandboxOperationMode,
  stepSimulation,
  triggerIncident,
} from '../engine/simulation';

describe('Autopilot / Manual Sandbox & Dual Comparison Mode (A vs B)', () => {
  it('produces identical deterministic metrics for two twins with the same seed and config', () => {
    const basePreset = COMPARE_PRESETS[0];
    const { stateA, stateB } = createComparisonPair(
      basePreset.env,
      basePreset.configA,
      basePreset.configA
    );

    fastForwardComparison(stateA, stateB, 90, 0.25);

    expect(stateA.metrics.ordersShipped).toBe(stateB.metrics.ordersShipped);
    expect(stateA.metrics.uph).toBe(stateB.metrics.uph);
    expect(stateA.metrics.slaCompliancePct).toBe(
      stateB.metrics.slaCompliancePct
    );
    expect(stateA.metrics.avgTravelDistanceM).toBe(
      stateB.metrics.avgTravelDistanceM
    );
    expect(stateA.metrics.ordersShipped).toBeGreaterThan(0);
  });

  it('surfaces non-clickable gerund status pills and auto-resolves incidents in Autopilot mode', () => {
    const state = createInitialSimulation('CLASSIC', {
      manualOperations: false,
      seed: 12345,
    });

    // Trigger a Pack Jam + force an inbound truck docked & unloading + a restock bin
    const jam = triggerIncident(state, 'PACK_JAM', { packStationId: 'PACK-1' });
    expect(jam).not.toBeNull();
    const inb = state.trucks.find((t) => t.direction === 'INBOUND');
    if (inb) {
      inb.x = inb.dockX;
      inb.phase = 'DOCKED';
      inb.awaitingAction = null;
      inb.dwellTimerSec = 1.0;
    }
    state.binList[0].restockInProgress = true;
    const out = state.trucks.find((t) => t.direction === 'OUTBOUND');
    if (out) {
      out.dispatchingTimerSec = 1.0;
    }

    rebuildManualPrompts(state);
    expect(state.manualPrompts.length).toBeGreaterThanOrEqual(3);
    expect(state.manualPrompts.every((p) => p.statusOnly && p.resolving)).toBe(
      true
    );
    const texts = state.manualPrompts.map((p) => p.badgeText).join(' | ');
    expect(texts).toContain('UNLOADING');
    expect(texts).toContain('RESTOCKING');
    expect(texts).toContain('DISPATCHING');
    expect(texts).toContain('FIXING');

    // Advance 8s (1.2s reaction + 5s pack jam repair + buffer) -> auto-resolved with 0 clicks
    for (let i = 0; i < 80; i++) {
      stepSimulation(state, 0.1);
    }
    expect(state.packStations[0].jammed).toBe(false);
    expect(state.incidentsResolvedCount).toBeGreaterThanOrEqual(1);
    expect(state.metrics.pendingManualActions).toBe(0);
  });

  it('switches Sandbox cleanly between AUTOPILOT and MANUAL without losing layout state', () => {
    const state = createInitialSimulation('CLASSIC', {
      manualOperations: false,
      seed: 999,
    });
    expect(state.manualOperations).toBe(false);

    setSandboxOperationMode(state, 'MANUAL');
    expect(state.manualOperations).toBe(true);
    expect(state.manualPrompts.some((p) => p.kind === 'RESTOCK_BIN')).toBe(
      true
    );

    setSandboxOperationMode(state, 'AUTOPILOT');
    expect(state.manualOperations).toBe(false);
    expect(state.manualPrompts.every((p) => p.statusOnly)).toBe(true);
    expect(state.metrics.pendingManualActions).toBe(0);
  });

  it('runs all 4 benchmark presets, generates 6-perspective verdicts, and exports CSV/JSON', () => {
    for (const preset of COMPARE_PRESETS) {
      const { stateA, stateB } = createComparisonPair(
        preset.env,
        preset.configA,
        preset.configB
      );
      fastForwardComparison(stateA, stateB, 60, 0.25);
      const verdict = evaluateComparisonVerdict(
        stateA,
        stateB,
        preset.configA,
        preset.configB
      );

      expect(verdict.perspectives.length).toBe(6);
      expect(['A', 'B', 'TIE']).toContain(verdict.overallWinner);
      expect(verdict.summary.length).toBeGreaterThan(20);

      const csv = buildComparisonCsv(
        verdict,
        preset.env,
        preset.configA,
        preset.configB,
        stateA.simSeconds
      );
      expect(csv).toContain('Perspective,Twin A,Twin B,Delta,Winner');
      expect(csv).toContain('Throughput (UPH)');

      const json = buildComparisonJson(
        verdict,
        preset.env,
        preset.configA,
        preset.configB,
        stateA.simSeconds
      );
      const parsed = JSON.parse(json);
      expect(parsed.verdict.perspectives.length).toBe(6);
      expect(parsed.environment.seed).toBe(preset.env.seed);
    }
  });

  it('auto-generates accurate live labels reflecting strategy, ABC slotting, and guardrails', () => {
    expect(
      formatCompareConfigLabel({
        pickingStrategy: 'SINGLE',
        allocationStrategy: 'FEFO',
        routingAlgorithm: 'CONGESTION_ASTAR',
        autoReslot: true,
        resilience: {
          waveBackpressure: true,
          dynamicRerouting: true,
          idempotentRetryDlq: true,
        },
      })
    ).toBe('Single · FEFO · C-A* · ABC');

    expect(
      formatCompareConfigLabel({
        pickingStrategy: 'WAVE',
        allocationStrategy: 'NEAREST',
        routingAlgorithm: 'ASTAR',
        autoReslot: false,
        resilience: {
          waveBackpressure: false,
          dynamicRerouting: false,
          idempotentRetryDlq: false,
        },
      })
    ).toBe('Wave · Nearest · A* · Guardrails OFF');

    expect(
      formatCompareConfigLabel({
        pickingStrategy: 'ZONE',
        allocationStrategy: 'FIFO',
        routingAlgorithm: 'SSHAPE',
        autoReslot: true,
        resilience: {
          waveBackpressure: true,
          dynamicRerouting: false,
          idempotentRetryDlq: false,
        },
      })
    ).toBe('Zone · FIFO · S-Shape · ABC · 1/3 Guardrails');
  });
});
