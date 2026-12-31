import { describe, expect, it } from 'vitest';
import {
  AIR_LAYOUT_NAMES,
  AIR_MISSION_CATALOG,
  AIR_MISSION_COUNT,
} from '../data/airMissionCatalog';
import {
  WAREHOUSE_LAYOUT_NAMES,
  WAREHOUSE_MISSION_CATALOG,
  WAREHOUSE_MISSION_COUNT,
} from '../data/missionCatalog';
import {
  PORT_LAYOUT_NAMES,
  PORT_MISSION_CATALOG,
  PORT_MISSION_COUNT,
} from '../data/portMissionCatalog';
import { AIR_LAYOUT_META } from '../engine/air/layout';
import { AIR_MISSIONS } from '../engine/air/missions';
import { LAYOUT_META } from '../engine/layout';
import { MISSIONS } from '../engine/missions';
import { PORT_LAYOUT_META } from '../engine/port/layout';
import { PORT_MISSIONS } from '../engine/port/missions';

describe('Lightweight mission catalogs stay in sync with engine definitions', () => {
  it('matches Warehouse MISSIONS and LAYOUT_META exactly', () => {
    expect(WAREHOUSE_MISSION_COUNT).toBe(MISSIONS.length);
    expect(WAREHOUSE_MISSION_CATALOG).toHaveLength(MISSIONS.length);
    MISSIONS.forEach((m, idx) => {
      const cat = WAREHOUSE_MISSION_CATALOG[idx];
      expect(cat.id).toBe(m.id);
      expect(cat.title).toBe(m.title);
      expect(cat.subtitle).toBe(m.subtitle);
      expect(cat.difficulty).toBe(m.difficulty);
      expect(cat.durationSec).toBe(m.durationSec);
      expect(cat.layoutId).toBe(m.layoutId);
    });
    for (const [id, meta] of Object.entries(LAYOUT_META)) {
      expect(WAREHOUSE_LAYOUT_NAMES[id as keyof typeof WAREHOUSE_LAYOUT_NAMES]).toBe(
        meta.name
      );
    }
  });

  it('matches Container Port PORT_MISSIONS and PORT_LAYOUT_META exactly', () => {
    expect(PORT_MISSION_COUNT).toBe(PORT_MISSIONS.length);
    expect(PORT_MISSION_CATALOG).toHaveLength(PORT_MISSIONS.length);
    PORT_MISSIONS.forEach((m, idx) => {
      const cat = PORT_MISSION_CATALOG[idx];
      expect(cat.id).toBe(m.id);
      expect(cat.code).toBe(m.code);
      expect(cat.title).toBe(m.title);
      expect(cat.subtitle).toBe(m.subtitle);
      expect(cat.difficulty).toBe(m.difficulty);
      expect(cat.durationSec).toBe(m.durationSec);
      expect(cat.layoutId).toBe(m.layoutId);
    });
    for (const [id, meta] of Object.entries(PORT_LAYOUT_META)) {
      expect(PORT_LAYOUT_NAMES[id as keyof typeof PORT_LAYOUT_NAMES]).toBe(
        meta.name
      );
    }
  });

  it('matches Air Cargo AIR_MISSIONS and AIR_LAYOUT_META exactly', () => {
    expect(AIR_MISSION_COUNT).toBe(AIR_MISSIONS.length);
    expect(AIR_MISSION_CATALOG).toHaveLength(AIR_MISSIONS.length);
    AIR_MISSIONS.forEach((m, idx) => {
      const cat = AIR_MISSION_CATALOG[idx];
      expect(cat.id).toBe(m.id);
      expect(cat.code).toBe(m.code);
      expect(cat.title).toBe(m.title);
      expect(cat.subtitle).toBe(m.subtitle);
      expect(cat.difficulty).toBe(m.difficulty);
      expect(cat.durationSec).toBe(m.durationSec);
      expect(cat.layoutId).toBe(m.layoutId);
    });
    for (const [id, meta] of Object.entries(AIR_LAYOUT_META)) {
      expect(AIR_LAYOUT_NAMES[id as keyof typeof AIR_LAYOUT_NAMES]).toBe(
        meta.name
      );
    }
  });
});
