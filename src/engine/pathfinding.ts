import type { GridCell, PickStop, Point, RoutingAlgorithm } from './types';

const DIRS: Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function isWalkable(grid: GridCell[][], x: number, y: number): boolean {
  if (y < 0 || y >= grid.length) return false;
  const row = grid[y];
  if (x < 0 || x >= row.length) return false;
  const cellType = row[x].type;
  return cellType === 'FLOOR' || cellType === 'AISLE' || cellType === 'PUTAWAY';
}

function manhattan(a: Point, b: Point): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function findPath(
  grid: GridCell[][],
  start: Point,
  goal: Point,
  congestionWeights?: number[][]
): Point[] {
  const height = grid.length;
  const width = height > 0 ? grid[0].length : 0;

  const sx = Math.round(start.x);
  const sy = Math.round(start.y);
  const gx = Math.round(goal.x);
  const gy = Math.round(goal.y);

  if (!isWalkable(grid, sx, sy) || !isWalkable(grid, gx, gy)) {
    return [];
  }

  if (sx === gx && sy === gy) {
    return [{ x: sx, y: sy }];
  }

  const totalCells = width * height;
  const gScore = new Float64Array(totalCells).fill(Infinity);
  const fScore = new Float64Array(totalCells).fill(Infinity);
  const cameFrom = new Int32Array(totalCells).fill(-1);
  const closed = new Uint8Array(totalCells);
  const inOpen = new Uint8Array(totalCells);

  const key = (x: number, y: number) => y * width + x;
  const startIdx = key(sx, sy);
  const goalIdx = key(gx, gy);

  gScore[startIdx] = 0;
  fScore[startIdx] = manhattan({ x: sx, y: sy }, { x: gx, y: gy });

  const open: number[] = [startIdx];
  inOpen[startIdx] = 1;

  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }

    const current = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[current] = 0;

    if (current === goalIdx) {
      const path: Point[] = [];
      let curr = current;
      while (curr !== -1) {
        const cx = curr % width;
        const cy = Math.floor(curr / width);
        path.push({ x: cx, y: cy });
        curr = cameFrom[curr];
      }
      path.reverse();
      return path;
    }

    closed[current] = 1;
    const cx = current % width;
    const cy = Math.floor(current / width);

    for (const dir of DIRS) {
      const nx = cx + dir.x;
      const ny = cy + dir.y;
      if (!isWalkable(grid, nx, ny)) continue;

      const neighborIdx = key(nx, ny);
      if (closed[neighborIdx]) continue;

      const congestionPenalty = congestionWeights
        ? (congestionWeights[ny]?.[nx] ?? 0) * 0.5
        : 0;
      const tentativeG = gScore[current] + 1 + congestionPenalty;

      if (tentativeG < gScore[neighborIdx]) {
        cameFrom[neighborIdx] = current;
        gScore[neighborIdx] = tentativeG;
        fScore[neighborIdx] = tentativeG + manhattan({ x: nx, y: ny }, { x: gx, y: gy });
        if (!inOpen[neighborIdx]) {
          open.push(neighborIdx);
          inOpen[neighborIdx] = 1;
        }
      }
    }
  }

  return [];
}

function stitchSegments(segments: Point[][]): Point[] {
  const combined: Point[] = [];
  for (const seg of segments) {
    if (seg.length === 0) return [];
    for (let i = 0; i < seg.length; i++) {
      if (combined.length > 0 && i === 0) {
        const prev = combined[combined.length - 1];
        if (prev.x === seg[0].x && prev.y === seg[0].y) {
          continue;
        }
      }
      combined.push(seg[i]);
    }
  }
  return combined;
}

export function findRoute(
  grid: GridCell[][],
  start: Point,
  goal: Point,
  algorithm: RoutingAlgorithm,
  congestionWeights?: number[][]
): Point[] {
  const sx = Math.round(start.x);
  const sy = Math.round(start.y);
  const gx = Math.round(goal.x);
  const gy = Math.round(goal.y);

  if (algorithm === 'ASTAR') {
    return findPath(grid, { x: sx, y: sy }, { x: gx, y: gy });
  }

  if (algorithm === 'CONGESTION_ASTAR') {
    const scaled = congestionWeights
      ? congestionWeights.map((row) => row.map((v) => v * 4.8))
      : undefined;
    return findPath(grid, { x: sx, y: sy }, { x: gx, y: gy }, scaled);
  }

  // 'SSHAPE': classic warehouse aisle-end traversal
  if (sx === gx) {
    return findPath(grid, { x: sx, y: sy }, { x: gx, y: gy });
  }

  const crossY = sy <= Math.floor(grid.length / 2) ? 2 : grid.length - 3;
  const wp1: Point = { x: sx, y: crossY };
  const wp2: Point = { x: gx, y: crossY };

  if (isWalkable(grid, wp1.x, wp1.y) && isWalkable(grid, wp2.x, wp2.y)) {
    const seg1 = findPath(grid, { x: sx, y: sy }, wp1);
    const seg2 = findPath(grid, wp1, wp2);
    const seg3 = findPath(grid, wp2, { x: gx, y: gy });
    const stitched = stitchSegments([seg1, seg2, seg3]);
    if (stitched.length > 0) {
      return stitched;
    }
  }

  return findPath(grid, { x: sx, y: sy }, { x: gx, y: gy });
}

export function orderStopsForRouting(
  stops: PickStop[],
  start: Point,
  algorithm: RoutingAlgorithm
): PickStop[] {
  if (stops.length <= 1) return [...stops];

  if (algorithm === 'SSHAPE') {
    // Group by aisle accessPoint.x descending (from Pack side toward West),
    // alternating ascending/descending y per consecutive aisle for S-shape snake traversal.
    const byAisle = new Map<number, PickStop[]>();
    for (const stop of stops) {
      const list = byAisle.get(stop.accessPoint.x) ?? [];
      list.push(stop);
      byAisle.set(stop.accessPoint.x, list);
    }
    const aisleXs = Array.from(byAisle.keys()).sort((a, b) => b - a);
    const ordered: PickStop[] = [];
    aisleXs.forEach((ax, idx) => {
      const group = byAisle.get(ax) ?? [];
      group.sort((a, b) =>
        idx % 2 === 0
          ? a.accessPoint.y - b.accessPoint.y
          : b.accessPoint.y - a.accessPoint.y
      );
      ordered.push(...group);
    });
    return ordered;
  }

  // Greedy nearest-neighbor for A* and Congestion-Aware A*
  const remaining = [...stops];
  const ordered: PickStop[] = [];
  let cursor = { x: Math.round(start.x), y: Math.round(start.y) };

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = manhattan(cursor, remaining[i].accessPoint);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [next] = remaining.splice(bestIdx, 1);
    ordered.push(next);
    cursor = next.accessPoint;
  }

  return ordered;
}
