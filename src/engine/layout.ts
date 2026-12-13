import type {
  GridCell,
  InboundDock,
  LayoutId,
  LotBatch,
  OutboundDock,
  PackStation,
  RackBin,
  SkuDefinition,
  StorageZone,
  Worker,
  ZoneId,
} from './types';

export const GRID_WIDTH = 40;
export const GRID_HEIGHT = 24;

export interface LayoutMeta {
  id: LayoutId;
  name: string;
  subtitle: string;
  binsHint: string;
}

export const LAYOUT_META: Record<LayoutId, LayoutMeta> = {
  CLASSIC: {
    id: 'CLASSIC',
    name: 'Classic Linear',
    subtitle: 'Wide aisles · 2 inbound · 4 pack · 3 outbound · 10 fleet',
    binsHint: '120 bins',
  },
  NARROW_AISLE: {
    id: 'NARROW_AISLE',
    name: 'Narrow Aisle',
    subtitle: 'High-density 1-cell corridors · 168 bins · 10 fleet',
    binsHint: '168 bins',
  },
  SPLIT_WING: {
    id: 'SPLIT_WING',
    name: 'Split-Wing Dual Core',
    subtitle: 'North/South structural divider with bridge passes · 12 fleet',
    binsHint: '120 bins',
  },
  CROSS_DOCK: {
    id: 'CROSS_DOCK',
    name: 'Cross-Dock Express',
    subtitle: '6-row Express highway · 3 inbound · 4 outbound · 12 fleet',
    binsHint: '120 bins',
  },
  MEGA_HUB: {
    id: 'MEGA_HUB',
    name: 'Mega Fulfillment Hub',
    subtitle: '3-tier high-bay · 3 inbound · 5 pack · 4 outbound · 14 fleet',
    binsHint: '192 bins',
  },
};

interface RackColumnPair {
  leftX: number;
  rightX: number;
  zone: StorageZone;
  aislePrefix: string;
}

interface LayoutSpec {
  pairs: RackColumnPair[];
  rowBands: Array<{ yStart: number; yEnd: number }>;
  inboundBays: Array<{ id: string; label: string; yStart: number; yEnd: number }>;
  packRows: number[];
  outboundBays: Array<{
    id: string;
    label: string;
    carrier: string;
    priority: 'EXPRESS' | 'STANDARD' | 'FREIGHT';
    yStart: number;
    yEnd: number;
  }>;
  workerCount: { pickers: number; amrs: number };
  centralDividerWall?: boolean;
}

const LAYOUT_SPECS: Record<LayoutId, LayoutSpec> = {
  CLASSIC: {
    pairs: [
      { leftX: 10, rightX: 11, zone: 'ZONE_C', aislePrefix: 'C1' },
      { leftX: 14, rightX: 15, zone: 'ZONE_B', aislePrefix: 'B1' },
      { leftX: 18, rightX: 19, zone: 'ZONE_B', aislePrefix: 'B2' },
      { leftX: 22, rightX: 23, zone: 'ZONE_A', aislePrefix: 'A1' },
      { leftX: 26, rightX: 27, zone: 'ZONE_A', aislePrefix: 'A2' },
    ],
    rowBands: [
      { yStart: 4, yEnd: 9 },
      { yStart: 14, yEnd: 19 },
    ],
    inboundBays: [
      { id: 'INB-1', label: 'Bay 1', yStart: 4, yEnd: 7 },
      { id: 'INB-2', label: 'Bay 2', yStart: 16, yEnd: 19 },
    ],
    packRows: [4, 9, 14, 19],
    outboundBays: [
      { id: 'DOCK-1', label: 'Express Air', carrier: 'DHL / Yamato Express', priority: 'EXPRESS', yStart: 4, yEnd: 6 },
      { id: 'DOCK-2', label: 'Standard Ground', carrier: 'Sagawa / FedEx Ground', priority: 'STANDARD', yStart: 10, yEnd: 13 },
      { id: 'DOCK-3', label: 'Regional Freight', carrier: 'Nippon LTL Freight', priority: 'FREIGHT', yStart: 17, yEnd: 19 },
    ],
    workerCount: { pickers: 6, amrs: 4 },
  },
  NARROW_AISLE: {
    pairs: [
      { leftX: 10, rightX: 11, zone: 'ZONE_C', aislePrefix: 'C1' },
      { leftX: 13, rightX: 14, zone: 'ZONE_C', aislePrefix: 'C2' },
      { leftX: 16, rightX: 17, zone: 'ZONE_B', aislePrefix: 'B1' },
      { leftX: 19, rightX: 20, zone: 'ZONE_B', aislePrefix: 'B2' },
      { leftX: 22, rightX: 23, zone: 'ZONE_A', aislePrefix: 'A1' },
      { leftX: 25, rightX: 26, zone: 'ZONE_A', aislePrefix: 'A2' },
    ],
    rowBands: [
      { yStart: 3, yEnd: 9 },
      { yStart: 14, yEnd: 20 },
    ],
    inboundBays: [
      { id: 'INB-1', label: 'Bay 1', yStart: 4, yEnd: 7 },
      { id: 'INB-2', label: 'Bay 2', yStart: 16, yEnd: 19 },
    ],
    packRows: [4, 9, 14, 19],
    outboundBays: [
      { id: 'DOCK-1', label: 'Express Air', carrier: 'DHL / Yamato Express', priority: 'EXPRESS', yStart: 4, yEnd: 6 },
      { id: 'DOCK-2', label: 'Standard Ground', carrier: 'Sagawa / FedEx Ground', priority: 'STANDARD', yStart: 10, yEnd: 13 },
      { id: 'DOCK-3', label: 'Regional Freight', carrier: 'Nippon LTL Freight', priority: 'FREIGHT', yStart: 17, yEnd: 19 },
    ],
    workerCount: { pickers: 6, amrs: 4 },
  },
  SPLIT_WING: {
    pairs: [
      { leftX: 10, rightX: 11, zone: 'ZONE_C', aislePrefix: 'C1' },
      { leftX: 14, rightX: 15, zone: 'ZONE_B', aislePrefix: 'B1' },
      { leftX: 18, rightX: 19, zone: 'ZONE_B', aislePrefix: 'B2' },
      { leftX: 22, rightX: 23, zone: 'ZONE_A', aislePrefix: 'A1' },
      { leftX: 26, rightX: 27, zone: 'ZONE_A', aislePrefix: 'A2' },
    ],
    rowBands: [
      { yStart: 3, yEnd: 8 },
      { yStart: 15, yEnd: 20 },
    ],
    inboundBays: [
      { id: 'INB-1', label: 'Bay 1', yStart: 4, yEnd: 7 },
      { id: 'INB-2', label: 'Bay 2', yStart: 16, yEnd: 19 },
    ],
    packRows: [4, 9, 14, 19],
    outboundBays: [
      { id: 'DOCK-1', label: 'Express Air', carrier: 'DHL / Yamato Express', priority: 'EXPRESS', yStart: 4, yEnd: 6 },
      { id: 'DOCK-2', label: 'Standard Ground', carrier: 'Sagawa / FedEx Ground', priority: 'STANDARD', yStart: 10, yEnd: 13 },
      { id: 'DOCK-3', label: 'Regional Freight', carrier: 'Nippon LTL Freight', priority: 'FREIGHT', yStart: 17, yEnd: 19 },
    ],
    workerCount: { pickers: 7, amrs: 5 },
    centralDividerWall: true,
  },
  CROSS_DOCK: {
    pairs: [
      { leftX: 10, rightX: 11, zone: 'ZONE_C', aislePrefix: 'C1' },
      { leftX: 14, rightX: 15, zone: 'ZONE_B', aislePrefix: 'B1' },
      { leftX: 18, rightX: 19, zone: 'ZONE_B', aislePrefix: 'B2' },
      { leftX: 22, rightX: 23, zone: 'ZONE_A', aislePrefix: 'A1' },
      { leftX: 26, rightX: 27, zone: 'ZONE_A', aislePrefix: 'A2' },
    ],
    rowBands: [
      { yStart: 3, yEnd: 8 },
      { yStart: 15, yEnd: 20 },
    ],
    inboundBays: [
      { id: 'INB-1', label: 'Bay 1', yStart: 3, yEnd: 6 },
      { id: 'INB-2', label: 'Bay 2', yStart: 10, yEnd: 13 },
      { id: 'INB-3', label: 'Bay 3', yStart: 17, yEnd: 20 },
    ],
    packRows: [4, 9, 14, 19],
    outboundBays: [
      { id: 'DOCK-1', label: 'Express Air', carrier: 'DHL Express', priority: 'EXPRESS', yStart: 3, yEnd: 5 },
      { id: 'DOCK-2', label: 'Express Next', carrier: 'Yamato Express', priority: 'EXPRESS', yStart: 8, yEnd: 10 },
      { id: 'DOCK-3', label: 'Standard Ground', carrier: 'Sagawa Ground', priority: 'STANDARD', yStart: 13, yEnd: 15 },
      { id: 'DOCK-4', label: 'Regional Freight', carrier: 'Nippon LTL', priority: 'FREIGHT', yStart: 18, yEnd: 20 },
    ],
    workerCount: { pickers: 7, amrs: 5 },
  },
  MEGA_HUB: {
    pairs: [
      { leftX: 10, rightX: 11, zone: 'ZONE_C', aislePrefix: 'C1' },
      { leftX: 13, rightX: 14, zone: 'ZONE_C', aislePrefix: 'C2' },
      { leftX: 16, rightX: 17, zone: 'ZONE_B', aislePrefix: 'B1' },
      { leftX: 19, rightX: 20, zone: 'ZONE_B', aislePrefix: 'B2' },
      { leftX: 22, rightX: 23, zone: 'ZONE_A', aislePrefix: 'A1' },
      { leftX: 25, rightX: 26, zone: 'ZONE_A', aislePrefix: 'A2' },
    ],
    rowBands: [
      { yStart: 3, yEnd: 7 },
      { yStart: 9, yEnd: 13 },
      { yStart: 15, yEnd: 20 },
    ],
    inboundBays: [
      { id: 'INB-1', label: 'Bay 1', yStart: 3, yEnd: 6 },
      { id: 'INB-2', label: 'Bay 2', yStart: 10, yEnd: 13 },
      { id: 'INB-3', label: 'Bay 3', yStart: 17, yEnd: 20 },
    ],
    packRows: [3, 7, 11, 15, 19],
    outboundBays: [
      { id: 'DOCK-1', label: 'Express Air', carrier: 'DHL Express', priority: 'EXPRESS', yStart: 3, yEnd: 5 },
      { id: 'DOCK-2', label: 'Express Next', carrier: 'Yamato Express', priority: 'EXPRESS', yStart: 8, yEnd: 10 },
      { id: 'DOCK-3', label: 'Standard Ground', carrier: 'Sagawa Ground', priority: 'STANDARD', yStart: 13, yEnd: 15 },
      { id: 'DOCK-4', label: 'Regional Freight', carrier: 'Nippon LTL', priority: 'FREIGHT', yStart: 18, yEnd: 20 },
    ],
    workerCount: { pickers: 8, amrs: 6 },
  },
};

export function createSeededSkus(): SkuDefinition[] {
  return [
    // Zone A — Fast Movers (8 SKUs)
    { sku: 'SKU-A101', name: 'Wireless Noise-Canceling Earbuds', category: 'Electronics', abcClass: 'A', velocityWeight: 14, unitWeightKg: 0.3 },
    { sku: 'SKU-A102', name: 'USB-C 65W GaN Fast Charger', category: 'Electronics', abcClass: 'A', velocityWeight: 13, unitWeightKg: 0.25 },
    { sku: 'SKU-A103', name: 'Mechanical Keycap & Switch Kit', category: 'Electronics', abcClass: 'A', velocityWeight: 11, unitWeightKg: 0.45 },
    { sku: 'SKU-A104', name: 'Insulated Stainless Tumbler 500ml', category: 'Lifestyle', abcClass: 'A', velocityWeight: 12, unitWeightKg: 0.4 },
    { sku: 'SKU-A105', name: 'Smartwatch Magnetic Sport Band', category: 'Accessories', abcClass: 'A', velocityWeight: 10, unitWeightKg: 0.1 },
    { sku: 'SKU-A106', name: 'MagSafe Slim Power Bank 10k', category: 'Electronics', abcClass: 'A', velocityWeight: 11, unitWeightKg: 0.28 },
    { sku: 'SKU-A107', name: 'LED Desk Light Bar', category: 'Home Office', abcClass: 'A', velocityWeight: 9, unitWeightKg: 0.65 },
    { sku: 'SKU-A108', name: 'Ergonomic Wireless Vertical Mouse', category: 'Electronics', abcClass: 'A', velocityWeight: 10, unitWeightKg: 0.22 },

    // Zone B — Standard Velocity (8 SKUs)
    { sku: 'SKU-B201', name: 'Merino Crewneck Knit Sweater', category: 'Apparel', abcClass: 'B', velocityWeight: 6, unitWeightKg: 0.55 },
    { sku: 'SKU-B202', name: 'Canvas Commuter Tote Bag', category: 'Apparel', abcClass: 'B', velocityWeight: 5, unitWeightKg: 0.6 },
    { sku: 'SKU-B203', name: 'Ceramic Pour-Over Coffee Dripper', category: 'Home Goods', abcClass: 'B', velocityWeight: 5, unitWeightKg: 0.7 },
    { sku: 'SKU-B204', name: 'Linen Throw Pillow Cover Set', category: 'Home Goods', abcClass: 'B', velocityWeight: 4, unitWeightKg: 0.45 },
    { sku: 'SKU-B205', name: 'Waterproof Trail Running Socks', category: 'Apparel', abcClass: 'B', velocityWeight: 5, unitWeightKg: 0.18 },
    { sku: 'SKU-B206', name: 'Foldable Aluminum Laptop Stand', category: 'Home Office', abcClass: 'B', velocityWeight: 6, unitWeightKg: 0.5 },
    { sku: 'SKU-B207', name: 'Bamboo Desk Organizer Tray', category: 'Home Office', abcClass: 'B', velocityWeight: 4, unitWeightKg: 0.85 },
    { sku: 'SKU-B208', name: 'Travel Compression Packing Cubes', category: 'Accessories', abcClass: 'B', velocityWeight: 5, unitWeightKg: 0.35 },

    // Zone C — Bulk / Lot-Tracked Consumables (8 SKUs)
    { sku: 'SKU-C301', name: 'Specialty Roast Coffee Beans 1kg', category: 'Consumables', abcClass: 'C', velocityWeight: 3, unitWeightKg: 1.05 },
    { sku: 'SKU-C302', name: 'Organic Matcha Tin Ceremonial 200g', category: 'Consumables', abcClass: 'C', velocityWeight: 2, unitWeightKg: 0.3 },
    { sku: 'SKU-C303', name: 'Electrolyte Hydration Pack (30ct)', category: 'Consumables', abcClass: 'C', velocityWeight: 3, unitWeightKg: 0.5 },
    { sku: 'SKU-C304', name: 'HEPA Air Purifier Filter Twin-Pack', category: 'Bulk Home', abcClass: 'C', velocityWeight: 2, unitWeightKg: 1.4 },
    { sku: 'SKU-C305', name: 'Thermal Shipping Label Roll (1000)', category: 'Supplies', abcClass: 'C', velocityWeight: 2, unitWeightKg: 1.2 },
    { sku: 'SKU-C306', name: 'Weighted Recovery Blanket 7kg', category: 'Bulk Home', abcClass: 'C', velocityWeight: 1.5, unitWeightKg: 7.0 },
    { sku: 'SKU-C307', name: 'Collagen Peptide Refill Pouch', category: 'Consumables', abcClass: 'C', velocityWeight: 2.5, unitWeightKg: 0.6 },
    { sku: 'SKU-C308', name: 'Cast Iron Skillet 26cm Pre-Seasoned', category: 'Bulk Home', abcClass: 'C', velocityWeight: 1.5, unitWeightKg: 2.6 },
  ];
}

export function createDeterministicLots(
  binIndex: number,
  capacity: number,
  lowStock = false
): LotBatch[] {
  const factor1 = lowStock ? 0.16 : 0.45;
  const factor2 = lowStock ? 0.12 : 0.4;
  const lot1Qty = Math.max(2, Math.floor(capacity * factor1));
  const lot2Qty = Math.max(2, Math.floor(capacity * factor2));

  const expiryOffset = ((binIndex * 11) % 35) + 5;
  const receivedOffset = ((binIndex * 7) % 19) * 10;

  return [
    {
      lotId: `LOT-${binIndex + 1}A`,
      expiryDay: expiryOffset,
      receivedTick: receivedOffset,
      quantity: lot1Qty,
    },
    {
      lotId: `LOT-${binIndex + 1}B`,
      expiryDay: expiryOffset + 32,
      receivedTick: receivedOffset + 120,
      quantity: lot2Qty,
    },
  ];
}

export function getDriftedSkuForBinIndex(
  binIndex: number,
  skuList: SkuDefinition[]
): SkuDefinition {
  const skuIdx = (binIndex * 7) % skuList.length;
  return skuList[skuIdx];
}

function zoneForCoords(x: number): ZoneId {
  if (x <= 7) return 'INBOUND';
  if (x >= 8 && x <= 14) return 'ZONE_C';
  if (x >= 15 && x <= 20) return 'ZONE_B';
  if (x >= 21 && x <= 28) return 'ZONE_A';
  if (x >= 29 && x <= 32) return 'PACK';
  return 'OUTBOUND';
}

export interface WarehouseBlueprint {
  grid: GridCell[][];
  skuList: SkuDefinition[];
  skus: Record<string, SkuDefinition>;
  binList: RackBin[];
  bins: Record<string, RackBin>;
  packStations: PackStation[];
  inboundDocks: InboundDock[];
  outboundDocks: OutboundDock[];
  workers: Worker[];
}

export function buildWarehouseBlueprint(
  layoutId: LayoutId = 'CLASSIC',
  options?: { lowInitialStock?: boolean; seedRestockOpportunities?: boolean }
): WarehouseBlueprint {
  const spec = LAYOUT_SPECS[layoutId];
  const lowInitialStock = options?.lowInitialStock ?? false;
  const seedRestockOpportunities = options?.seedRestockOpportunities ?? false;

  const skuList = createSeededSkus();
  const skus: Record<string, SkuDefinition> = {};
  for (const s of skuList) {
    skus[s.sku] = s;
  }

  const grid: GridCell[][] = [];
  for (let y = 0; y < GRID_HEIGHT; y++) {
    const row: GridCell[] = [];
    for (let x = 0; x < GRID_WIDTH; x++) {
      // West & East Truck Yards
      if (x <= 3 || x >= 36) {
        row.push({
          x,
          y,
          type: 'TRUCK_YARD',
          zone: x <= 3 ? 'INBOUND' : 'OUTBOUND',
        });
        continue;
      }

      const isWarehouseWall =
        y === 0 || y === GRID_HEIGHT - 1 || x === 4 || x === 35;

      const isInteriorAisle = !isWarehouseWall && x >= 8 && x <= 29;

      row.push({
        x,
        y,
        type: isWarehouseWall ? 'WALL' : isInteriorAisle ? 'AISLE' : 'FLOOR',
        zone: zoneForCoords(x),
      });
    }
    grid.push(row);
  }

  // Inbound Receiving Docks (x: 4..5)
  const inboundDocks: InboundDock[] = spec.inboundBays.map((bay) => {
    for (let y = bay.yStart; y <= bay.yEnd; y++) {
      for (let x = 4; x <= 5; x++) {
        grid[y][x].type = 'INBOUND_DOCK';
        grid[y][x].zone = 'INBOUND';
        grid[y][x].dockId = bay.id;
      }
    }
    return {
      id: bay.id,
      label: bay.label,
      x: 4,
      yStart: bay.yStart,
      yEnd: bay.yEnd,
      trucksReceived: 0,
      unitsReceived: 0,
    };
  });

  // Putaway Staging (x: 6..7, y: 3..20)
  for (let y = 3; y <= 20; y++) {
    for (let x = 6; x <= 7; x++) {
      grid[y][x].type = 'PUTAWAY';
      grid[y][x].zone = 'INBOUND';
    }
  }

  // Split-Wing central structural divider wall along y = 11..12, x = 10..27
  // with bridge passes at x = 12..13 and x = 24..25
  if (spec.centralDividerWall) {
    for (let y = 11; y <= 12; y++) {
      for (let x = 10; x <= 27; x++) {
        if (x === 12 || x === 13 || x === 24 || x === 25) continue;
        grid[y][x].type = 'WALL';
      }
    }
  }

  // Storage Racks
  const binList: RackBin[] = [];
  const bins: Record<string, RackBin> = {};
  let binSeq = 0;

  for (const colPair of spec.pairs) {
    for (const band of spec.rowBands) {
      for (let y = band.yStart; y <= band.yEnd; y++) {
        const sides = [
          { x: colPair.leftX, accessX: colPair.leftX - 1, sideLabel: 'L' },
          { x: colPair.rightX, accessX: colPair.rightX + 1, sideLabel: 'R' },
        ];

        for (const side of sides) {
          const assignedSku = getDriftedSkuForBinIndex(binSeq, skuList);
          const binId = `BIN-${colPair.aislePrefix}-${side.sideLabel}${String(y).padStart(2, '0')}`;
          const code = `${colPair.aislePrefix}-${side.sideLabel}${String(y).padStart(2, '0')}`;
          const capacity =
            assignedSku.abcClass === 'C'
              ? 36
              : assignedSku.abcClass === 'B'
                ? 42
                : 48;

          const seedVeryLow =
            seedRestockOpportunities && binSeq % 19 === 4;
          const lots = createDeterministicLots(
            binSeq,
            capacity,
            lowInitialStock || seedVeryLow
          );
          if (seedVeryLow && lots.length > 0) {
            lots[0].quantity = 2;
            if (lots[1]) lots[1].quantity = 1;
          }
          const totalQty = lots.reduce((sum, l) => sum + l.quantity, 0);

          const bin: RackBin = {
            id: binId,
            code,
            x: side.x,
            y,
            accessPoint: { x: side.accessX, y },
            zone: colPair.zone,
            sku: assignedSku.sku,
            capacity,
            lots,
            totalQty,
            needsRestock: seedVeryLow,
          };

          binList.push(bin);
          bins[bin.id] = bin;

          grid[y][side.x].type = 'RACK';
          grid[y][side.x].zone = colPair.zone;
          grid[y][side.x].rackId = bin.id;

          binSeq += 1;
        }
      }
    }
  }

  // Pack Stations at x = 30..31, accessPoint = { x: 29, y }
  const packStations: PackStation[] = spec.packRows.map((y, idx) => {
    const id = `PACK-${idx + 1}`;
    grid[y][30].type = 'PACK_STATION';
    grid[y][30].zone = 'PACK';
    grid[y][30].packStationId = id;
    grid[y][31].type = 'PACK_STATION';
    grid[y][31].zone = 'PACK';
    grid[y][31].packStationId = id;

    return {
      id,
      label: `Pack ${idx + 1}`,
      x: 30,
      y,
      width: 2,
      accessPoint: { x: 29, y },
      queueOrderIds: [],
      packTimerSec: 0,
      packDurationSec: 2.6,
      ordersPacked: 0,
      jammed: false,
    };
  });

  // Outbound Carrier Docks at x = 34..35
  const outboundDocks: OutboundDock[] = spec.outboundBays.map((bay) => {
    for (let y = bay.yStart; y <= bay.yEnd; y++) {
      for (let x = 34; x <= 35; x++) {
        grid[y][x].type = 'OUTBOUND_DOCK';
        grid[y][x].zone = 'OUTBOUND';
        grid[y][x].dockId = bay.id;
      }
    }
    return {
      id: bay.id,
      label: bay.label,
      carrier: bay.carrier,
      priority: bay.priority,
      x: 34,
      yStart: bay.yStart,
      yEnd: bay.yEnd,
      shippedCount: 0,
      stagedOrderIds: [],
      stagingCapacity: 5,
      delayed: false,
    };
  });

  // Mixed Fleet positioned cleanly along walkable corridor x = 28..29
  const zones: StorageZone[] = ['ZONE_A', 'ZONE_B', 'ZONE_C'];
  const workers: Worker[] = [];
  const pickerRows = [3, 5, 7, 13, 15, 17, 19, 21];
  for (let i = 0; i < spec.workerCount.pickers; i++) {
    const y = pickerRows[i % pickerRows.length];
    const id = `PK-${String(i + 1).padStart(2, '0')}`;
    workers.push({
      id,
      label: `Picker ${String(i + 1).padStart(2, '0')}`,
      kind: 'PICKER',
      assignedZone: zones[i % zones.length],
      x: 28,
      y,
      homePoint: { x: 28, y },
      speedCellsPerSec: 3.4,
      state: 'IDLE',
      path: [],
      pathIndex: 0,
      pickQueue: [],
      activeOrderIds: [],
      dwellTimerSec: 0,
      currentOrderTravelCells: 0,
      totalDistanceCells: 0,
      unitsPicked: 0,
      busySec: 0,
    });
  }

  const amrRows = [6, 10, 12, 16, 18, 20];
  for (let i = 0; i < spec.workerCount.amrs; i++) {
    const y = amrRows[i % amrRows.length];
    const id = `AMR-${String(i + 1).padStart(2, '0')}`;
    workers.push({
      id,
      label: id,
      kind: 'AMR',
      assignedZone: zones[i % zones.length],
      x: 29,
      y,
      homePoint: { x: 29, y },
      speedCellsPerSec: 4.8,
      state: 'IDLE',
      path: [],
      pathIndex: 0,
      pickQueue: [],
      activeOrderIds: [],
      dwellTimerSec: 0,
      currentOrderTravelCells: 0,
      totalDistanceCells: 0,
      unitsPicked: 0,
      busySec: 0,
    });
  }

  return {
    grid,
    skuList,
    skus,
    binList,
    bins,
    packStations,
    inboundDocks,
    outboundDocks,
    workers,
  };
}
