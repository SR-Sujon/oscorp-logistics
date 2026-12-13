import { createDeterministicLots, getDriftedSkuForBinIndex } from './layout';
import type {
  AllocationStrategy,
  Point,
  RackBin,
  ReslotReport,
  SimulationState,
  SkuDefinition,
} from './types';

const METERS_PER_CELL = 2.0;
const PACK_CENTER: Point = { x: 25, y: 10 };

export function findBestBinForSku(
  state: SimulationState,
  sku: string,
  fromPoint: Point,
  minQtyNeeded: number,
  strategy: AllocationStrategy = state.wms.allocationStrategy
): RackBin | undefined {
  let candidates = state.binList.filter(
    (b) => b.sku === sku && b.totalQty >= minQtyNeeded
  );
  if (candidates.length === 0) {
    candidates = state.binList.filter((b) => b.sku === sku && b.totalQty > 0);
  }
  if (candidates.length === 0) return undefined;

  let best = candidates[0];
  let bestScore = Infinity;

  for (const bin of candidates) {
    const dist =
      Math.abs(bin.accessPoint.x - fromPoint.x) +
      Math.abs(bin.accessPoint.y - fromPoint.y);

    let score = dist;
    if (strategy === 'FIFO') {
      const oldestReceived = bin.lots.reduce(
        (minTick, lot) => Math.min(minTick, lot.receivedTick),
        Infinity
      );
      score = oldestReceived * 1000 + dist;
    } else if (strategy === 'FEFO') {
      const soonestExpiry = bin.lots.reduce(
        (minExp, lot) => Math.min(minExp, lot.expiryDay),
        Infinity
      );
      score = soonestExpiry * 1000 + dist;
    } else {
      // NEAREST
      score = dist;
    }

    if (score < bestScore) {
      bestScore = score;
      best = bin;
    }
  }

  return best;
}

export function deductFromBin(
  state: SimulationState,
  bin: RackBin,
  qtyRequested: number,
  strategy: AllocationStrategy = state.wms.allocationStrategy
): { picked: number; lotId?: string; expiryDay?: number } {
  if (bin.lots.length === 0 || qtyRequested <= 0) {
    return { picked: 0 };
  }

  // Order lots according to allocation strategy before deducting
  if (strategy === 'FEFO') {
    bin.lots.sort((a, b) => a.expiryDay - b.expiryDay);
  } else {
    bin.lots.sort((a, b) => a.receivedTick - b.receivedTick);
  }

  let remaining = qtyRequested;
  let picked = 0;
  let firstLotId: string | undefined;
  let firstExpiryDay: number | undefined;

  while (remaining > 0 && bin.lots.length > 0) {
    const lot = bin.lots[0];
    if (!firstLotId) {
      firstLotId = lot.lotId;
      firstExpiryDay = lot.expiryDay;
    }
    const take = Math.min(lot.quantity, remaining);
    lot.quantity -= take;
    remaining -= take;
    picked += take;
    if (lot.quantity <= 0) {
      bin.lots.shift();
    }
  }

  bin.totalQty = bin.lots.reduce((sum, l) => sum + l.quantity, 0);

  // Quietly replenish below 20% capacity so long simulation runs stay healthy
  if (bin.totalQty < Math.ceil(bin.capacity * 0.2)) {
    const refillQty = bin.capacity - bin.totalQty;
    bin.lots.push({
      lotId: `LOT-R${state.tick}-${bin.code}`,
      expiryDay: 45 + (state.tick % 30),
      receivedTick: state.tick + 1000,
      quantity: refillQty,
    });
    bin.totalQty += refillQty;
  }

  return { picked, lotId: firstLotId, expiryDay: firstExpiryDay };
}

export function computeVelocityWeightedAvgDistM(state: SimulationState): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const bin of state.binList) {
    const skuDef = state.skus[bin.sku];
    const weight = skuDef ? skuDef.velocityWeight : 1;
    const distCells =
      Math.abs(bin.accessPoint.x - PACK_CENTER.x) +
      Math.abs(bin.accessPoint.y - PACK_CENTER.y);
    weightedSum += distCells * METERS_PER_CELL * weight;
    totalWeight += weight;
  }

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

export function optimizeAbcSlotting(state: SimulationState): ReslotReport {
  const beforeAvgDistM = computeVelocityWeightedAvgDistM(state);

  // Sort all 120 bins by proximity to the pack corridor
  const sortedBins = [...state.binList].sort((a, b) => {
    const da =
      Math.abs(a.accessPoint.x - PACK_CENTER.x) +
      Math.abs(a.accessPoint.y - PACK_CENTER.y);
    const db =
      Math.abs(b.accessPoint.x - PACK_CENTER.x) +
      Math.abs(b.accessPoint.y - PACK_CENTER.y);
    if (da !== db) return da - db;
    return a.code.localeCompare(b.code);
  });

  const classPools: Record<'A' | 'B' | 'C', SkuDefinition[]> = {
    A: state.skuList
      .filter((s) => s.abcClass === 'A')
      .sort((a, b) => b.velocityWeight - a.velocityWeight),
    B: state.skuList
      .filter((s) => s.abcClass === 'B')
      .sort((a, b) => b.velocityWeight - a.velocityWeight),
    C: state.skuList
      .filter((s) => s.abcClass === 'C')
      .sort((a, b) => b.velocityWeight - a.velocityWeight),
  };

  let movedBins = 0;
  sortedBins.forEach((bin, idx) => {
    const tier: 'A' | 'B' | 'C' = idx < 40 ? 'A' : idx < 80 ? 'B' : 'C';
    const tierPool = classPools[tier];
    const targetSku = tierPool[idx % tierPool.length];
    if (bin.sku !== targetSku.sku) {
      movedBins += 1;
      bin.sku = targetSku.sku;
      bin.capacity = tier === 'C' ? 36 : tier === 'B' ? 42 : 48;
      bin.lots = createDeterministicLots(idx, bin.capacity);
      bin.totalQty = bin.lots.reduce((sum, l) => sum + l.quantity, 0);
    }
  });

  const afterAvgDistM = computeVelocityWeightedAvgDistM(state);
  const estimatedSavingsPct =
    beforeAvgDistM > 0
      ? Math.max(
          0,
          Math.round(((beforeAvgDistM - afterAvgDistM) / beforeAvgDistM) * 100)
        )
      : 0;

  const report: ReslotReport = {
    movedBins,
    beforeAvgDistM: Number(beforeAvgDistM.toFixed(1)),
    afterAvgDistM: Number(afterAvgDistM.toFixed(1)),
    estimatedSavingsPct,
    executedAtSec: state.simSeconds,
  };

  state.isReslotted = true;
  state.reslotReport = report;
  return report;
}

export function simulateSlottingDrift(state: SimulationState): void {
  state.binList.forEach((bin, idx) => {
    const driftedSku = getDriftedSkuForBinIndex(idx, state.skuList);
    bin.sku = driftedSku.sku;
    bin.capacity =
      driftedSku.abcClass === 'C'
        ? 36
        : driftedSku.abcClass === 'B'
          ? 42
          : 48;
    bin.lots = createDeterministicLots(idx, bin.capacity);
    bin.totalQty = bin.lots.reduce((sum, l) => sum + l.quantity, 0);
  });
  state.isReslotted = false;
  state.reslotReport = null;
}
