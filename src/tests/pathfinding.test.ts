import { describe, expect, it } from 'vitest';
import { buildWarehouseBlueprint } from '../engine/layout';
import { findPath, isWalkable } from '../engine/pathfinding';

describe('pathfinding', () => {
  it('routes around racks without traversing non-walkable cells', () => {
    const bp = buildWarehouseBlueprint('CLASSIC');
    const start = { x: 28, y: 5 };
    const goal = { x: 9, y: 5 };

    const path = findPath(bp.grid, start, goal);
    expect(path.length).toBeGreaterThan(15);
    expect(path[0]).toEqual(start);
    expect(path[path.length - 1]).toEqual(goal);

    for (let i = 0; i < path.length; i++) {
      const pt = path[i];
      expect(isWalkable(bp.grid, pt.x, pt.y)).toBe(true);
      expect(bp.grid[pt.y][pt.x].type).not.toBe('RACK');
      expect(bp.grid[pt.y][pt.x].type).not.toBe('BLOCKED');

      if (i > 0) {
        const prev = path[i - 1];
        const stepDist = Math.abs(pt.x - prev.x) + Math.abs(pt.y - prev.y);
        expect(stepDist).toBe(1);
      }
    }
  });

  it('returns empty path when goal is blocked or unwalkable', () => {
    const bp = buildWarehouseBlueprint('CLASSIC');
    // Cell (10, 5) is a RACK on CLASSIC 40x24
    expect(findPath(bp.grid, { x: 28, y: 5 }, { x: 10, y: 5 })).toEqual([]);

    // Surround (9, 5) with BLOCKED cells (since (10, 5) is already RACK)
    bp.grid[4][9].type = 'BLOCKED';
    bp.grid[6][9].type = 'BLOCKED';
    bp.grid[5][8].type = 'BLOCKED';
    expect(findPath(bp.grid, { x: 28, y: 5 }, { x: 9, y: 5 })).toEqual([]);
  });

  it('prefers lower-congestion path when congestion weights penalize a corridor', () => {
    const bp = buildWarehouseBlueprint('CLASSIC');
    const start = { x: 28, y: 3 };
    const goal = { x: 24, y: 3 };

    const weights = Array.from({ length: bp.grid.length }, () =>
      Array<number>(bp.grid[0].length).fill(0)
    );
    // Heavily penalize the upper cross-aisle y=1..2
    for (let x = 23; x <= 29; x++) {
      weights[1][x] = 50;
      weights[2][x] = 50;
    }

    const weightedPath = findPath(bp.grid, start, goal, weights);
    expect(weightedPath.length).toBeGreaterThan(0);
    const usedUpperAisle = weightedPath.some((p) => p.y <= 2);
    expect(usedUpperAisle).toBe(false);
  });
});
