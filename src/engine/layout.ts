import type {
  GridCell,
  LotBatch,
  OutboundDock,
  PackStation,
  RackBin,
  SkuDefinition,
  StorageZone,
  Worker,
  ZoneId,
} from './types';

export const GRID_WIDTH = 32;
export const GRID_HEIGHT = 20;

const RACK_COLUMN_PAIRS: Array<{
  leftX: number;
  rightX: number;
  zone: StorageZone;
  aislePrefix: string;
}> = [
  { leftX: 6, rightX: 7, zone: 'ZONE_C', aislePrefix: 'C1' },
  { leftX: 10, rightX: 11, zone: 'ZONE_B', aislePrefix: 'B1' },
  { leftX: 14, rightX: 15, zone: 'ZONE_B', aislePrefix: 'B2' },
  { leftX: 18, rightX: 19, zone: 'ZONE_A', aislePrefix: 'A1' },
  { leftX: 22, rightX: 23, zone: 'ZONE_A', aislePrefix: 'A2' },
];

const RACK_ROW_BANDS = [
  { yStart: 3, yEnd: 8 },
  { yStart: 11, yEnd: 16 },
];

const VERTICAL_AISLE_XS = new Set([4, 5, 8, 9, 12, 13, 16, 17, 20, 21, 24, 25]);
const HORIZONTAL_AISLE_YS = new Set([1, 2, 9, 10, 17, 18]);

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
  capacity: number
): LotBatch[] {
  const lot1Qty = Math.floor(capacity * 0.45);
  const lot2Qty = Math.floor(capacity * 0.4);

  // Vary receivedTick and expiryDay independently across bins of the same SKU
  // so FIFO, FEFO, and NEAREST choose meaningfully different bins.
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
  // Rotate across all 24 SKUs in a deterministic strided pattern (stride 7, coprime to 24)
  // so every SKU gets 5 bins spread across Zones A, B, and C (realistic slotting drift).
  const skuIdx = (binIndex * 7) % skuList.length;
  return skuList[skuIdx];
}

function zoneForCoords(x: number, y: number): ZoneId {
  if (x <= 3) return 'INBOUND';
  if (x >= 4 && x <= 8) return 'ZONE_C';
  if (x >= 9 && x <= 16) return 'ZONE_B';
  if (x >= 17 && x <= 24) return 'ZONE_A';
  if (x >= 25 && x <= 27) return 'PACK';
  void y;
  return 'OUTBOUND';
}

export interface WarehouseBlueprint {
  grid: GridCell[][];
  skuList: SkuDefinition[];
  skus: Record<string, SkuDefinition>;
  binList: RackBin[];
  bins: Record<string, RackBin>;
  packStations: PackStation[];
  outboundDocks: OutboundDock[];
  workers: Worker[];
}

export function buildWarehouseBlueprint(): WarehouseBlueprint {
  const skuList = createSeededSkus();
  const skus: Record<string, SkuDefinition> = {};
  for (const s of skuList) {
    skus[s.sku] = s;
  }

  const grid: GridCell[][] = [];
  for (let y = 0; y < GRID_HEIGHT; y++) {
    const row: GridCell[] = [];
    for (let x = 0; x < GRID_WIDTH; x++) {
      const isPerimeterWall =
        y === 0 ||
        y === GRID_HEIGHT - 1 ||
        x === 0 ||
        x === GRID_WIDTH - 1;

      const isAisle =
        !isPerimeterWall &&
        x >= 4 &&
        x <= 25 &&
        (VERTICAL_AISLE_XS.has(x) || HORIZONTAL_AISLE_YS.has(y));

      row.push({
        x,
        y,
        type: isPerimeterWall ? 'WALL' : isAisle ? 'AISLE' : 'FLOOR',
        zone: zoneForCoords(x, y),
      });
    }
    grid.push(row);
  }

  // Inbound Docks (x: 0..1, y: 4..7 and y: 12..15)
  for (const yRange of [
    [4, 7],
    [12, 15],
  ]) {
    for (let y = yRange[0]; y <= yRange[1]; y++) {
      for (let x = 0; x <= 1; x++) {
        grid[y][x].type = 'INBOUND_DOCK';
        grid[y][x].zone = 'INBOUND';
        grid[y][x].dockId = y <= 7 ? 'INB-1' : 'INB-2';
      }
    }
  }

  // Putaway Staging (x: 2..3, y: 4..15)
  for (let y = 4; y <= 15; y++) {
    for (let x = 2; x <= 3; x++) {
      grid[y][x].type = 'PUTAWAY';
      grid[y][x].zone = 'INBOUND';
    }
  }

  // Storage Racks (120 bins) with realistic initial slotting drift
  const binList: RackBin[] = [];
  const bins: Record<string, RackBin> = {};
  let binSeq = 0;

  for (const colPair of RACK_COLUMN_PAIRS) {
    for (const band of RACK_ROW_BANDS) {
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

          const lots = createDeterministicLots(binSeq, capacity);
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

  // 4 Pack Stations at x = 26..27, rows y = 4, 8, 12, 16
  const packStationRows = [4, 8, 12, 16];
  const packStations: PackStation[] = packStationRows.map((y, idx) => {
    const id = `PACK-${idx + 1}`;
    grid[y][26].type = 'PACK_STATION';
    grid[y][26].zone = 'PACK';
    grid[y][26].packStationId = id;
    grid[y][27].type = 'PACK_STATION';
    grid[y][27].zone = 'PACK';
    grid[y][27].packStationId = id;

    return {
      id,
      label: `Pack ${idx + 1}`,
      x: 26,
      y,
      width: 2,
      accessPoint: { x: 25, y },
      queueOrderIds: [],
      packTimerSec: 0,
      packDurationSec: 2.6,
      ordersPacked: 0,
    };
  });

  // 3 Outbound Carrier Docks at x = 30..31
  const outboundDocks: OutboundDock[] = [
    {
      id: 'DOCK-1',
      label: 'Express Air',
      carrier: 'DHL / Yamato Express',
      priority: 'EXPRESS',
      x: 30,
      yStart: 4,
      yEnd: 6,
      shippedCount: 0,
      stagedOrderIds: [],
      stagingCapacity: 5,
      delayed: false,
    },
    {
      id: 'DOCK-2',
      label: 'Standard Ground',
      carrier: 'Sagawa / FedEx Ground',
      priority: 'STANDARD',
      x: 30,
      yStart: 9,
      yEnd: 11,
      shippedCount: 0,
      stagedOrderIds: [],
      stagingCapacity: 5,
      delayed: false,
    },
    {
      id: 'DOCK-3',
      label: 'Regional Freight',
      carrier: 'Nippon LTL Freight',
      priority: 'FREIGHT',
      x: 30,
      yStart: 14,
      yEnd: 16,
      shippedCount: 0,
      stagedOrderIds: [],
      stagingCapacity: 5,
      delayed: false,
    },
  ];

  for (const dock of outboundDocks) {
    for (let y = dock.yStart; y <= dock.yEnd; y++) {
      for (let x = 30; x <= 31; x++) {
        grid[y][x].type = 'OUTBOUND_DOCK';
        grid[y][x].zone = 'OUTBOUND';
        grid[y][x].dockId = dock.id;
      }
    }
  }

  // 10 Workers (6 Human Pickers, 4 AMRs) with zone affinities for Zone Picking
  const workerSeeds: Array<{
    id: string;
    label: string;
    kind: 'PICKER' | 'AMR';
    assignedZone: StorageZone;
    x: number;
    y: number;
  }> = [
    { id: 'PK-01', label: 'Picker 01', kind: 'PICKER', assignedZone: 'ZONE_A', x: 25, y: 3 },
    { id: 'PK-02', label: 'Picker 02', kind: 'PICKER', assignedZone: 'ZONE_A', x: 25, y: 5 },
    { id: 'PK-03', label: 'Picker 03', kind: 'PICKER', assignedZone: 'ZONE_B', x: 25, y: 7 },
    { id: 'PK-04', label: 'Picker 04', kind: 'PICKER', assignedZone: 'ZONE_B', x: 25, y: 11 },
    { id: 'PK-05', label: 'Picker 05', kind: 'PICKER', assignedZone: 'ZONE_C', x: 25, y: 13 },
    { id: 'PK-06', label: 'Picker 06', kind: 'PICKER', assignedZone: 'ZONE_C', x: 25, y: 15 },
    { id: 'AMR-01', label: 'AMR-01', kind: 'AMR', assignedZone: 'ZONE_A', x: 24, y: 6 },
    { id: 'AMR-02', label: 'AMR-02', kind: 'AMR', assignedZone: 'ZONE_A', x: 24, y: 9 },
    { id: 'AMR-03', label: 'AMR-03', kind: 'AMR', assignedZone: 'ZONE_B', x: 24, y: 10 },
    { id: 'AMR-04', label: 'AMR-04', kind: 'AMR', assignedZone: 'ZONE_C', x: 24, y: 14 },
  ];

  const workers: Worker[] = workerSeeds.map((w) => ({
    id: w.id,
    label: w.label,
    kind: w.kind,
    assignedZone: w.assignedZone,
    x: w.x,
    y: w.y,
    homePoint: { x: w.x, y: w.y },
    speedCellsPerSec: w.kind === 'AMR' ? 4.5 : 3.2,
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
  }));

  return {
    grid,
    skuList,
    skus,
    binList,
    bins,
    packStations,
    outboundDocks,
    workers,
  };
}
