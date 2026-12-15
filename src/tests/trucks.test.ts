import { describe, expect, it } from 'vitest';
import {
  createInitialSimulation,
  runDispatchSupplyTruck,
  stepSimulation,
} from '../engine/simulation';

describe('Inbound Supply & Outbound Distribution Trucks', () => {
  it('receives inbound supply trucks and replenishes low-stock bins', () => {
    const state = createInitialSimulation('CLASSIC', {
      lowInitialStock: true,
      disableAutoReplenish: true,
    });

    const initialQtySum = state.binList.reduce((sum, b) => sum + b.totalQty, 0);
    expect(initialQtySum).toBeGreaterThan(0);

    // Dispatch a second supply truck manually
    const dispatched = runDispatchSupplyTruck(state);
    expect(dispatched).toBe(true);

    // Step 25 simulated seconds so arriving inbound trucks dock and unload
    for (let i = 0; i < 250; i++) {
      stepSimulation(state, 0.1);
    }

    expect(state.metrics.inboundTrucksReceived).toBeGreaterThanOrEqual(2);
    const receivedUnits = state.inboundDocks.reduce(
      (sum, d) => sum + d.unitsReceived,
      0
    );
    expect(receivedUnits).toBeGreaterThan(0);
  });

  it('loads shipped orders onto outbound trucks and dispatches them', () => {
    const state = createInitialSimulation('CROSS_DOCK');
    state.orderRatePerMin = 36;

    // Step 120 simulated seconds so outbound trucks fill/hit cutoff and depart
    for (let i = 0; i < 1200; i++) {
      stepSimulation(state, 0.1);
    }

    expect(state.metrics.ordersShipped).toBeGreaterThan(15);
    expect(state.metrics.outboundTrucksDispatched).toBeGreaterThanOrEqual(2);
    const dockLoaderMoves = state.workers
      .filter((w) => w.kind === 'DOCK_LOADER')
      .reduce((sum, w) => sum + (w.palletsMoved ?? 0), 0);
    expect(dockLoaderMoves).toBeGreaterThanOrEqual(15);
  });
});
