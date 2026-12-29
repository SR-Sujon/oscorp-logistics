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

export const AIR_GRID_WIDTH = 80;
export const AIR_GRID_HEIGHT = 78;

// L-Shaped Multi-Building Cargo Complex Horizontal Bounds
export const MAIN_HALL_LEFT_X = 2.6;
export const MAIN_HALL_RIGHT_X = 58.6;
export const ANNEX_LEFT_X = 60.8;
export const ANNEX_RIGHT_X = 77.6;

// 3-Lane International Airfield (8.0-cell lane pitch — guaranteed zero widebody wingtip overlap!)
export const LANDING_RUNWAY_Y = 3.8;
export const MEDIAN_1_Y = 7.8;
export const RETURN_TAXIWAY_Y = 11.8;
export const MEDIAN_2_Y = 15.8;
export const TAKEOFF_RUNWAY_Y = 19.8;
export const TAXIWAY_Y = 19.8;
export const HOLD_LINE_Y = 23.8;
export const STAND_PARK_Y = 27.8;
export const APRON_EDGE_Y = 32.0;

// Extra-Wide 5-Lane Multi-Lane Airside GSE Highway + Dedicated Loader Corridors (zero deadlocks!)
export const GSE_LOADER_BAY_Y = 32.9;
export const GSE_WEST_EXPRESS_Y = 34.8;
export const GSE_UPPER_LANE_Y = 36.2;
export const GSE_CENTER_BYPASS_Y = 37.6;
export const GSE_CENTERLINE_Y = 37.6;
export const GSE_LOWER_LANE_Y = 39.0;
export const GSE_EAST_EXPRESS_Y = 40.4;
export const GSE_DECK_DROP_Y = 41.9;

// Indoor Cargo Terminal Building (CTB) cutaway hall
export const CTB_TOP_Y = 43.0;
export const TRANSFER_DECK_Y = 44.1;
export const ETV_NORTH_RACK_Y = 47.6;
export const ETV_RAIL_Y = 49.4;
export const ETV_SOUTH_RACK_Y = 51.2;
export const BUP_LANE_Y = 53.6;
export const HALL_AISLE_WEST_Y = 55.45;
export const HALL_AISLE_EAST_Y = 56.45;
export const XRAY_CUSTOMS_Y = 58.8;
export const CTB_BOTTOM_Y = 60.6;

// Spacious Landside Forwarding Yard & Wide 4-Lane Outer Truck Highway
export const DOCK_BAY_Y = 62.4;
export const YARD_MANEUVER_Y = 65.4;
export const TDAS_GATE_Y = 67.4;
export const LANDSIDE_IN_1_Y = 70.0;
export const LANDSIDE_IN_2_Y = 71.6;
export const LANDSIDE_MEDIAN_Y = 72.6;
export const LANDSIDE_OUT_1_Y = 73.7;
export const LANDSIDE_OUT_2_Y = 75.3;
export const LANDSIDE_ROAD_Y = 71.6;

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
    dollyCount: 3,
    etvCount: 1,
    etvSpeed: 5.2,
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
    dollyCount: 4,
    etvCount: 2,
    etvSpeed: 5.6,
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
    dollyCount: 3,
    etvCount: 2,
    etvSpeed: 5.8,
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
    dollyCount: 4,
    etvCount: 2,
    etvSpeed: 6.4,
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
  const standSpan = spec.standCount === 2 ? 25 : 18;
  const startMargin = spec.standCount === 2 ? 6 : 4.5;
  const standGap = spec.standCount === 2 ? 4 : 2.2;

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
        x: xCenter - 3.6,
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
        x: xCenter + 3.6,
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

  // 1 Dedicated Electric GSE Tug (DT-1..DT-N) per loading point — strictly disjoint vertical corridors across 5 lanes!
  const gseLanes = [
    GSE_WEST_EXPRESS_Y,
    GSE_UPPER_LANE_Y,
    GSE_CENTER_BYPASS_Y,
    GSE_LOWER_LANE_Y,
    GSE_EAST_EXPRESS_Y,
  ];
  const dollyTrains: DollyTrain[] = loaders.map((loader, i) => {
    const homeX = loader.x;
    const homeY = gseLanes[i % gseLanes.length];
    return {
      id: `DT-${i + 1}`,
      label: `DT-${i + 1}`,
      vehicleKind: 'TUG_DOLLY',
      dedicatedLoaderId: loader.id,
      assignedStandId: loader.standId,
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      targetX: homeX,
      targetY: homeY,
      headingRad: -Math.PI / 2,
      renderHeadingRad: -Math.PI / 2,
      waypoints: [],
      speedCellsPerSec: 3.2,
      state: 'IDLE',
      carrying: [],
      maxCapacity: 2,
      tripsCompleted: 0,
      busySec: 0,
      waitSec: 0,
      trail: [],
    };
  });

  // Automated ETV ULD Storage Rack Bays inside CTB
  const rackBays: Record<string, UldRackBay> = {};
  const rackBayList: UldRackBay[] = [];
  const hallLeft = 4.6;
  const hallRight = 56.6;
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

  // Electric Hall Forklifts staged cleanly along the 2-Lane Indoor MHE Corridor
  const forklifts: HallForklift[] = [];
  const flSpan = 38 / Math.max(1, spec.forkliftCount - 1);
  for (let i = 0; i < spec.forkliftCount; i++) {
    const fx = 13 + (spec.forkliftCount === 1 ? 19 : i * flSpan);
    const fy = i % 2 === 0 ? HALL_AISLE_WEST_Y : HALL_AISLE_EAST_Y;
    forklifts.push({
      id: `FL-${i + 1}`,
      label: `FL-${i + 1}`,
      x: fx,
      y: fy,
      homeX: fx,
      homeY: fy,
      targetX: fx,
      targetY: fy,
      headingRad: 0,
      renderHeadingRad: 0,
      waypoints: [],
      state: 'IDLE',
      carrying: null,
      speed: 3.4,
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
