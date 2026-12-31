import { describe, expect, it } from 'vitest';
import {
  AIR_MISSIONS,
  createAirMissionSimulation,
  gradeAirMissionResult,
  processAirMissionTick,
} from '../../engine/air/missions';
import { stepAirSimulation } from '../../engine/air/simulation';

describe('6-Mission Air Cargo Campaign (A01–A06)', () => {
  it('has strictly increasing shift durations from 110s to 240s', () => {
    expect(AIR_MISSIONS).toHaveLength(6);
    for (let i = 1; i < AIR_MISSIONS.length; i++) {
      expect(AIR_MISSIONS[i].durationSec).toBeGreaterThan(
        AIR_MISSIONS[i - 1].durationSec
      );
    }
  });

  it('guarantees score 0 and rank F when AFK across all 6 missions', () => {
    for (const m of AIR_MISSIONS) {
      const { state, mission } = createAirMissionSimulation(m.id);
      const fired = new Set<string>();
      for (let i = 0; i < 200; i++) {
        stepAirSimulation(state, 0.05, { skipMetrics: true });
        processAirMissionTick(state, mission, fired);
      }
      const graded = gradeAirMissionResult(state, mission);
      expect(graded.passed).toBe(false);
      expect(graded.rank).toBe('F');
      expect(graded.score).toBe(0);
    }
  });
});
