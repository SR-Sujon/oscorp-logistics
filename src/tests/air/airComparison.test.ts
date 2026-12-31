import { describe, expect, it } from 'vitest';
import {
  AIR_COMPARE_PRESETS,
  createAirComparisonPair,
  evaluateAirComparisonVerdict,
  exportAirComparisonCsv,
  exportAirComparisonJson,
  fastForwardAirComparison,
} from '../../engine/air/comparison';
import { stepAirSimulation } from '../../engine/air/simulation';

describe('Air Cargo Dual Comparison Mode (A vs B)', () => {
  it('maintains deterministic Mulberry32 parity for identical seeds', () => {
    const preset = AIR_COMPARE_PRESETS[0];
    const pair1 = createAirComparisonPair(preset, 4242);
    const pair2 = createAirComparisonPair(preset, 4242);
    for (let i = 0; i < 200; i++) {
      stepAirSimulation(pair1.a, 0.05, { skipMetrics: i % 20 !== 0 });
      stepAirSimulation(pair2.a, 0.05, { skipMetrics: i % 20 !== 0 });
    }
    expect(pair1.a.uldsHandled).toBe(pair2.a.uldsHandled);
    expect(pair1.a.metrics.coldRoomTempC).toBe(pair2.a.metrics.coldRoomTempC);
  });

  it('runs all 4 presets, produces 6-perspective verdicts, and exports CSV/JSON', () => {
    for (const preset of AIR_COMPARE_PRESETS) {
      const pair = createAirComparisonPair(preset, 1001);
      fastForwardAirComparison(pair.a, pair.b, 30);
      const verdict = evaluateAirComparisonVerdict(pair.a, pair.b);
      expect(verdict.perspectives).toHaveLength(6);
      expect(exportAirComparisonCsv(pair.a, pair.b)).toContain('Terminal A');
      expect(JSON.parse(exportAirComparisonJson(preset, pair.a, pair.b)).presetId).toBe(
        preset.id
      );
    }
  });
});
