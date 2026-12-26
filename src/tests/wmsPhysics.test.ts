import { describe, expect, it } from 'vitest';
import {
  createInitialSimulation,
  runDispatchSupplyTruck,
  stepSimulation,
} from '../engine/simulation';
import type { LayoutId } from '../engine/types';

const ALL_LAYOUTS: LayoutId[] = [
  'CLASSIC',
  'NARROW_AISLE',
  'SPLIT_WING',
  'CROSS_DOCK',
  'MEGA_HUB',
];

describe('WMS Yard, Corridor & Conveyor Physics', () => {
  it('maintains collision-free horizontal truck headway on West & East yards over 180s', () => {
    const dt = 1 / 15;
    const totalTicks = 180 * 15;

    for (const layout of ['CLASSIC', 'MEGA_HUB'] as LayoutId[]) {
      const state = createInitialSimulation(layout, { seed: 42 });
      const violations: string[] = [];

      for (let tick = 0; tick < totalTicks; tick++) {
        // Periodically request inbound supply semis to stress yard queueing
        if (tick > 0 && tick % 150 === 0) {
          runDispatchSupplyTruck(state);
        }
        stepSimulation(state, dt);

        const trucks = state.trucks;
        for (let i = 0; i < trucks.length; i++) {
          const a = trucks[i];
          for (let j = i + 1; j < trucks.length; j++) {
            const b = trucks[j];
            const sameLane = a.dockId === b.dockId || Math.abs(a.y - b.y) < 1.2;
            if (!sameLane) continue;
            const sep = Math.abs(a.x - b.x);
            if (sep < 2.8) {
              violations.push(
                `${layout} tick=${tick} ${a.id}(${a.phase}@${a.x.toFixed(2)}) vs ${b.id}(${b.phase}@${b.x.toFixed(2)}) sep=${sep.toFixed(2)}`
              );
              if (violations.length >= 10) break;
            }
          }
          if (violations.length >= 10) break;
        }
        if (violations.length >= 10) break;
      }

      expect(violations).toEqual([]);
    }
  }, 15000);

  it('prevents worker/MHE clipping into RACK or WALL cells and bounds lane offsets across all 5 layouts', () => {
    const dt = 1 / 30;
    const totalTicks = 60 * 30;

    for (const layout of ALL_LAYOUTS) {
      const state = createInitialSimulation(layout, { seed: 101 });
      const violations: string[] = [];

      for (let tick = 0; tick < totalTicks; tick++) {
        stepSimulation(state, dt);
        for (const w of state.workers) {
          const gx = Math.round(w.x);
          const gy = Math.round(w.y);
          const cell = state.grid[gy]?.[gx];
          if (!cell || cell.type === 'RACK' || cell.type === 'WALL') {
            violations.push(
              `${layout} tick=${tick} ${w.id}(${w.kind}) clipped (${w.x.toFixed(2)},${w.y.toFixed(2)}) type=${cell?.type ?? 'OOB'}`
            );
          }
          const ox = Math.abs(w.laneOffsetX ?? 0);
          const oy = Math.abs(w.laneOffsetY ?? 0);
          if (ox > 0.25 || oy > 0.25) {
            violations.push(
              `${layout} tick=${tick} ${w.id} laneOffset out of bounds (${ox.toFixed(3)},${oy.toFixed(3)})`
            );
          }
          if (violations.length >= 10) break;
        }
        if (violations.length >= 10) break;
      }

      expect(violations).toEqual([]);
    }
  });

  it('updates finite headingRad on moving MHE/workers and pauses/resumes conveyor parcels on NETWORK_OUTAGE', () => {
    const state = createInitialSimulation('CLASSIC', { seed: 7 });
    const dt = 1 / 30;

    let sawMovingHeading = false;
    const badHeadings: string[] = [];
    for (let tick = 0; tick < 30 * 30; tick++) {
      stepSimulation(state, dt);
      for (const w of state.workers) {
        if (w.headingRad !== undefined) {
          if (!Number.isFinite(w.headingRad)) {
            badHeadings.push(`${w.id}@tick=${tick}:${w.headingRad}`);
          } else if (w.state !== 'IDLE') {
            sawMovingHeading = true;
          }
        }
      }
    }
    expect(badHeadings).toEqual([]);
    expect(sawMovingHeading).toBe(true);

    // Clear existing parcels and inject a deterministic test parcel
    state.conveyorParcels = [];
    const ps = state.packStations[0];
    const dock = state.outboundDocks[0];
    const dockMidY = Math.round((dock.yStart + dock.yEnd) / 2);
    state.conveyorParcels.push({
      id: 'PCL-TEST-OUTAGE',
      orderId: 'ORD-TEST',
      packStationId: ps.id,
      dockId: dock.id,
      priority: 'EXPRESS',
      waypoints: [
        { x: ps.x + 1, y: ps.y },
        { x: 39, y: ps.y },
        { x: 39, y: dockMidY },
      ],
      progress: 0.2,
      durationSec: 0.8,
      x: ps.x + 1,
      y: ps.y,
    });

    // Freeze during NETWORK_OUTAGE
    state.networkHub.status = 'OUTAGE';
    for (let i = 0; i < 30; i++) {
      stepSimulation(state, dt);
    }
    const frozenParcel = state.conveyorParcels.find(
      (p) => p.id === 'PCL-TEST-OUTAGE'
    );
    expect(frozenParcel).toBeDefined();
    expect(frozenParcel!.progress).toBeCloseTo(0.2, 6);

    // Resume when ONLINE: verify parcel advances immediately and hands off to outbound queue
    state.networkHub.status = 'ONLINE';
    let progressedWhileOnline = false;
    let handedOff = false;
    for (let i = 0; i < 45; i++) {
      stepSimulation(state, dt);
      const p = state.conveyorParcels.find((x) => x.id === 'PCL-TEST-OUTAGE');
      if (p && p.progress > 0.25) {
        progressedWhileOnline = true;
      }
      if (
        state.outboundLoadTasks.some((t) => t.orderId === 'ORD-TEST') ||
        state.workers.some((w) => w.activeOutboundTask?.orderId === 'ORD-TEST')
      ) {
        handedOff = true;
        break;
      }
    }
    expect(progressedWhileOnline).toBe(true);
    expect(handedOff).toBe(true);
  });
});
