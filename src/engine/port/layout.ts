import type {
  Berth,
  GateLane,
  PortLayoutId,
  PortLayoutMeta,
  StsCrane,
  YardBlock,
  YardBlockKind,
  YardCrane,
  YardStack,
  YardTractor,
} from './types';

export const PORT_GRID_WIDTH = 52;
export const PORT_GRID_HEIGHT = 31;

// Two-lane maritime shipping channel + berth pockets
export const FAIRWAY_Y = 1.7;
export const WAITING_BERTH_Y = 4.1;
export const BERTH_POCKET_Y = 5.9;
export const QUAY_WATER_END_Y = 7.4;
export const QUAY_WALL_Y = 8.1;

// Orthogonal road corridors & yard zones
export const ITV_APRON_Y = 9.9;
export const YARD_CENTER_LANE_Y = 17.0;
export const RAIL_TRACK_Y = 23.8;
export const TRUCK_TRANSFER_Y = 25.6;
export const GATE_LANE_Y = 27.3;
export const HIGHWAY_Y = 29.5;

export const PORT_LAYOUT_META: Record<PortLayoutId, PortLayoutMeta> = {
  FEEDER_PORT: {
    id: 'FEEDER_PORT',
    name: 'Feeder Port',
    subtitle: '2 berths · 4 STS · 4 yard blocks · 8 ITVs · 4-tier stacks',
    capacityHint: '128 TEU stacks',
    hasRail: false,
  },
  DEEPWATER_HUB: {
    id: 'DEEPWATER_HUB',
    name: 'Deepwater Hub',
    subtitle: '3 berths · 6 STS · 6 yard blocks · 12 ITVs · reefer & hazmat',
    capacityHint: '192 TEU stacks',
    hasRail: false,
  },
  INTERMODAL_GATEWAY: {
    id: 'INTERMODAL_GATEWAY',
    name: 'Intermodal Gateway',
    subtitle: '2 berths · 4 STS · 5 yard blocks · active rail spur · 10 ITVs',
    capacityHint: '160 TEU + Rail',
    hasRail: true,
  },
  AUTOMATED_RMG: {
    id: 'AUTOMATED_RMG',
    name: 'Automated RMG',
    subtitle: '3 berths · 6 STS · 6 RMG blocks (5-tier) · 14 fast AGVs · rail',
    capacityHint: '240 TEU + Rail',
    hasRail: true,
  },
};

interface BlockSpec {
  id: string;
  label: string;
  kind: YardBlockKind;
  xStart: number;
  xEnd: number;
  yStart: number;
  yEnd: number;
  accessY: number;
  hasReeferPower?: boolean;
}

interface PortLayoutSpec {
  berthCount: number;
  cranesPerBerth: number;
  blocks: BlockSpec[];
  maxTiers: number;
  yardCraneKind: 'RTG' | 'RMG';
  tractorKind: 'ITV' | 'AGV';
  tractorCount: number;
  gateLaneCount: number;
  hasRail: boolean;
}

const PORT_LAYOUT_SPECS: Record<PortLayoutId, PortLayoutSpec> = {
  FEEDER_PORT: {
    berthCount: 2,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'Import A', kind: 'IMPORT', xStart: 4, xEnd: 18, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-E1', label: 'Export A', kind: 'EXPORT', xStart: 22, xEnd: 36, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-R1', label: 'Reefer Yard', kind: 'REEFER', xStart: 4, xEnd: 18, yStart: 19.0, yEnd: 21.6, accessY: 17.7, hasReeferPower: true },
      { id: 'BLK-H1', label: 'Hazmat & Buffer', kind: 'HAZMAT', xStart: 22, xEnd: 36, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
    ],
    maxTiers: 4,
    yardCraneKind: 'RTG',
    tractorKind: 'ITV',
    tractorCount: 8,
    gateLaneCount: 3,
    hasRail: false,
  },
  DEEPWATER_HUB: {
    berthCount: 3,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'Import W', kind: 'IMPORT', xStart: 3.5, xEnd: 15.2, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-I2', label: 'Import E', kind: 'IMPORT', xStart: 19.0, xEnd: 31.0, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-E1', label: 'Export Hub', kind: 'EXPORT', xStart: 35.0, xEnd: 47.0, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-R1', label: 'Reefer W', kind: 'REEFER', xStart: 3.5, xEnd: 15.2, yStart: 19.0, yEnd: 21.6, accessY: 17.7, hasReeferPower: true },
      { id: 'BLK-E2', label: 'Export S', kind: 'EXPORT', xStart: 19.0, xEnd: 31.0, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
      { id: 'BLK-H1', label: 'Hazmat E', kind: 'HAZMAT', xStart: 35.0, xEnd: 47.0, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
    ],
    maxTiers: 4,
    yardCraneKind: 'RTG',
    tractorKind: 'ITV',
    tractorCount: 12,
    gateLaneCount: 4,
    hasRail: false,
  },
  INTERMODAL_GATEWAY: {
    berthCount: 2,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'Import A', kind: 'IMPORT', xStart: 3.5, xEnd: 16.5, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-E1', label: 'Export A', kind: 'EXPORT', xStart: 20.0, xEnd: 33.5, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-R1', label: 'Reefer', kind: 'REEFER', xStart: 37.0, xEnd: 47.5, yStart: 12.6, yEnd: 15.2, accessY: 11.4, hasReeferPower: true },
      { id: 'BLK-RL', label: 'Rail Buffer', kind: 'RAIL_BUFFER', xStart: 3.5, xEnd: 16.5, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
      { id: 'BLK-H1', label: 'Hazmat & Exp', kind: 'HAZMAT', xStart: 20.0, xEnd: 47.5, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
    ],
    maxTiers: 4,
    yardCraneKind: 'RTG',
    tractorKind: 'ITV',
    tractorCount: 10,
    gateLaneCount: 4,
    hasRail: true,
  },
  AUTOMATED_RMG: {
    berthCount: 3,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'RMG Imp W', kind: 'IMPORT', xStart: 3.5, xEnd: 15.2, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-E1', label: 'RMG Exp C', kind: 'EXPORT', xStart: 19.0, xEnd: 31.0, yStart: 12.6, yEnd: 15.2, accessY: 11.4 },
      { id: 'BLK-R1', label: 'RMG Reefer', kind: 'REEFER', xStart: 35.0, xEnd: 47.0, yStart: 12.6, yEnd: 15.2, accessY: 11.4, hasReeferPower: true },
      { id: 'BLK-RL', label: 'RMG Rail', kind: 'RAIL_BUFFER', xStart: 3.5, xEnd: 15.2, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
      { id: 'BLK-E2', label: 'RMG Exp S', kind: 'EXPORT', xStart: 19.0, xEnd: 31.0, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
      { id: 'BLK-H1', label: 'RMG Hazmat', kind: 'HAZMAT', xStart: 35.0, xEnd: 47.0, yStart: 19.0, yEnd: 21.6, accessY: 17.7 },
    ],
    maxTiers: 5,
    yardCraneKind: 'RMG',
    tractorKind: 'AGV',
    tractorCount: 14,
    gateLaneCount: 5,
    hasRail: true,
  },
};

export interface PortBlueprint {
  layoutId: PortLayoutId;
  width: number;
  height: number;
  hasRail: boolean;
  berths: Berth[];
  stsCranes: StsCrane[];
  yardBlocks: YardBlock[];
  yardStacks: Record<string, YardStack>;
  yardStackList: YardStack[];
  yardCranes: YardCrane[];
  tractors: YardTractor[];
  verticalAvenues: number[];
  gateLanes: GateLane[];
  ediHub: { x: number; y: number; width: number; height: number };
}

function computeVerticalAvenues(blocks: BlockSpec[]): number[] {
  const candidates: number[] = [1.6, PORT_GRID_WIDTH - 1.6];

  const rows = [
    blocks.filter((b) => b.yStart < 16).sort((a, b) => a.xStart - b.xStart),
    blocks.filter((b) => b.yStart >= 16).sort((a, b) => a.xStart - b.xStart),
  ];

  // Collect vertical gaps that are CLEAR across BOTH upper and lower rows
  const gapMids: number[] = [];
  for (const row of rows) {
    for (let i = 0; i < row.length - 1; i++) {
      const mid = (row[i].xEnd + row[i + 1].xStart) / 2;
      gapMids.push(mid);
    }
  }

  for (const mx of gapMids) {
    const blocked = blocks.some((b) => mx >= b.xStart - 0.6 && mx <= b.xEnd + 0.6);
    if (!blocked && !candidates.some((c) => Math.abs(c - mx) < 1.2)) {
      candidates.push(Math.round(mx * 10) / 10);
    }
  }

  return candidates.sort((a, b) => a - b);
}

export function buildPortBlueprint(layoutId: PortLayoutId): PortBlueprint {
  const spec = PORT_LAYOUT_SPECS[layoutId];

  // Berths & STS Quay Cranes
  const usableWidth = PORT_GRID_WIDTH - 4;
  const berthGap = 2.0;
  const berthWidth =
    (usableWidth - berthGap * (spec.berthCount - 1)) / spec.berthCount;

  const berths: Berth[] = [];
  const stsCranes: StsCrane[] = [];
  let craneIdx = 1;

  for (let i = 0; i < spec.berthCount; i++) {
    const xStart = 2 + i * (berthWidth + berthGap);
    const xEnd = xStart + berthWidth;
    const berthId = `BERTH-${i + 1}`;
    const craneIds: string[] = [];

    for (let c = 0; c < spec.cranesPerBerth; c++) {
      const craneId = `STS-${craneIdx}`;
      craneIdx += 1;
      craneIds.push(craneId);
      const frac = (c + 1) / (spec.cranesPerBerth + 1);
      stsCranes.push({
        id: craneId,
        label: craneId,
        berthId,
        x: xStart + berthWidth * frac,
        y: QUAY_WALL_Y,
        minX: xStart + 1.8,
        maxX: xEnd - 1.8,
        trolleyY: BERTH_POCKET_Y,
        state: 'IDLE',
        activeContainer: null,
        cycleTimerSec: 0,
        movesCompleted: 0,
        faultRemainingSec: 0,
      });
    }

    berths.push({
      id: berthId,
      label: `Berth ${i + 1}`,
      xStart,
      xEnd,
      y: BERTH_POCKET_Y,
      vesselId: null,
      craneIds,
    });
  }

  // Yard Blocks, Stacks & RTG/RMG Gantries
  const yardBlocks: YardBlock[] = [];
  const yardStacks: Record<string, YardStack> = {};
  const yardStackList: YardStack[] = [];
  const yardCranes: YardCrane[] = [];

  spec.blocks.forEach((b, bIdx) => {
    const stackIds: string[] = [];
    const cols = Math.max(4, Math.floor((b.xEnd - b.xStart) / 2.25));
    const stepX = (b.xEnd - b.xStart) / cols;

    for (let c = 0; c < cols; c++) {
      const rowYs = [b.yStart + 0.65, b.yEnd - 0.6];
      rowYs.forEach((sy, rIdx) => {
        const stackId = `${b.id}-S${c + 1}R${rIdx + 1}`;
        const code = `${b.id.replace('BLK-', '')}-${c + 1}${rIdx === 0 ? 'A' : 'B'}`;
        const stack: YardStack = {
          id: stackId,
          code,
          blockId: b.id,
          blockKind: b.kind,
          x: b.xStart + (c + 0.5) * stepX,
          y: sy,
          accessY: b.accessY,
          maxTiers: spec.maxTiers,
          tiers: [],
        };
        yardStacks[stackId] = stack;
        yardStackList.push(stack);
        stackIds.push(stackId);
      });
    }

    yardBlocks.push({
      id: b.id,
      label: b.label,
      kind: b.kind,
      xStart: b.xStart,
      xEnd: b.xEnd,
      yStart: b.yStart,
      yEnd: b.yEnd,
      stackIds,
      hasReeferPower: Boolean(b.hasReeferPower),
    });

    yardCranes.push({
      id: `${spec.yardCraneKind}-${bIdx + 1}`,
      label: `${spec.yardCraneKind}-${bIdx + 1}`,
      kind: spec.yardCraneKind,
      blockId: b.id,
      x: (b.xStart + b.xEnd) / 2,
      y: (b.yStart + b.yEnd) / 2,
      minX: b.xStart + 1.0,
      maxX: b.xEnd - 1.0,
      trolleyOffsetY: 0,
      state: 'IDLE',
      activeContainer: null,
      timerSec: 0,
      movesCompleted: 0,
      rehandlesCount: 0,
    });
  });

  const verticalAvenues = computeVerticalAvenues(spec.blocks);

  // Yard Tractors (ITVs / Automated AGVs)
  const tractors: YardTractor[] = [];
  for (let i = 0; i < spec.tractorCount; i++) {
    const berth = berths[i % berths.length];
    const homeX = 4 + ((PORT_GRID_WIDTH - 8) * (i + 0.5)) / spec.tractorCount;
    const homeY = ITV_APRON_Y;
    tractors.push({
      id: `${spec.tractorKind}-${i + 1}`,
      label: `${spec.tractorKind}-${i + 1}`,
      kind: spec.tractorKind,
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      targetX: homeX,
      targetY: homeY,
      headingRad: 0,
      waypoints: [],
      speedCellsPerSec: spec.tractorKind === 'AGV' ? 11.8 : 9.2,
      state: 'IDLE',
      assignedBerthId: berth.id,
      carrying: null,
      pendingPickupContainer: null,
      tripsCompleted: 0,
      busySec: 0,
      trail: [{ x: homeX, y: homeY }],
    });
  }

  // Landside Gatehouse OCR Lanes
  const gateLanes: GateLane[] = [];
  for (let i = 0; i < spec.gateLaneCount; i++) {
    const x = 6 + i * 7.4;
    const direction = i % 2 === 0 ? 'IN' : 'OUT';
    gateLanes.push({
      id: `GATE-${i + 1}`,
      label: `G${i + 1} ${direction}`,
      x,
      y: GATE_LANE_Y,
      direction,
      activeTruckId: null,
    });
  }

  return {
    layoutId,
    width: PORT_GRID_WIDTH,
    height: PORT_GRID_HEIGHT,
    hasRail: spec.hasRail,
    berths,
    stsCranes,
    yardBlocks,
    yardStacks,
    yardStackList,
    yardCranes,
    tractors,
    verticalAvenues,
    gateLanes,
    ediHub: { x: 44.0, y: 26.2, width: 6.2, height: 2.1 },
  };
}
