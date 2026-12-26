import { describe, expect, it } from 'vitest';
import {
  PORT_GLOSSARY_ITEMS,
  PORT_LIFECYCLE_OPERATIONS,
  PORT_MACHINES_GUIDE,
  PORT_SCENARIO_PLAYBOOKS,
} from '../../data/portHelpContent';
import { PORT_LESSONS } from '../../data/portTutorials';
import { PORT_MISSIONS } from '../../engine/port/missions';

describe('Container Port visual guide, lifecycle, machines, playbooks, and glossary', () => {
  it('provides 10 complete plain-English animated lessons linked to valid missions', () => {
    expect(PORT_LESSONS).toHaveLength(10);
    PORT_LESSONS.forEach((lesson, idx) => {
      expect(lesson.stepNumber).toBe(idx + 1);
      expect(lesson.simpleTitle.length).toBeGreaterThan(3);
      expect(lesson.industryTerm.length).toBeGreaterThan(2);
      expect(lesson.plainSummary.length).toBeGreaterThan(20);
      expect(lesson.everydayAnalogy.length).toBeGreaterThan(15);
      expect(lesson.whatHappens.length).toBeGreaterThan(15);
      expect(lesson.ifIgnored.length).toBeGreaterThan(15);
      expect(lesson.steps).toHaveLength(3);
      expect(lesson.missionId).toBeGreaterThanOrEqual(1);
      expect(lesson.missionId).toBeLessThanOrEqual(PORT_MISSIONS.length);
    });
  });

  it('covers 12 end-to-end lifecycle operations across all 4 stages and both sim scopes', () => {
    expect(PORT_LIFECYCLE_OPERATIONS).toHaveLength(12);
    const stages = new Set(PORT_LIFECYCLE_OPERATIONS.map((o) => o.stage));
    expect(stages.has('Waterside & Berth')).toBe(true);
    expect(stages.has('Quay & Stowage')).toBe(true);
    expect(stages.has('Yard & Special Cargo')).toBe(true);
    expect(stages.has('Gate, Customs & Commercial')).toBe(true);

    const scopes = new Set(PORT_LIFECYCLE_OPERATIONS.map((o) => o.simStatus));
    expect(scopes.has('LIVE_IN_SIM')).toBe(true);
    expect(scopes.has('REAL_WORLD_OPS')).toBe(true);

    const lessonIds = new Set(PORT_LESSONS.map((l) => l.id));
    PORT_LIFECYCLE_OPERATIONS.forEach((op, idx) => {
      expect(op.stepOrder).toBe(idx + 1);
      expect(op.codes.length).toBeGreaterThan(0);
      if (op.relatedLessonId) {
        expect(lessonIds.has(op.relatedLessonId)).toBe(true);
      }
    });
  });

  it('covers all 13 port machines and cargo types in the field guide', () => {
    expect(PORT_MACHINES_GUIDE).toHaveLength(13);
    const ids = new Set(PORT_MACHINES_GUIDE.map((m) => m.id));
    for (const required of [
      'ship',
      'sts',
      'rtg_rmg',
      'itv',
      'agv',
      'drayage',
      'rail',
      'dry_teu',
      'reefer',
      'hazmat',
      'straddle',
      'reach_stacker',
      'oog',
    ]) {
      expect(ids.has(required as never)).toBe(true);
    }
  });

  it('covers all 3 port scenario playbooks with actionable steps', () => {
    const ids = new Set(PORT_SCENARIO_PLAYBOOKS.map((p) => p.scenarioId));
    expect(ids.has('BASELINE')).toBe(true);
    expect(ids.has('PEAK_SEASON')).toBe(true);
    expect(ids.has('TYPHOON_DRILL')).toBe(true);
    for (const pb of PORT_SCENARIO_PLAYBOOKS) {
      expect(pb.whatStartsActive.length).toBeGreaterThan(0);
      expect(pb.steps.length).toBeGreaterThanOrEqual(3);
      expect(pb.expectedOutcome.length).toBeGreaterThan(10);
    }
  });

  it('includes 30+ searchable glossary entries across all 5 categories', () => {
    expect(PORT_GLOSSARY_ITEMS.length).toBeGreaterThanOrEqual(30);
    const cats = new Set(PORT_GLOSSARY_ITEMS.map((g) => g.category));
    expect(cats.has('Machines')).toBe(true);
    expect(cats.has('KPIs')).toBe(true);
    expect(cats.has('TOS Strategies')).toBe(true);
    expect(cats.has('Chaos & Resilience')).toBe(true);
    expect(cats.has('Docs & Commercial')).toBe(true);
  });
});
