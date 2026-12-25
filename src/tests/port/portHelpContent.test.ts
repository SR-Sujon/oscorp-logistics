import { describe, expect, it } from 'vitest';
import {
  PORT_GLOSSARY_ITEMS,
  PORT_MACHINES_GUIDE,
  PORT_SCENARIO_PLAYBOOKS,
} from '../../data/portHelpContent';
import { PORT_LESSONS } from '../../data/portTutorials';
import { PORT_MISSIONS } from '../../engine/port/missions';

describe('Container Port visual guide, machines, playbooks, and glossary', () => {
  it('provides 7 complete plain-English animated lessons linked to valid missions', () => {
    expect(PORT_LESSONS).toHaveLength(7);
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

  it('covers all core port machines and cargo types in the field guide', () => {
    expect(PORT_MACHINES_GUIDE.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(PORT_MACHINES_GUIDE.map((m) => m.id));
    for (const required of ['ship', 'sts', 'rtg_rmg', 'itv', 'agv', 'drayage', 'rail', 'reefer', 'hazmat']) {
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

  it('includes searchable glossary entries across all 4 categories', () => {
    expect(PORT_GLOSSARY_ITEMS.length).toBeGreaterThanOrEqual(14);
    const cats = new Set(PORT_GLOSSARY_ITEMS.map((g) => g.category));
    expect(cats.has('Machines')).toBe(true);
    expect(cats.has('KPIs')).toBe(true);
    expect(cats.has('TOS Strategies')).toBe(true);
    expect(cats.has('Chaos & Resilience')).toBe(true);
  });
});
