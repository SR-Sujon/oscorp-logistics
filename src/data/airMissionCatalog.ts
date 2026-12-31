import type { AirLayoutId } from '../engine/air/types';

export type AirMissionDifficulty =
  | 'Easy'
  | 'Easy+'
  | 'Medium'
  | 'Hard'
  | 'Very Hard'
  | 'Boss';

export interface AirMissionSummary {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  difficulty: AirMissionDifficulty;
  durationSec: number;
  layoutId: AirLayoutId;
}

export const AIR_MISSION_COUNT = 6;

export const AIR_LAYOUT_NAMES: Record<AirLayoutId, string> = {
  REGIONAL_EXPRESS: 'Regional Express Hub',
  INTL_GATEWAY: 'International Gateway',
  PHARMA_COLD_HUB: 'CEIV Pharma Cold Hub',
  MEGA_EXPRESS_HUB: 'Mega Express Sort Hub',
};

export const AIR_MISSION_CATALOG: AirMissionSummary[] = [
  {
    id: 1,
    code: 'A01',
    title: 'First Freighter Turn',
    subtitle: 'Clear the fog hold, process 10 ULDs & turn a freighter on time',
    difficulty: 'Easy',
    durationSec: 110,
    layoutId: 'REGIONAL_EXPRESS',
  },
  {
    id: 2,
    code: 'A02',
    title: 'Screening Bottleneck',
    subtitle: 'Enable SPX Fast-Track, repair an X-Ray fault & clear the queue',
    difficulty: 'Easy+',
    durationSec: 135,
    layoutId: 'REGIONAL_EXPRESS',
  },
  {
    id: 3,
    code: 'A03',
    title: 'Widebody Wave',
    subtitle: 'Coordinate 3 stands with Earliest STD dispatch & Zone-Segregated ETV',
    difficulty: 'Medium',
    durationSec: 160,
    layoutId: 'INTL_GATEWAY',
  },
  {
    id: 4,
    code: 'A04',
    title: 'CEIV Cold-Chain Alert',
    subtitle: 'Survive a chiller trip & e-AWB outage with zero pending DLQ entries',
    difficulty: 'Hard',
    durationSec: 180,
    layoutId: 'PHARMA_COLD_HUB',
  },
  {
    id: 5,
    code: 'A05',
    title: 'Fog & Landside Gridlock',
    subtitle: 'Absorb a 3× surge, repair MDL-1 fault & keep forwarder trucks moving',
    difficulty: 'Very Hard',
    durationSec: 205,
    layoutId: 'INTL_GATEWAY',
  },
  {
    id: 6,
    code: 'A06',
    title: 'Global Express Peak',
    subtitle: 'Command a Mega Express Sort Hub through full multi-fault storm',
    difficulty: 'Boss',
    durationSec: 240,
    layoutId: 'MEGA_EXPRESS_HUB',
  },
];
