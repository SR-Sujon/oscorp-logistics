import type {
  AircraftLoader,
  AirLayoutId,
  AirLayoutMeta,
  ApronStand,
  BupStation,
  DollyTrain,
  EtvShuttle,
  HallForklift,
  LandsideDock,
  RackZoneKind,
  UldRackBay,
  XRayTunnel,
} from './types';

export const AIR_GRID_WIDTH = 60;
export const AIR_GRID_HEIGHT = 48;

// Airside bands (top) — broad international runway & spacious widebody stands
export const TAXIWAY_Y = 4.2;
export const HOLD_LINE_Y = 8.6;
export const STAND_PARK_Y = 12.2;
export const APRON_EDGE_Y = 16.2;

// Wide 4-Lane Multi-Lane Airside GSE Highway (2 Westbound + Double Amber + 2 Eastbound)
export const GSE_LOADER_BAY_Y = 16.9;
export const GSE_WEST_EXPRESS_Y = 17.75;
export const GSE_UPPER_LANE_Y = 18.6;
export const GSE_CENTERLINE_Y = 19.15;
export const GSE_LOWER_LANE_Y = 19.75;
export const GSE_EAST_EXPRESS_Y = 20.6;
export const GSE_DECK_DROP_Y = 21.35;

// Indoor Cargo Terminal Building (CTB) cutaway hall
export const CTB_TOP_Y = 22.0;
export const TRANSFER_DECK_Y = 23.1;
export const ETV_NORTH_RACK_Y = 26.5;
export const ETV_RAIL_Y = 28.2;
export const ETV_SOUTH_RACK_Y = 29.9;
export const BUP_LANE_Y = 32.9;
export const XRAY_CUSTOMS_Y = 35.8;
export const CTB_BOTTOM_Y = 37.5;

// Landside Forwarding Yard (bottom)
export const DOCK_BAY_Y = 39.2;
export const YARD_MANEUVER_Y = 41.6;
export const TDAS_GATE_Y = 43.4;
export const LANDSIDE_ROAD_Y = 45.7;

export const AIR_LAYOUT_META: Record<AirLayoutId, AirLayoutMeta> = {
  REGIONAL_EXPRESS: {
    id: 'REGIONAL_EXPRESS',
    name: 'Regional Express Hub',
    subtitle: '2 stands · 1 ETV · 24 ULD bays · 2 X-Ray tunnels · 3 docks',
    capacityHint: '24 ULD bays',
    coldFocus: false,
  },
  INTL_GATEWAY: {
    id: 'INTL_GATEWAY',
    name: 'International Gateway',
    subtitle: '3 widebody stands · 2 ETVs · 36 bays · 3 X-Rays · 4 docks',
    capacityHint: '36 ULD bays',
    coldFocus: false,
  },
  PHARMA_COLD_HUB: {
    id: 'PHARMA_COLD_HUB',
    name: 'CEIV Pharma Cold Hub',
    subtitle: '2 widebody stands · 2 ETVs · 14 active cold bays · 4 reefer docks',
    capacityHint: '30 bays (14 Cold)',
    coldFocus: true,
  },
  MEGA_EXPRESS_HUB: {
    id: 'MEGA_EXPRESS_HUB',
    name: 'Mega Express Sort Hub',
    subtitle: '3 widebody stands · 2 fast ETVs · 44 bays · 4 X-Rays · 5 docks',
    capacityHint: '44 ULD bays',
    coldFocus: false,
  },
};

interface AirLayoutSpec {
  standCount: number;
  dollyCount: number;
  etvCount: 1 | 2;
  etvSpeed: number;
  baysPerRow: number;
  coldBaysPerRow: number;
  dgrBaysPerRow: number;
  exportBaysPerRow: number;
  bupPairs: number;
  xrayCount: number;
  forkliftCount: number;
  dockCount: number;
}

const AIR_LAYOUT_SPECS: Record<AirLayoutId, AirLayoutSpec> = {
  REGIONAL_EXPRESS: {
    standCount: 2,
    dollyCount: 4,
    etvCount: 1,
    etvSpeed: 7.5,
    baysPerRow: 12,
    coldBaysPerRow: 3,
    dgrBaysPerRow: 2,
    exportBaysPerRow: 3,
    bupPairs: 1,
    xrayCount: 2,
    forkliftCount: 2,
    dockCount: 3,
  },
  INTL_GATEWAY: {
    standCount: 3,
    dollyCount: 6,
    etvCount: 2,
    etvSpeed: 8.2,
    baysPerRow: 18,
    coldBaysPerRow: 4,
    dgrBaysPerRow: 3,
    exportBaysPerRow: 5,
    bupPairs: 2,
    xrayCount: 3,
    forkliftCount: 3,
    dockCount: 4,
  },
  PHARMA_COLD_HUB: {
    standCount: 2,
    dollyCount: 5,
    etvCount: 2,
    etvSpeed: 8.5,
    baysPerRow: 15,
    coldBaysPerRow: 7,
    dgrBaysPerRow: 2,
    exportBaysPerRow: 3,
    bupPairs: 2,
    xrayCount: 2,
    forkliftCount: 3,
    dockCount: 4,
  },
  MEGA_EXPRESS_HUB: {
    standCount: 3,
    dollyCount: 7,
    etvCount: 2,
    etvSpeed: 10.5,
    baysPerRow: 22,
    coldBaysPerRow: 5,
    dgrBaysPerRow: 3,
    exportBaysPerRow: 7,
    bupPairs: 2,
    xrayCount: 4,
    forkliftCount: 4,
    dockCount: 5,
  },
};

export interface AirBlueprint {
  layoutId: AirLayoutId;
  width: number;
  height: number;
  stands: ApronStand[];
  loaders: AircraftLoader[];
  dollyTrains: DollyTrain[];
  rackBays: Record<string, UldRackBay>;
  rackBayList: UldRackBay[];
  etvs: EtvShuttle[];
  bupStations: BupStation[];
  xrayTunnels: XRayTunnel[];
  forklifts: HallForklift[];
  docks: LandsideDock[];
  transferDeckX: number;
  exportDeckX: number;
}

function zoneForColumn(
  col: number,
  spec: AirLayoutSpec
): RackZoneKind {
  if (col < spec.coldBaysPerRow) return 'PHARMA_COLD';
  if (col < spec.coldBaysPerRow + spec.dgrBaysPerRow) return 'DGR_VAULT';
  if (col >= spec.baysPerRow - spec.exportBaysPerRow) return 'EXPORT_STAGE';
  return 'GENERAL';
}

export function buildAirBlueprint(layoutId: AirLayoutId): AirBlueprint {
  const spec = AIR_LAYOUT_SPECS[layoutId];

  // Apron stands spaced generously to prevent any wingtip overlap
  const stands: ApronStand[] = [];
  const loaders: AircraftLoader[] = [];
  const standSpan = spec.standCount === 2 ? 22 : 16;
  const startMargin = spec.standCount === 2 ? 8 : 6;
  const standGap = spec.standCount === 2 ? 4 : 2;

  for (let i = 0; i < spec.standCount; i++) {
    const xStart = startMargin + i * (standSpan + standGap);
    const xEnd = xStart + standSpan;
    const xCenter = (xStart + xEnd) / 2;
    const standId = `S${i + 1}`;
    const mdlId = `MDL-${i + 1}`;
    const ldlId = `LDL-${i + 1}`;
    stands.push({
      id: standId,
      label: `Stand ${standId}`,
      xStart,
      xEnd,
      xCenter,
      y: STAND_PARK_Y,
      freighterId: null,
      mdlId,
      ldlId,
    });
    loaders.push(
      {
        id: mdlId,
        label: `MDL-${i + 1}`,
        kind: 'MDL',
        standId,
        x: xCenter - 2.6,
        y: STAND_PARK_Y + 2.6,
        state: 'IDLE',
        activeUld: null,
        cycleTimerSec: 0,
        cycleTotalSec: 3.6,
        movesCompleted: 0,
        faultRemainingSec: 0,
      },
      {
        id: ldlId,
        label: `LDL-${i + 1}`,
        kind: 'LDL',
        standId,
        x: xCenter + 2.6,
        y: STAND_PARK_Y + 2.6,
        state: 'IDLE',
        activeUld: null,
        cycleTimerSec: 0,
        cycleTotalSec: 3.1,
        movesCompleted: 0,
        faultRemainingSec: 0,
      }
    );
  }

  // GSE Dolly Trains parked cleanly across spaced staging slots on the eastbound express lane
  const dollyTrains: DollyTrain[] = [];
  const dollySpacing = (AIR_GRID_WIDTH - 16) / Math.max(1, spec.dollyCount - 1);
  for (let i = 0; i < spec.dollyCount; i++) {
    const homeX = 8 + (spec.dollyCount === 1 ? 20 : i * dollySpacing);
    const homeY = GSE_EAST_EXPRESS_Y;
    dollyTrains.push({
      id: `DT-${i + 1}`,
      label: `DT-${i + 1}`,
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      targetX: homeX,
      targetY: homeY,
      headingRad: 0,
      renderHeadingRad: 0,
      waypoints: [],
      speedCellsPerSec: 6.2,
      state: 'IDLE',
      carrying: [],
      maxCapacity: 2,
      tripsCompleted: 0,
      busySec: 0,
      waitSec: 0,
      trail: [],
    });
  }

  // Automated ETV ULD Storage Rack Bays inside CTB
  const rackBays: Record<string, UldRackBay> = {};
  const rackBayList: UldRackBay[] = [];
  const hallLeft = 5.0;
  const hallRight = 55.0;
  const baySpan = (hallRight - hallLeft) / spec.baysPerRow;

  for (const row of ['NORTH', 'SOUTH'] as const) {
    const y = row === 'NORTH' ? ETV_NORTH_RACK_Y : ETV_SOUTH_RACK_Y;
    for (let col = 0; col < spec.baysPerRow; col++) {
      const zone = zoneForColumn(col, spec);
      const id = `${row === 'NORTH' ? 'N' : 'S'}-${String(col + 1).padStart(2, '0')}`;
      const bay: UldRackBay = {
        id,
        code: `${row === 'NORTH' ? 'A' : 'B'}${col + 1}`,
        zone,
        row,
        x: hallLeft + baySpan * (col + 0.5),
        y,
        accessY: ETV_RAIL_Y,
        uld: null,
        isColdPowered: zone === 'PHARMA_COLD',
        tempC: zone === 'PHARMA_COLD' ? 4.0 : 19.5,
      };
      rackBays[id] = bay;
      rackBayList.push(bay);
    }
  }

  // Rail-guided ETV Shuttles (non-overlapping rail zones when 2 ETVs)
  const etvs: EtvShuttle[] = [];
  if (spec.etvCount === 1) {
    etvs.push({
      id: 'ETV-1',
      label: 'ETV-1',
      x: 30,
      y: ETV_RAIL_Y,
      minX: hallLeft + 1.0,
      maxX: hallRight - 1.0,
      targetX: 30,
      speed: spec.etvSpeed,
      state: 'IDLE',
      activeUld: null,
      timerSec: 0,
      totalTimerSec: 1.5,
      movesCompleted: 0,
    });
  } else {
    const mid = (hallLeft + hallRight) / 2;
    etvs.push(
      {
        id: 'ETV-1',
        label: 'ETV-1',
        x: (hallLeft + mid) / 2,
        y: ETV_RAIL_Y,
        minX: hallLeft + 1.0,
        maxX: mid - 1.2,
        targetX: (hallLeft + mid) / 2,
        speed: spec.etvSpeed,
        state: 'IDLE',
        activeUld: null,
        timerSec: 0,
        totalTimerSec: 1.4,
        movesCompleted: 0,
      },
      {
        id: 'ETV-2',
        label: 'ETV-2',
        x: (mid + hallRight) / 2,
        y: ETV_RAIL_Y,
        minX: mid + 1.2,
        maxX: hallRight - 1.0,
        targetX: (mid + hallRight) / 2,
        speed: spec.etvSpeed,
        state: 'IDLE',
        activeUld: null,
        timerSec: 0,
        totalTimerSec: 1.4,
        movesCompleted: 0,
      }
    );
  }

  // Breakdown & Build-Up (BUP) Workstations
  const bupStations: BupStation[] = [];
  const totalBup = spec.bupPairs * 2;
  const bupSpan = 42 / (totalBup + 1);
  for (let i = 0; i < spec.bupPairs; i++) {
    const bdX = 9 + bupSpan * (i * 2 + 1);
    const buX = 9 + bupSpan * (i * 2 + 2);
    bupStations.push(
      {
        id: `BUP-BD-${i + 1}`,
        label: `Breakdown ${i + 1}`,
        kind: 'BREAKDOWN',
        x: bdX,
        y: BUP_LANE_Y,
        activeUld: null,
        palletBuffer: [],
        progressSec: 0,
        totalSec: 3.4,
        processedCount: 0,
      },
      {
        id: `BUP-BU-${i + 1}`,
        label: `Build-Up ${i + 1}`,
        kind: 'BUILDUP',
        x: buX,
        y: BUP_LANE_Y,
        activeUld: null,
        palletBuffer: [],
        progressSec: 0,
        totalSec: 3.4,
        processedCount: 0,
      }
    );
  }

  // Aviation Security Dual-View X-Ray Tunnels
  const xrayTunnels: XRayTunnel[] = [];
  const xrSpan = 40 / (spec.xrayCount + 1);
  for (let i = 0; i < spec.xrayCount; i++) {
    xrayTunnels.push({
      id: `XR-${i + 1}`,
      label: `X-Ray ${i + 1}`,
      x: 10 + xrSpan * (i + 1),
      y: XRAY_CUSTOMS_Y,
      state: 'IDLE',
      activePallet: null,
      queue: [],
      timerSec: 0,
      totalSec: 2.6,
      scannedCount: 0,
      alarmsTriggered: 0,
      faultRemainingSec: 0,
    });
  }

  // Electric Hall Forklifts
  const forklifts: HallForklift[] = [];
  const flSpan = 36 / Math.max(1, spec.forkliftCount - 1);
  for (let i = 0; i < spec.forkliftCount; i++) {
    const fx = 12 + (spec.forkliftCount === 1 ? 18 : i * flSpan);
    forklifts.push({
      id: `FL-${i + 1}`,
      label: `FL-${i + 1}`,
      x: fx,
      y: BUP_LANE_Y + 1.05,
      homeX: fx,
      homeY: BUP_LANE_Y + 1.05,
      targetX: fx,
      targetY: BUP_LANE_Y + 1.05,
      headingRad: 0,
      state: 'IDLE',
      carrying: null,
      speed: 5.8,
    });
  }

  // Landside Forwarder Truck Docks flush to CTB bottom wall
  const docks: LandsideDock[] = [];
  const dockSpan = 42 / (spec.dockCount + 1);
  for (let i = 0; i < spec.dockCount; i++) {
    docks.push({
      id: `D${i + 1}`,
      label: `Dock D${i + 1}`,
      x: 9 + dockSpan * (i + 1),
      y: DOCK_BAY_Y,
      activeTruckId: null,
      stagedImports: [],
      stagedExports: [],
    });
  }

  return {
    layoutId,
    width: AIR_GRID_WIDTH,
    height: AIR_GRID_HEIGHT,
    stands,
    loaders,
    dollyTrains,
    rackBays,
    rackBayList,
    etvs,
    bupStations,
    xrayTunnels,
    forklifts,
    docks,
    transferDeckX: 16,
    exportDeckX: 44,
  };
}
