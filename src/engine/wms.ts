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

function getPackCorridorCenter(state: SimulationState): Point {
  if (state.packStations.length === 0) {
    return { x: 35, y: 14 };
  }
  let sumX = 0;
  let sumY = 0;
  for (const ps of state.packStations) {
    sumX += ps.accessPoint.x;
    sumY += ps.accessPoint.y;
  }
  return {
    x: Math.round(sumX / state.packStations.length),
    y: Math.round(sumY / state.packStations.length),
  };
}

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

  if (state.manualOperations) {
    if (bin.totalQty <= Math.max(4, Math.ceil(bin.capacity * 0.18))) {
      bin.needsRestock = true;
    }
  } else if (
    !state.disableAutoReplenish &&
    bin.totalQty < Math.ceil(bin.capacity * 0.2)
  ) {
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
  const packCenter = getPackCorridorCenter(state);
  let weightedSum = 0;
  let totalWeight = 0;

  for (const bin of state.binList) {
    const skuDef = state.skus[bin.sku];
    const weight = skuDef ? skuDef.velocityWeight : 1;
    const distCells =
      Math.abs(bin.accessPoint.x - packCenter.x) +
      Math.abs(bin.accessPoint.y - packCenter.y);
    weightedSum += distCells * METERS_PER_CELL * weight;
    totalWeight += weight;
  }

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

export function optimizeAbcSlotting(state: SimulationState): ReslotReport {
  const beforeAvgDistM = computeVelocityWeightedAvgDistM(state);
  const packCenter = getPackCorridorCenter(state);

  const sortedBins = [...state.binList].sort((a, b) => {
    const da =
      Math.abs(a.accessPoint.x - packCenter.x) +
      Math.abs(a.accessPoint.y - packCenter.y);
    const db =
      Math.abs(b.accessPoint.x - packCenter.x) +
      Math.abs(b.accessPoint.y - packCenter.y);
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

  const totalBins = sortedBins.length;
  const tier1End = Math.floor(totalBins / 3);
  const tier2End = Math.floor((totalBins * 2) / 3);

  let movedBins = 0;
  sortedBins.forEach((bin, idx) => {
    const tier: 'A' | 'B' | 'C' =
      idx < tier1End ? 'A' : idx < tier2End ? 'B' : 'C';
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
