import { describe, expect, it } from 'vitest';
import {
  AIR_GLOSSARY_ITEMS,
  AIR_LIFECYCLE_OPERATIONS,
  AIR_MACHINES_GUIDE,
  AIR_SCENARIO_PLAYBOOKS,
} from '../../data/airHelpContent';
import { AIR_LESSONS } from '../../data/airTutorials';

describe('Air Cargo Educational Content & Glossary', () => {
  it('defines 8 lessons, 12 lifecycle ops, 12 machines, 3 playbooks, and 30 glossary terms', () => {
    expect(AIR_LESSONS).toHaveLength(8);
    expect(AIR_LIFECYCLE_OPERATIONS).toHaveLength(12);
    expect(AIR_MACHINES_GUIDE).toHaveLength(12);
    expect(AIR_SCENARIO_PLAYBOOKS).toHaveLength(3);
    expect(AIR_GLOSSARY_ITEMS).toHaveLength(30);
  });
});
