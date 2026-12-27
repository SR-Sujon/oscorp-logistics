import type {
  Berth,
  GateLane,
  LandsideCrane,
  PortLayoutId,
  PortLayoutMeta,
  StsCrane,
  YardBlock,
  YardBlockKind,
  YardCrane,
  YardStack,
  YardTractor,
} from './types';

export const PORT_GRID_WIDTH = 56;
export const PORT_GRID_HEIGHT = 36;

// Two-lane maritime shipping channel + berth pockets
export const FAIRWAY_Y = 1.7;
export const WAITING_BERTH_Y = 4.1;
export const BERTH_POCKET_Y = 5.9;
export const QUAY_WATER_END_Y = 7.4;
export const QUAY_WALL_Y = 8.1;

// Widened 4-lane quay apron highway, distanced central Tractor Staging Bay & landside corridors
export const CRANE_LOAD_Y = 9.7;
export const ITV_APRON_Y = 12.4;
export const TRACTOR_STANDBY_Y = 20.3;
export const YARD_CENTER_LANE_Y = 20.3;
export const RAIL_TRACK_Y = 28.5;
export const TRUCK_TRANSFER_Y = 30.3;
export const GATE_LANE_Y = 32.0;
export const HIGHWAY_Y = 34.4;

export const PORT_LAYOUT_META: Record<PortLayoutId, PortLayoutMeta> = {
  FEEDER_PORT: {
    id: 'FEEDER_PORT',
    name: 'Feeder Port',
    subtitle: '2 berths · 4 STS · 4 yard blocks · 6 ITVs · 4-tier stacks',
    capacityHint: '128 TEU stacks',
    hasRail: false,
  },
  DEEPWATER_HUB: {
    id: 'DEEPWATER_HUB',
    name: 'Deepwater Hub',
    subtitle: '3 berths · 6 STS · 6 yard blocks · 9 ITVs · reefer & hazmat',
    capacityHint: '192 TEU stacks',
    hasRail: false,
  },
  INTERMODAL_GATEWAY: {
    id: 'INTERMODAL_GATEWAY',
    name: 'Intermodal Gateway',
    subtitle: '2 berths · 4 STS · 5 yard blocks · active rail spur · 7 ITVs',
    capacityHint: '160 TEU + Rail',
    hasRail: true,
  },
  AUTOMATED_RMG: {
    id: 'AUTOMATED_RMG',
    name: 'Automated RMG',
    subtitle: '3 berths · 6 STS · 6 RMG blocks (5-tier) · 9 fast AGVs · rail',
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
      { id: 'BLK-I1', label: 'Import A', kind: 'IMPORT', xStart: 5.2, xEnd: 20.0, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-E1', label: 'Export A', kind: 'EXPORT', xStart: 25.0, xEnd: 40.0, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-R1', label: 'Reefer Yard', kind: 'REEFER', xStart: 5.2, xEnd: 20.0, yStart: 23.2, yEnd: 25.8, accessY: 21.85, hasReeferPower: true },
      { id: 'BLK-H1', label: 'Hazmat & Buffer', kind: 'HAZMAT', xStart: 25.0, xEnd: 40.0, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
    ],
    maxTiers: 4,
    yardCraneKind: 'RTG',
    tractorKind: 'ITV',
    tractorCount: 6,
    gateLaneCount: 3,
    hasRail: false,
  },
  DEEPWATER_HUB: {
    berthCount: 3,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'Import W', kind: 'IMPORT', xStart: 4.8, xEnd: 16.8, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-I2', label: 'Import E', kind: 'IMPORT', xStart: 21.4, xEnd: 33.6, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-E1', label: 'Export Hub', kind: 'EXPORT', xStart: 38.2, xEnd: 50.4, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-R1', label: 'Reefer W', kind: 'REEFER', xStart: 4.8, xEnd: 16.8, yStart: 23.2, yEnd: 25.8, accessY: 21.85, hasReeferPower: true },
      { id: 'BLK-E2', label: 'Export S', kind: 'EXPORT', xStart: 21.4, xEnd: 33.6, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
      { id: 'BLK-H1', label: 'Hazmat E', kind: 'HAZMAT', xStart: 38.2, xEnd: 50.4, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
    ],
    maxTiers: 4,
    yardCraneKind: 'RTG',
    tractorKind: 'ITV',
    tractorCount: 9,
    gateLaneCount: 4,
    hasRail: false,
  },
  INTERMODAL_GATEWAY: {
    berthCount: 2,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'Import A', kind: 'IMPORT', xStart: 4.8, xEnd: 18.2, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-E1', label: 'Export A', kind: 'EXPORT', xStart: 22.8, xEnd: 36.4, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-R1', label: 'Reefer', kind: 'REEFER', xStart: 40.8, xEnd: 50.8, yStart: 16.6, yEnd: 19.2, accessY: 15.3, hasReeferPower: true },
      { id: 'BLK-RL', label: 'Rail Buffer', kind: 'RAIL_BUFFER', xStart: 4.8, xEnd: 18.2, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
      { id: 'BLK-H1', label: 'Hazmat & Exp', kind: 'HAZMAT', xStart: 22.8, xEnd: 50.8, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
    ],
    maxTiers: 4,
    yardCraneKind: 'RTG',
    tractorKind: 'ITV',
    tractorCount: 7,
    gateLaneCount: 4,
    hasRail: true,
  },
  AUTOMATED_RMG: {
    berthCount: 3,
    cranesPerBerth: 2,
    blocks: [
      { id: 'BLK-I1', label: 'RMG Imp W', kind: 'IMPORT', xStart: 4.8, xEnd: 16.8, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-E1', label: 'RMG Exp C', kind: 'EXPORT', xStart: 21.4, xEnd: 33.6, yStart: 16.6, yEnd: 19.2, accessY: 15.3 },
      { id: 'BLK-R1', label: 'RMG Reefer', kind: 'REEFER', xStart: 38.2, xEnd: 50.4, yStart: 16.6, yEnd: 19.2, accessY: 15.3, hasReeferPower: true },
      { id: 'BLK-RL', label: 'RMG Rail', kind: 'RAIL_BUFFER', xStart: 4.8, xEnd: 16.8, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
      { id: 'BLK-E2', label: 'RMG Exp S', kind: 'EXPORT', xStart: 21.4, xEnd: 33.6, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
      { id: 'BLK-H1', label: 'RMG Hazmat', kind: 'HAZMAT', xStart: 38.2, xEnd: 50.4, yStart: 23.2, yEnd: 25.8, accessY: 21.85 },
    ],
    maxTiers: 5,
    yardCraneKind: 'RMG',
    tractorKind: 'AGV',
    tractorCount: 9,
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
  landsideCranes: LandsideCrane[];
  tractors: YardTractor[];
  verticalAvenues: number[];
  gateLanes: GateLane[];
  ediHub: { x: number; y: number; width: number; height: number };
}

function computeVerticalAvenues(blocks: BlockSpec[]): number[] {
  const candidates: number[] = [2.4, PORT_GRID_WIDTH - 2.4];

  const rows = [
    blocks.filter((b) => b.yStart < 20).sort((a, b) => a.xStart - b.xStart),
    blocks.filter((b) => b.yStart >= 20).sort((a, b) => a.xStart - b.xStart),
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

export function getBerthVesselLength(berthWidth: number): number {
  return Math.min(14.8, Math.max(8.5, berthWidth - 3.4));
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
    const berthCenterX = (xStart + xEnd) / 2;
    const vesselLen = getBerthVesselLength(berthWidth);
    const berthId = `BERTH-${i + 1}`;
    const craneIds: string[] = [];

    // Align STS cranes strictly over the vessel's container-bay deck
    // (bridge occupies ~1.9 cells at stern; bow taper occupies ~1.2 cells at bow)
    const cargoStart = berthCenterX - vesselLen / 2 + 2.1;
    const cargoEnd = berthCenterX + vesselLen / 2 - 1.5;
    const zoneW = (cargoEnd - cargoStart) / spec.cranesPerBerth;

    for (let c = 0; c < spec.cranesPerBerth; c++) {
      const craneId = `STS-${craneIdx}`;
      craneIdx += 1;
      craneIds.push(craneId);
      const cMinX = cargoStart + c * zoneW + (c > 0 ? 1.0 : 0);
      const cMaxX =
        cargoStart + (c + 1) * zoneW - (c < spec.cranesPerBerth - 1 ? 1.0 : 0);
      const startX = (cMinX + cMaxX) / 2;
      stsCranes.push({
        id: craneId,
        label: craneId,
        berthId,
        x: startX,
        y: QUAY_WALL_Y,
        minX: cMinX,
        maxX: cMaxX,
        targetX: startX,
        trolleyY: BERTH_POCKET_Y,
        state: 'IDLE',
        activeContainer: null,
        cycleTimerSec: 0,
        cycleTotalSec: 0,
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

    const midX = (b.xStart + b.xEnd) / 2;
    yardCranes.push({
      id: `${spec.yardCraneKind}-${bIdx + 1}`,
      label: `${spec.yardCraneKind}-${bIdx + 1}`,
      kind: spec.yardCraneKind,
      blockId: b.id,
      x: midX,
      y: (b.yStart + b.yEnd) / 2,
      minX: b.xStart + 1.0,
      maxX: b.xEnd - 1.0,
      targetX: midX,
      gantrySpeed: spec.yardCraneKind === 'RMG' ? 3.4 : 2.2,
      trolleyOffsetY: 0,
      state: 'IDLE',
      activeContainer: null,
      timerSec: 0,
      totalTimerSec: 0,
      movesCompleted: 0,
      rehandlesCount: 0,
    });
  });

  const verticalAvenues = computeVerticalAvenues(spec.blocks);

  // Yard Tractors (ITVs / Automated AGVs) — parked cleanly in distanced central Staging Bay
  const tractors: YardTractor[] = [];
  for (let i = 0; i < spec.tractorCount; i++) {
    const berth = berths[i % berths.length];
    let homeX = 6.2 + ((PORT_GRID_WIDTH - 12.4) * (i + 0.5)) / spec.tractorCount;
    // Nudge clear of vertical cross-avenue intersections so parked trucks never block multi-lane turns
    for (const ax of verticalAvenues) {
      if (Math.abs(homeX - ax) < 2.05) {
        homeX = homeX >= ax ? ax + 2.2 : ax - 2.2;
      }
    }
    const homeY = TRACTOR_STANDBY_Y;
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
      renderHeadingRad: 0,
      waypoints: [],
      speedCellsPerSec: spec.tractorKind === 'AGV' ? 3.4 : 2.8,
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
    const x = 7.0 + i * 7.8;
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

  // Landside Cranes: Intermodal Rail Gantry (RAIL-RMG) + Gate Reach Stackers (RS-1 / RS-2)
  const landsideCranes: LandsideCrane[] = [];
  if (spec.hasRail) {
    landsideCranes.push({
      id: 'RAIL-RMG-1',
      label: 'RAIL-RMG',
      kind: 'RAIL_RMG',
      x: 20.0,
      y: RAIL_TRACK_Y - 0.55,
      minX: 6.0,
      maxX: 46.0,
      targetX: 20.0,
      speed: 3.2,
      trolleyY: RAIL_TRACK_Y - 0.55,
      fromY: RAIL_TRACK_Y - 1.15,
      toY: RAIL_TRACK_Y,
      state: 'IDLE',
      activeContainer: null,
      timerSec: 0,
      totalTimerSec: 0,
      movesCompleted: 0,
    });
  }
  const rsY = TRUCK_TRANSFER_Y - 0.9;
  if (spec.gateLaneCount <= 3) {
    landsideCranes.push({
      id: 'RS-1',
      label: 'RS-1',
      kind: 'REACH_STACKER',
      x: 14.8,
      y: rsY,
      minX: 4.5,
      maxX: 28.0,
      targetX: 14.8,
      speed: 3.8,
      trolleyY: rsY,
      fromY: rsY,
      toY: TRUCK_TRANSFER_Y,
      state: 'IDLE',
      activeContainer: null,
      timerSec: 0,
      totalTimerSec: 0,
      movesCompleted: 0,
    });
  } else {
    // Disjoint left & right Reach Stacker zones so two handlers never overlap
    landsideCranes.push(
      {
        id: 'RS-1',
        label: 'RS-1',
        kind: 'REACH_STACKER',
        x: 11.0,
        y: rsY,
        minX: 4.5,
        maxX: 19.5,
        targetX: 11.0,
        speed: 3.8,
        trolleyY: rsY,
        fromY: rsY,
        toY: TRUCK_TRANSFER_Y,
        state: 'IDLE',
        activeContainer: null,
        timerSec: 0,
        totalTimerSec: 0,
        movesCompleted: 0,
      },
      {
        id: 'RS-2',
        label: 'RS-2',
        kind: 'REACH_STACKER',
        x: 30.0,
        y: rsY,
        minX: 21.5,
        maxX: 42.5,
        targetX: 30.0,
        speed: 3.8,
        trolleyY: rsY,
        fromY: rsY,
        toY: TRUCK_TRANSFER_Y,
        state: 'IDLE',
        activeContainer: null,
        timerSec: 0,
        totalTimerSec: 0,
        movesCompleted: 0,
      }
    );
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
    landsideCranes,
    tractors,
    verticalAvenues,
    gateLanes,
    ediHub: { x: 47.0, y: 30.8, width: 6.4, height: 2.1 },
  };
}
