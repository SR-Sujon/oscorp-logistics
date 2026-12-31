import { describe, expect, it } from 'vitest';
import {
  AIR_GLOSSARY_ITEMS,
  AIR_LIFECYCLE_OPERATIONS,
  AIR_MACHINES_GUIDE,
} from '../data/airHelpContent';
import { AIR_LESSONS } from '../data/airTutorials';
import {
  GLOSSARY_ITEMS,
  SCENARIO_PLAYBOOKS,
  TOOLTIPS,
  TOUR_STEPS,
  TOUR_STORAGE_KEY,
  WAREHOUSE_LIFECYCLE_OPERATIONS,
  WAREHOUSE_MACHINES_GUIDE,
} from '../data/helpContent';
import { LOGISTICS_LESSONS } from '../data/logisticsTutorials';
import {
  PORT_GLOSSARY_ITEMS,
  PORT_LIFECYCLE_OPERATIONS,
} from '../data/portHelpContent';
import { PORT_LESSONS } from '../data/portTutorials';

describe('Onboarding tour, tooltips, and operational guide content', () => {
  it('defines 5 unique tour steps with non-empty targets and descriptions', () => {
    expect(TOUR_STORAGE_KEY.length).toBeGreaterThan(0);
    expect(TOUR_STEPS.length).toBe(5);

    const ids = new Set<string>();
    const targets = new Set<string>();
    for (const step of TOUR_STEPS) {
      expect(step.id.trim().length).toBeGreaterThan(0);
      expect(step.target.trim().length).toBeGreaterThan(0);
      expect(step.title.trim().length).toBeGreaterThan(0);
      expect(step.description.trim().length).toBeGreaterThan(10);
      expect(step.tip.trim().length).toBeGreaterThan(10);
      ids.add(step.id);
      targets.add(step.target);
    }

    expect(ids.size).toBe(5);
    expect(targets.size).toBe(5);
  });

  it('covers all 3 scenarios in TOOLTIPS and SCENARIO_PLAYBOOKS', () => {
    expect(SCENARIO_PLAYBOOKS.map((p) => p.scenarioId)).toEqual([
      'BASELINE',
      'BLACK_FRIDAY',
      'CHAOS_DRILL',
    ]);

    for (const pb of SCENARIO_PLAYBOOKS) {
      expect(pb.whatStartsActive.length).toBeGreaterThan(0);
      expect(pb.steps.length).toBeGreaterThanOrEqual(3);
      expect(pb.expectedOutcome.trim().length).toBeGreaterThan(0);
      const scenarioTip = TOOLTIPS.scenarios[pb.scenarioId];
      expect(scenarioTip.title.trim().length).toBeGreaterThan(0);
      expect(scenarioTip.description.trim().length).toBeGreaterThan(10);
    }
  });

  it('provides glossary coverage across KPIs, WMS, and Chaos & Resilience', () => {
    const categories = new Set(GLOSSARY_ITEMS.map((g) => g.category));
    expect(categories.has('KPIs')).toBe(true);
    expect(categories.has('WMS')).toBe(true);
    expect(categories.has('Chaos & Resilience')).toBe(true);
    expect(GLOSSARY_ITEMS.length).toBeGreaterThanOrEqual(12);
  });

  it('defines non-empty tooltip copy across all KPI, overlay, ops, and chaos sections', () => {
    const groups = [
      TOOLTIPS.scenarios,
      TOOLTIPS.kpis,
      TOOLTIPS.overlays,
      TOOLTIPS.ops,
      TOOLTIPS.chaos,
    ];
    for (const group of groups) {
      for (const entry of Object.values(group)) {
        expect(entry.title.trim().length).toBeGreaterThan(0);
        expect(entry.description.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it('defines 7 beginner-friendly visual logistics lessons with 3 steps and valid mission links', () => {
    expect(LOGISTICS_LESSONS.length).toBe(7);
    const ids = new Set<string>();
    for (const lesson of LOGISTICS_LESSONS) {
      expect(lesson.simpleTitle.trim().length).toBeGreaterThan(0);
      expect(lesson.industryTerm.trim().length).toBeGreaterThan(0);
      expect(lesson.plainSummary.trim().length).toBeGreaterThan(15);
      expect(lesson.everydayAnalogy.trim().length).toBeGreaterThan(10);
      expect(lesson.whatHappens.trim().length).toBeGreaterThan(10);
      expect(lesson.ifIgnored.trim().length).toBeGreaterThan(10);
      expect(lesson.steps.length).toBe(3);
      for (const s of lesson.steps) {
        expect(s.trim().length).toBeGreaterThan(10);
      }
      expect(lesson.missionId).toBeGreaterThanOrEqual(1);
      expect(lesson.missionId).toBeLessThanOrEqual(10);
      ids.add(lesson.id);
    }
    expect(ids.size).toBe(7);
  });

  it('defines 10 warehouse lifecycle ops and 8 fleet/equipment cards with unique IDs', () => {
    expect(WAREHOUSE_LIFECYCLE_OPERATIONS).toHaveLength(10);
    const stages = new Set(WAREHOUSE_LIFECYCLE_OPERATIONS.map((o) => o.stage));
    expect(stages.has('Inbound & Putaway')).toBe(true);
    expect(stages.has('Storage & Slotting')).toBe(true);
    expect(stages.has('Picking & Routing')).toBe(true);
    expect(stages.has('Packing, Shipping & Resilience')).toBe(true);

    const scopes = new Set(WAREHOUSE_LIFECYCLE_OPERATIONS.map((o) => o.simStatus));
    expect(scopes.has('LIVE_IN_SIM')).toBe(true);
    expect(scopes.has('REAL_WORLD_OPS')).toBe(true);

    const lessonIds = new Set(LOGISTICS_LESSONS.map((l) => l.id));
    const opIds = new Set<string>();
    WAREHOUSE_LIFECYCLE_OPERATIONS.forEach((op, idx) => {
      expect(op.stepOrder).toBe(idx + 1);
      expect(op.codes.length).toBeGreaterThan(0);
      if (op.relatedLessonId) {
        expect(lessonIds.has(op.relatedLessonId)).toBe(true);
      }
      opIds.add(op.id);
    });
    expect(opIds.size).toBe(10);

    expect(WAREHOUSE_MACHINES_GUIDE).toHaveLength(8);
    const machineIds = new Set(WAREHOUSE_MACHINES_GUIDE.map((m) => m.id));
    expect(machineIds.size).toBe(8);
    for (const req of ['picker', 'amr', 'epj', 'forklift', 'loader', 'conveyor', 'supply_semi', 'outbound_truck']) {
      expect(machineIds.has(req as never)).toBe(true);
    }
  });

  it('powers the unified /manual handbook with complete Port TOS + Air CMS + WMS content', () => {
    expect(
      PORT_LIFECYCLE_OPERATIONS.length +
        AIR_LIFECYCLE_OPERATIONS.length +
        WAREHOUSE_LIFECYCLE_OPERATIONS.length
    ).toBe(34);
    expect(PORT_LESSONS.length + AIR_LESSONS.length + LOGISTICS_LESSONS.length).toBe(25);
    expect(AIR_MACHINES_GUIDE.length).toBe(12);
    expect(
      PORT_GLOSSARY_ITEMS.length + AIR_GLOSSARY_ITEMS.length + GLOSSARY_ITEMS.length
    ).toBeGreaterThanOrEqual(75);
  });
});
