import type { LayoutId } from '../engine/types';

export type WarehouseMissionDifficulty =
  | 'Easy'
  | 'Easy+'
  | 'Medium'
  | 'Medium+'
  | 'Hard'
  | 'Very Hard'
  | 'Boss';

export interface WarehouseMissionSummary {
  id: number;
  title: string;
  subtitle: string;
  difficulty: WarehouseMissionDifficulty;
  durationSec: number;
  layoutId: LayoutId;
}

export const WAREHOUSE_MISSION_COUNT = 10;

export const WAREHOUSE_LAYOUT_NAMES: Record<LayoutId, string> = {
  CLASSIC: 'Classic Linear',
  NARROW_AISLE: 'Narrow Aisle',
  SPLIT_WING: 'Split-Wing Dual Core',
  CROSS_DOCK: 'Cross-Dock Express',
  MEGA_HUB: 'Mega Fulfillment Hub',
};

export const WAREHOUSE_MISSION_CATALOG: WarehouseMissionSummary[] = [
  {
    id: 1,
    title: 'Morning Opening',
    subtitle: 'Optimize rack slotting and manually restock depleted pick bins.',
    difficulty: 'Easy',
    durationSec: 90,
    layoutId: 'CLASSIC',
  },
  {
    id: 2,
    title: 'Receiving Rush',
    subtitle: 'Bins start low—unload inbound supply semis & replenish the floor.',
    difficulty: 'Easy',
    durationSec: 110,
    layoutId: 'CLASSIC',
  },
  {
    id: 3,
    title: 'Freshness First',
    subtitle: 'Narrow aisles + expiry-sensitive stock—manage FEFO, Batch & dispatch.',
    difficulty: 'Easy+',
    durationSec: 130,
    layoutId: 'NARROW_AISLE',
  },
  {
    id: 4,
    title: 'Congestion Control',
    subtitle: 'Narrow-aisle traffic jams & a mid-shift Pack Station conveyor jam.',
    difficulty: 'Medium',
    durationSec: 150,
    layoutId: 'NARROW_AISLE',
  },
  {
    id: 5,
    title: 'Split-Wing Sync',
    subtitle: 'North & South wings separated by structural walls—zone & restock.',
    difficulty: 'Medium',
    durationSec: 170,
    layoutId: 'SPLIT_WING',
  },
  {
    id: 6,
    title: 'Carrier Cutoffs',
    subtitle: 'Synchronize timed Wave releases with manual outbound truck dispatch.',
    difficulty: 'Medium+',
    durationSec: 190,
    layoutId: 'SPLIT_WING',
  },
  {
    id: 7,
    title: 'Black Friday 3x',
    subtitle: '3x Flash Sale hits at 22s plus a Pack 3 jam—protect floor WIP.',
    difficulty: 'Hard',
    durationSec: 210,
    layoutId: 'CROSS_DOCK',
  },
  {
    id: 8,
    title: 'Forklift Spill & Lag',
    subtitle: 'Blocked aisles & scanner latency spikes hit mid-shift.',
    difficulty: 'Hard',
    durationSec: 230,
    layoutId: 'CROSS_DOCK',
  },
  {
    id: 9,
    title: 'Ghost Stock Storm',
    subtitle: 'Mega Hub under 25% Ghost Stock, Express dock hold & tight stock.',
    difficulty: 'Very Hard',
    durationSec: 260,
    layoutId: 'MEGA_HUB',
  },
  {
    id: 10,
    title: 'Peak Shift Architect',
    subtitle: 'Full Mega Hub Boss Shift: 3x surge + spills + Pack jam + Ghost Stock + dock hold.',
    difficulty: 'Boss',
    durationSec: 300,
    layoutId: 'MEGA_HUB',
  },
];
