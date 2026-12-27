import { describe, expect, it } from 'vitest';
import { executePortManualAction } from '../../engine/port/simulation';
import {
  createPortMissionSimulation,
  gradePortMissionResult,
  PORT_MISSIONS,
  processPortMissionTick,
  stepPortSimulationOrSkip,
} from './missionHelper';

describe('6-Mission Container Port Campaign', () => {
  it('has 6 missions with strictly increasing durations (110s → 240s)', () => {
    expect(PORT_MISSIONS).toHaveLength(6);
    for (let i = 1; i < PORT_MISSIONS.length; i++) {
      expect(PORT_MISSIONS[i].durationSec).toBeGreaterThan(
        PORT_MISSIONS[i - 1].durationSec
      );
    }
  });

  it('fails with score 0 and degrades Berth SLA when AFK across ALL 6 missions', () => {
    for (const m of PORT_MISSIONS) {
      const { state, mission } = createPortMissionSimulation(m.id);
      const fired = new Set<string>();
      for (let t = 0; t < mission.durationSec; t += 0.5) {
        stepPortSimulationOrSkip(state, 0.5);
        processPortMissionTick(state, mission, fired);
      }
      const result = gradePortMissionResult(state, mission);
      expect(result.passed).toBe(false);
      expect(result.score).toBe(0);
      expect(result.rank).toBe('F');
      expect(state.metrics.berthSlaPct).toBeLessThan(100);
    }
  }, 15000);

  it('passes Mission P01 when operator actively berths, clears wind, and dispatches the vessel', () => {
    const { state, mission } = createPortMissionSimulation(1);
    const fired = new Set<string>();

    for (let t = 0; t < mission.durationSec; t += 0.25) {
      stepPortSimulationOrSkip(state, 0.25);
      processPortMissionTick(state, mission, fired);

      for (const p of state.manualPrompts) {
        if (!p.statusOnly && !p.resolving) {
          if (
            p.kind === 'BERTH_VESSEL' ||
            p.kind === 'CLEAR_WIND' ||
            p.kind === 'DISPATCH_VESSEL'
          ) {
            executePortManualAction(state, p.kind, p.targetId);
          }
        }
      }
    }

    const result = gradePortMissionResult(state, mission);
    expect(state.manualActionsCount).toBeGreaterThanOrEqual(2);
    expect(state.vesselsTurned).toBeGreaterThanOrEqual(1);
    expect(state.incidentsResolvedCount).toBeGreaterThanOrEqual(1);
    expect(result.passed).toBe(true);
  }, 15000);

  it('triggers scripted incidents cleanly across missions P4, P5, and P6', () => {
    for (const id of [4, 5, 6]) {
      const { state, mission } = createPortMissionSimulation(id);
      const fired = new Set<string>();
      for (let t = 0; t < 80; t++) {
        stepPortSimulationOrSkip(state, 1);
        processPortMissionTick(state, mission, fired);
      }
      expect(fired.size).toBe(mission.scriptedEvents.length);
    }
  });
});
