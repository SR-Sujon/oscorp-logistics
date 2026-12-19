import {
  createInitialSimulation,
  refreshSimulationMetrics,
  triggerIncident,
} from './simulation';
import { dispatchInboundSupplyTruck } from './trucks';
import type { ManualActionKind, SimulationState } from './types';

export type PracticePhase = 'HUD_TOUR' | 'HANDS_ON';

export type PracticeHudTarget =
  | 'TOP_HUD'
  | 'LEFT_HUD'
  | 'RIGHT_HUD'
  | 'INSPECT'
  | 'RESLOT'
  | 'PICKING_BATCH';

export type PracticeStepId =
  | 'HUD_TOP_KPI'
  | 'HUD_LEFT_MONITOR'
  | 'HUD_RIGHT_OPS'
  | 'INSPECT_FLOOR'
  | 'RESLOT'
  | 'CHANGE_STRATEGY'
  | 'UNLOAD'
  | 'RESTOCK'
  | 'FIX_PRINTER'
  | 'DISPATCH';

export interface PracticeStepSpec {
  id: PracticeStepId;
  phase: PracticePhase;
  shortLabel: string;
  title: string;
  hudComponentLabel: string;
  whatItDoes: string;
  instruction: string;
  whereHint: string;
  requiresConfirm?: boolean;
  canvasAction?: ManualActionKind;
  hudTarget?: PracticeHudTarget;
}

export const PRACTICE_STEPS: PracticeStepSpec[] = [
  {
    id: 'HUD_TOP_KPI',
    phase: 'HUD_TOUR',
    shortLabel: '1. Scoreboard',
    title: 'Meet the Top Scoreboard & Speed Bar',
    hudComponentLabel: 'Top Telemetry HUD',
    whatItDoes:
      'Shows live warehouse health: Units Per Hour (Throughput), Order Cycle Time, On-Time SLA %, Avg Pick Travel, and Fleet Utilization. The bar above lets you Pause (Space), adjust speed (1x/2x/5x), toggle sound, or open the Ops Guide.',
    instruction:
      'Scan the 5 KPI cards highlighted below, then click "Got it — Next →".',
    whereHint: 'Top Scoreboard Bar',
    requiresConfirm: true,
    hudTarget: 'TOP_HUD',
  },
  {
    id: 'HUD_LEFT_MONITOR',
    phase: 'HUD_TOUR',
    shortLabel: '2. Left Monitor',
    title: 'Meet the Left Floor Monitor',
    hudComponentLabel: 'Left Floor Monitor',
    whatItDoes:
      'Lets you toggle visual map overlays (Heatmap, ABC Bins, Trails, Conveyors), watch live Staging & Conveyor box counts, see active Floor Alerts (click any alert to ping its exact spot on the map), and switch to the Events tab for the live activity log.',
    instruction:
      'Look over the highlighted Left Panel, try toggling an overlay if you like, then click "Got it — Next →".',
    whereHint: 'Left Panel · Monitor / Events',
    requiresConfirm: true,
    hudTarget: 'LEFT_HUD',
  },
  {
    id: 'HUD_RIGHT_OPS',
    phase: 'HUD_TOUR',
    shortLabel: '3. Right Ops',
    title: 'Meet the Right Operations Panel',
    hudComponentLabel: 'Right Operations HUD',
    whatItDoes:
      'Your command center with 3 tabs: "Ops" (Order Pipeline, Picking/Allocation/Routing strategies, Auto-Reslot, Truck Yard), "Chaos" (fault simulators & self-healing guardrails), and "Inspect" (live details for anything you click on the map).',
    instruction:
      'Check out the highlighted Right Panel tabs, then click "Got it — Next →".',
    whereHint: 'Right Panel · Ops / Chaos / Inspect',
    requiresConfirm: true,
    hudTarget: 'RIGHT_HUD',
  },
  {
    id: 'INSPECT_FLOOR',
    phase: 'HUD_TOUR',
    shortLabel: '4. Inspect',
    title: 'Inspect Any Shelf or Worker',
    hudComponentLabel: 'Inspect Tab + Floorplan',
    whatItDoes:
      'Clicking any storage rack shows its SKU name, ABC velocity class, stock count, and expiry lots. Clicking any Picker, Robot (AMR), Pallet Jack, Forklift, or Dock Loader shows its exact live chore and path.',
    instruction:
      'Click any colored shelf bin or moving worker on the floorplan to open live details in the Inspect tab.',
    whereHint: 'Floorplan → Right Inspect Tab',
    requiresConfirm: true,
    hudTarget: 'INSPECT',
  },
  {
    id: 'RESLOT',
    phase: 'HANDS_ON',
    shortLabel: '5. Reslot',
    title: 'Move Best-Sellers Near Packing',
    hudComponentLabel: 'ABC Slotting Optimizer',
    whatItDoes:
      'Reorganizes shelves so fast-moving Class A products sit closest to the Packing Tables — cutting picker walking time on every single order.',
    instruction:
      'Click the pulsing blue "Auto-Reslot (ABC)" button highlighted in the Right Panel.',
    whereHint: 'Right Panel → Ops Tab',
    hudTarget: 'RESLOT',
  },
  {
    id: 'CHANGE_STRATEGY',
    phase: 'HANDS_ON',
    shortLabel: '6. Batch Pick',
    title: 'Switch Picking Strategy to Batch',
    hudComponentLabel: 'Picking Strategy Lever',
    whatItDoes:
      'In "Single" mode, a worker walks for only 1 order per trip. Switching to "Batch" lets each worker grab up to 3 orders on the same trip — boosting throughput immediately.',
    instruction:
      'Click the pulsing "Batch" button under Picking Strategy in the Right Panel.',
    whereHint: 'Right Panel → Ops Tab',
    hudTarget: 'PICKING_BATCH',
  },
  {
    id: 'UNLOAD',
    phase: 'HANDS_ON',
    shortLabel: '7. Unload',
    title: 'Unload an Inbound Delivery Truck',
    hudComponentLabel: 'West Receiving Dock',
    whatItDoes:
      'Authorizes Electric Pallet Jacks (EPJ) to unload fresh pallets from a docked supply semi into Temporary Staging so forklifts can refill low shelves.',
    instruction:
      'Click the pulsing indigo "UNLOAD" badge on the left delivery truck on the floorplan.',
    whereHint: 'West Dock Truck on Floorplan',
    canvasAction: 'UNLOAD_TRUCK',
  },
  {
    id: 'RESTOCK',
    phase: 'HANDS_ON',
    shortLabel: '8. Restock',
    title: 'Refill a Low Storage Shelf',
    hudComponentLabel: 'Storage Racks',
    whatItDoes:
      'Sends a Reach Forklift from Temporary Staging straight to a low-stock rack bin before pickers run out and orders stall.',
    instruction:
      'Click the pulsing amber "RESTOCK" badge on the low shelf on the floorplan.',
    whereHint: 'Storage Racks on Floorplan',
    canvasAction: 'RESTOCK_BIN',
  },
  {
    id: 'FIX_PRINTER',
    phase: 'HANDS_ON',
    shortLabel: '9. Fix Printer',
    title: 'Resolve a Label Printer Hiccup',
    hudComponentLabel: 'Pack 1 Station',
    whatItDoes:
      'Hardware and IT hiccups pause packing until cleared. Clicking the alert starts a live 5s–9s repair cooldown so flow recovers fast.',
    instruction:
      'Pack 1 stopped printing labels! Click the pulsing red "FIX PRINTER" badge on Pack 1.',
    whereHint: 'Pack 1 Station on Floorplan',
    canvasAction: 'RESOLVE_INCIDENT',
  },
  {
    id: 'DISPATCH',
    phase: 'HANDS_ON',
    shortLabel: '10. Dispatch',
    title: 'Send Out a Full Delivery Truck',
    hudComponentLabel: 'East Dispatch Dock',
    whatItDoes:
      'Releases a 100%-full outbound carrier to leave the yard, officially marking all loaded customer orders as Shipped and freeing the dock for the next truck.',
    instruction:
      'Click the pulsing green "DISPATCH" badge on the right East Yard truck.',
    whereHint: 'East Dock Truck on Floorplan',
    canvasAction: 'DISPATCH_TRUCK',
  },
];

export function createPracticeSimulation(): SimulationState {
  const state = createInitialSimulation('CLASSIC', {
    manualOperations: true,
    seedRestockOpportunities: true,
    inboundTruckIntervalSec: 180,
  });
  state.orderRatePerMin = 18;
  state.missionRules = null;
  refreshSimulationMetrics(state);
  return state;
}

export function preparePracticeStep(
  state: SimulationState,
  stepIndex: number
): void {
  const step = PRACTICE_STEPS[stepIndex];
  if (!step) return;

  switch (step.id) {
    case 'HUD_TOP_KPI':
    case 'HUD_LEFT_MONITOR':
    case 'HUD_RIGHT_OPS':
    case 'INSPECT_FLOOR':
    case 'RESLOT':
    case 'CHANGE_STRATEGY': {
      refreshSimulationMetrics(state);
      break;
    }

    case 'UNLOAD': {
      let inb = state.trucks.find(
        (t) => t.direction === 'INBOUND' && t.phase !== 'DEPARTING'
      );
      if (!inb) {
        inb = dispatchInboundSupplyTruck(state) ?? undefined;
      }
      if (inb) {
        inb.x = inb.dockX;
        inb.phase = 'DOCKED';
        inb.awaitingAction = 'UNLOAD';
        inb.dwellTimerSec = 0;
        inb.cargoCount = inb.cargoCapacity;
      }
      refreshSimulationMetrics(state);
      break;
    }

    case 'RESTOCK': {
      if (state.putawayBufferUnits < 60) {
        state.putawayBufferUnits = 60;
        if (state.stagingSlots[0]) {
          state.stagingSlots[0].units = Math.max(
            state.stagingSlots[0].units,
            40
          );
        }
      }
      const existingPrompt = state.manualPrompts.some(
        (p) => p.kind === 'RESTOCK_BIN'
      );
      if (!existingPrompt) {
        const candidate =
          state.binList.find((b) => !b.restockInProgress) ?? state.binList[0];
        if (candidate) {
          candidate.totalQty = Math.min(candidate.totalQty, 2);
          candidate.needsRestock = true;
          candidate.restockInProgress = false;
        }
      }
      state.nextRestockPromptAtSec = 0;
      refreshSimulationMetrics(state);
      break;
    }

    case 'FIX_PRINTER': {
      const hasPrinterErr = state.incidents.some(
        (i) => i.kind === 'PRINT_ERROR'
      );
      if (!hasPrinterErr) {
        triggerIncident(state, 'PRINT_ERROR', { packStationId: 'PACK-1' });
      }
      refreshSimulationMetrics(state);
      break;
    }

    case 'DISPATCH': {
      const outTruck =
        state.trucks.find(
          (t) =>
            t.direction === 'OUTBOUND' &&
            t.phase !== 'DEPARTING' &&
            t.awaitingAction === 'DISPATCH'
        ) ??
        state.trucks.find(
          (t) => t.direction === 'OUTBOUND' && t.phase !== 'DEPARTING'
        );
      if (outTruck) {
        outTruck.x = outTruck.dockX;
        outTruck.phase = 'DOCKED';
        outTruck.delayed = false;
        outTruck.cargoCount = outTruck.cargoCapacity;
        outTruck.awaitingAction = 'DISPATCH';
        outTruck.dispatchReason = 'FULL';
      }
      refreshSimulationMetrics(state);
      break;
    }
  }
}

export function isPracticeStepComplete(
  state: SimulationState,
  stepIndex: number
): boolean {
  const step = PRACTICE_STEPS[stepIndex];
  if (!step) return false;

  switch (step.id) {
    case 'HUD_TOP_KPI':
    case 'HUD_LEFT_MONITOR':
    case 'HUD_RIGHT_OPS':
    case 'INSPECT_FLOOR':
      return false;
    case 'RESLOT':
      return state.isReslotted;
    case 'CHANGE_STRATEGY':
      return state.wms.pickingStrategy === 'BATCH';
    case 'UNLOAD':
      return (
        state.receivingTasks.length > 0 ||
        state.inboundTrucksReceived > 0 ||
        !state.trucks.some(
          (t) => t.direction === 'INBOUND' && t.awaitingAction === 'UNLOAD'
        )
      );
    case 'RESTOCK':
      return state.manualRestocksCompleted > 0;
    case 'FIX_PRINTER':
      return (
        state.incidentsResolvedCount > 0 ||
        state.incidents.some(
          (i) => i.kind === 'PRINT_ERROR' && i.status === 'RESOLVING'
        ) ||
        !state.packStations[0]?.printerError
      );
    case 'DISPATCH':
      return state.outboundTrucksDispatched > 0;
  }
}
