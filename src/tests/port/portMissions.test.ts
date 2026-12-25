import { describe, expect, it } from 'vitest';
import {
  createPortMissionSimulation,
  gradePortMissionResult,
  PORT_MISSIONS,
  processPortMissionTick,
  stepPortSimulationOrSkip,
} from './missionHelper';

describe('6-Mission Container Port Campaign', () => {
  it('has 6 missions with strictly increasing durations (90s → 240s)', () => {
    expect(PORT_MISSIONS).toHaveLength(6);
    for (let i = 1; i < PORT_MISSIONS.length; i++) {
      expect(PORT_MISSIONS[i].durationSec).toBeGreaterThan(
        PORT_MISSIONS[i - 1].durationSec
      );
    }
  });

  it('fails with score 0 when doing nothing (AFK) in Mission P1', () => {
    const { state, mission } = createPortMissionSimulation(1);
    const result = gradePortMissionResult(state, mission);
    expect(result.passed).toBe(false);
    expect(result.score).toBe(0);
    expect(result.rank).toBe('F');
  });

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
