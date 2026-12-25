import { describe, expect, it } from 'vitest';
import {
  createPortComparisonPair,
  evaluatePortComparisonVerdict,
  exportPortComparisonCsv,
  exportPortComparisonJson,
  fastForwardPortComparison,
  PORT_COMPARE_PRESETS,
} from '../../engine/port/comparison';

describe('Container Port Dual Comparison Mode (A vs B)', () => {
  it('maintains deterministic seeded PRNG parity for identical twins', () => {
    const basePreset = PORT_COMPARE_PRESETS[0];
    const identical = { ...basePreset, b: { ...basePreset.a } };
    const { a, b } = createPortComparisonPair(identical, 77777);
    fastForwardPortComparison(a, b, 45);

    expect(a.teuHandled).toBe(b.teuHandled);
    expect(a.grossMoves).toBe(b.grossMoves);
    expect(a.totalRehandles).toBe(b.totalRehandles);
  });

  it('runs all 4 presets, produces 6-perspective verdicts, and exports CSV/JSON', () => {
    for (const preset of PORT_COMPARE_PRESETS) {
      const { a, b } = createPortComparisonPair(preset, 12345);
      fastForwardPortComparison(a, b, 40);
      const verdict = evaluatePortComparisonVerdict(a, b);
      expect(verdict.perspectives).toHaveLength(6);

      const csv = exportPortComparisonCsv(a, b, verdict);
      expect(csv).toContain('Terminal A');
      expect(csv).toContain('Terminal B');

      const json = JSON.parse(exportPortComparisonJson(a, b, verdict));
      expect(json.verdict.perspectives).toHaveLength(6);
    }
  });
});
