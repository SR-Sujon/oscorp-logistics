import { describe, expect, it } from 'vitest';
import { buildWarehouseBlueprint } from '../engine/layout';
import { findPath, isWalkable } from '../engine/pathfinding';

describe('pathfinding', () => {
  it('routes around racks without traversing non-walkable cells', () => {
    const bp = buildWarehouseBlueprint();
    const start = { x: 25, y: 5 };
    const goal = { x: 5, y: 5 };

    const path = findPath(bp.grid, start, goal);
    expect(path.length).toBeGreaterThan(10);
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
    const bp = buildWarehouseBlueprint();
    // Cell (6, 5) is a RACK
    expect(findPath(bp.grid, { x: 25, y: 5 }, { x: 6, y: 5 })).toEqual([]);

    // Surround (5, 5) with BLOCKED cells
    bp.grid[4][5].type = 'BLOCKED';
    bp.grid[6][5].type = 'BLOCKED';
    bp.grid[5][4].type = 'BLOCKED';
    expect(findPath(bp.grid, { x: 25, y: 5 }, { x: 5, y: 5 })).toEqual([]);
  });

  it('prefers lower-congestion path when congestion weights penalize a corridor', () => {
    const bp = buildWarehouseBlueprint();
    const start = { x: 25, y: 3 };
    const goal = { x: 21, y: 3 };

    const weights = Array.from({ length: bp.grid.length }, () =>
      Array<number>(bp.grid[0].length).fill(0)
    );
    // Heavily penalize the upper cross-aisle y=1..2
    for (let x = 20; x <= 25; x++) {
      weights[1][x] = 50;
      weights[2][x] = 50;
    }

    const weightedPath = findPath(bp.grid, start, goal, weights);
    expect(weightedPath.length).toBeGreaterThan(0);
    const usedUpperAisle = weightedPath.some((p) => p.y <= 2);
    expect(usedUpperAisle).toBe(false);
  });
});
