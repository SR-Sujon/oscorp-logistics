import type { PortLayoutId } from '../engine/port/types';

export type PortMissionDifficulty =
  | 'Easy'
  | 'Easy+'
  | 'Medium'
  | 'Hard'
  | 'Very Hard'
  | 'Boss';

export interface PortMissionSummary {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  difficulty: PortMissionDifficulty;
  durationSec: number;
  layoutId: PortLayoutId;
}

export const PORT_MISSION_COUNT = 6;

export const PORT_LAYOUT_NAMES: Record<PortLayoutId, string> = {
  FEEDER_PORT: 'Feeder Port',
  DEEPWATER_HUB: 'Deepwater Hub',
  INTERMODAL_GATEWAY: 'Intermodal Gateway',
  AUTOMATED_RMG: 'Automated RMG',
};

export const PORT_MISSION_CATALOG: PortMissionSummary[] = [
  {
    id: 1,
    code: 'P01',
    title: 'First Vessel Call',
    subtitle: 'Berth the feeder ship, clear wind gust, discharge & dispatch on time',
    difficulty: 'Easy',
    durationSec: 110,
    layoutId: 'FEEDER_PORT',
  },
  {
    id: 2,
    code: 'P02',
    title: 'The Rehandle Trap',
    subtitle: 'Groom scrambled stacks, repair a crane fault & turn the vessel cleanly',
    difficulty: 'Easy+',
    durationSec: 130,
    layoutId: 'FEEDER_PORT',
  },
  {
    id: 3,
    code: 'P03',
    title: 'Dual-Cycle Express',
    subtitle: 'Enable Dual-Cycling & Pooled ITVs across 3 berths through wind alert',
    difficulty: 'Medium',
    durationSec: 155,
    layoutId: 'DEEPWATER_HUB',
  },
  {
    id: 4,
    code: 'P04',
    title: 'Cold Chain & Customs',
    subtitle: 'Survive a Reefer power trip & Customs EDI outage with DLQ retry',
    difficulty: 'Hard',
    durationSec: 175,
    layoutId: 'DEEPWATER_HUB',
  },
  {
    id: 5,
    code: 'P05',
    title: 'Intermodal Gridlock',
    subtitle: 'Absorb a 3× surge, repair crane fault & load intermodal rail',
    difficulty: 'Very Hard',
    durationSec: 200,
    layoutId: 'INTERMODAL_GATEWAY',
  },
  {
    id: 6,
    code: 'P06',
    title: 'Typhoon Mega-Call',
    subtitle: 'Command an Automated RMG hub through wind, faults & EDI storm',
    difficulty: 'Boss',
    durationSec: 240,
    layoutId: 'AUTOMATED_RMG',
  },
];
