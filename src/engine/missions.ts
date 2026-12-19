import { setDockDelayed } from './chaos';
import {
  appendSimEvent,
  createInitialSimulation,
  rebuildManualPrompts,
  runDispatchSupplyTruck,
  triggerIncident,
} from './simulation';
import type {
  AllocationStrategy,
  LayoutId,
  MissionControlRules,
  PickingStrategy,
  ResilienceConfig,
  RoutingAlgorithm,
  SimulationState,
} from './types';

export type MissionDifficulty =
  | 'Easy'
  | 'Easy+'
  | 'Medium'
  | 'Medium+'
  | 'Hard'
  | 'Very Hard'
  | 'Boss';

export type MissionObjectiveType =
  | 'SHIP_ORDERS'
  | 'MIN_SLA'
  | 'RESLOT_DONE'
  | 'RECEIVE_TRUCKS'
  | 'DISPATCH_OUTBOUND_TRUCKS'
  | 'USE_ALLOCATION'
  | 'USE_PICKING'
  | 'USE_ROUTING'
  | 'MAX_AVG_TRAVEL'
  | 'ENABLE_GUARDRAIL'
  | 'ZERO_BLOCKED'
  | 'ZERO_DLQ'
  | 'MANUAL_RESTOCKS'
  | 'CLEAR_JAMS';

export interface MissionObjectiveSpec {
  id: string;
  label: string;
  type: MissionObjectiveType;
  targetNumber?: number;
  targetAllocation?: AllocationStrategy;
  targetPicking?: PickingStrategy;
  targetRouting?: RoutingAlgorithm;
  targetGuardrail?: keyof ResilienceConfig;
}

export interface MissionScriptedEvent {
  id: string;
  triggerAtSec: number;
  kind:
    | 'FLASH_SALE'
    | 'BLOCK_AISLE'
    | 'SCANNER_LAG'
    | 'GHOST_STOCK'
    | 'DOCK_DELAY'
    | 'DISPATCH_SUPPLY'
    | 'PACK_JAM'
    | 'PRINT_ERROR'
    | 'NETWORK_OUTAGE'
    | 'SCANNER_FAULT'
    | 'NOTICE';
  message: string;
  payload?: { x?: number; y?: number; dockId?: string; packStationId?: string };
}

export interface MissionDefinition {
  id: number;
  title: string;
  subtitle: string;
  difficulty: MissionDifficulty;
  durationSec: number;
  layoutId: LayoutId;
  orderRatePerMin: number;
  lowInitialStock?: boolean;
  disableAutoReplenish?: boolean;
  inboundTruckIntervalSec?: number;
  initialResilience: ResilienceConfig;
  rules: MissionControlRules;
  recommendedHint: string;
  realWorldLesson: string;
  objectives: MissionObjectiveSpec[];
  scriptedEvents: MissionScriptedEvent[];
}

export interface ObjectiveStatus {
  id: string;
  label: string;
  met: boolean;
  progressText: string;
}

export type MissionRank = 'S' | 'A' | 'B' | 'C' | 'F';

export interface MissionResult {
  missionId: number;
  passed: boolean;
  rank: MissionRank;
  stars: 0 | 1 | 2 | 3;
  score: number;
  objectives: ObjectiveStatus[];
  realWorldTakeaway: string;
  summary: {
    ordersShipped: number;
    slaPct: number;
    uph: number;
    avgTravelM: number;
    inboundTrucks: number;
    outboundTrucks: number;
    dlqPending: number;
  };
}

export const MISSIONS: MissionDefinition[] = [
  {
    id: 1,
    title: 'Morning Opening',
    subtitle: 'Optimize rack slotting and manually restock depleted pick bins.',
    difficulty: 'Easy',
    durationSec: 90,
    layoutId: 'CLASSIC',
    orderRatePerMin: 16,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: false,
      orderRateLocked: true,
      minOrderRate: 16,
      maxOrderRate: 16,
      allowAutoReslot: true,
      maxReslotsPerShift: 1,
      allowSupplyDispatch: false,
      maxSupplyDispatchesPerShift: 0,
      allowedPicking: ['SINGLE'],
      allowedAllocation: ['FIFO'],
      allowedRouting: ['ASTAR'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 6,
    },
    recommendedHint:
      'Run Auto-Reslot (ABC), click amber RESTOCK on low bins, and click green DISPATCH on East Yard trucks to ship orders.',
    realWorldLesson:
      'ABC velocity slotting reduces picker walking distance by placing fast-moving SKUs near packing stations, while timely bin replenishment and carrier dispatch complete the fulfillment loop.',
    objectives: [
      { id: 'm1-ship', label: 'Ship 10 orders', type: 'SHIP_ORDERS', targetNumber: 10 },
      { id: 'm1-reslot', label: 'Run Auto-Reslot (ABC)', type: 'RESLOT_DONE' },
      { id: 'm1-restock', label: 'Restock 2 low bins', type: 'MANUAL_RESTOCKS', targetNumber: 2 },
      { id: 'm1-sla', label: 'Maintain SLA ≥ 92%', type: 'MIN_SLA', targetNumber: 92 },
    ],
    scriptedEvents: [
      {
        id: 'm1-e1',
        triggerAtSec: 10,
        kind: 'NOTICE',
        message: 'Click the pulsing RESTOCK badges on low rack bins and run Auto-Reslot in Ops!',
      },
      {
        id: 'm1-e2',
        triggerAtSec: 22,
        kind: 'NOTICE',
        message: 'East Yard carriers are loading packed orders—click DISPATCH badges to ship them!',
      },
    ],
  },
  {
    id: 2,
    title: 'Receiving Rush',
    subtitle: 'Bins start low—unload inbound supply semis & replenish the floor.',
    difficulty: 'Easy',
    durationSec: 110,
    layoutId: 'CLASSIC',
    orderRatePerMin: 18,
    lowInitialStock: true,
    disableAutoReplenish: true,
    inboundTruckIntervalSec: 34,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: false,
      orderRateLocked: true,
      minOrderRate: 18,
      maxOrderRate: 18,
      allowAutoReslot: true,
      maxReslotsPerShift: 1,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 3,
      allowedPicking: ['SINGLE'],
      allowedAllocation: ['FIFO'],
      allowedRouting: ['ASTAR'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 8,
    },
    recommendedHint:
      'Click UNLOAD on docked West Yard supply semis, then click RESTOCK on low bins.',
    realWorldLesson:
      'In real WMS operations, pick faces deplete continuously. Coordinating receiving dock unloads with putaway replenishment keeps pickers from hitting empty bins.',
    objectives: [
      { id: 'm2-ship', label: 'Ship 15 orders', type: 'SHIP_ORDERS', targetNumber: 15 },
      { id: 'm2-recv', label: 'Unload 2 supply trucks', type: 'RECEIVE_TRUCKS', targetNumber: 2 },
      { id: 'm2-restock', label: 'Restock 3 low bins', type: 'MANUAL_RESTOCKS', targetNumber: 3 },
      { id: 'm2-sla', label: 'Maintain SLA ≥ 92%', type: 'MIN_SLA', targetNumber: 92 },
    ],
    scriptedEvents: [
      {
        id: 'm2-e1',
        triggerAtSec: 8,
        kind: 'NOTICE',
        message: 'Inbound supply truck docking at INB-1—click UNLOAD on the map!',
      },
      {
        id: 'm2-e2',
        triggerAtSec: 42,
        kind: 'PRINT_ERROR',
        message: 'PRINTER ERROR: Pack 1 label printer offline—click FIX PRINTER (6s repair)!',
        payload: { packStationId: 'PACK-1' },
      },
    ],
  },
  {
    id: 3,
    title: 'Freshness First',
    subtitle: 'Narrow aisles + expiry-sensitive stock—manage FEFO, Batch & dispatch.',
    difficulty: 'Easy+',
    durationSec: 130,
    layoutId: 'NARROW_AISLE',
    orderRatePerMin: 20,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: false,
      orderRateLocked: true,
      minOrderRate: 20,
      maxOrderRate: 20,
      allowAutoReslot: true,
      maxReslotsPerShift: 2,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 3,
      allowedPicking: ['SINGLE', 'BATCH'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 10,
    },
    recommendedHint:
      'Switch Ops to FEFO + Batch, and click DISPATCH on full East Yard outbound trucks.',
    realWorldLesson:
      'FEFO eliminates perishable spoilage, Batch Picking amortizes narrow-aisle travel, and timely carrier dispatch prevents dock staging backpressure.',
    objectives: [
      { id: 'm3-ship', label: 'Ship 20 orders', type: 'SHIP_ORDERS', targetNumber: 20 },
      { id: 'm3-fefo', label: 'Set Allocation to FEFO', type: 'USE_ALLOCATION', targetAllocation: 'FEFO' },
      { id: 'm3-batch', label: 'Set Picking to Batch', type: 'USE_PICKING', targetPicking: 'BATCH' },
      { id: 'm3-disp', label: 'Dispatch 2 outbound trucks', type: 'DISPATCH_OUTBOUND_TRUCKS', targetNumber: 2 },
      { id: 'm3-sla', label: 'Maintain SLA ≥ 90%', type: 'MIN_SLA', targetNumber: 90 },
    ],
    scriptedEvents: [
      {
        id: 'm3-e1',
        triggerAtSec: 15,
        kind: 'NOTICE',
        message: 'Set FEFO + Batch in Ops and watch East Yard trucks for green DISPATCH popups.',
      },
      {
        id: 'm3-e2',
        triggerAtSec: 48,
        kind: 'PRINT_ERROR',
        message: 'PRINTER ERROR: Pack 3 thermal printer jammed—click FIX PRINTER (6s repair)!',
        payload: { packStationId: 'PACK-3' },
      },
    ],
  },
  {
    id: 4,
    title: 'Congestion Control',
    subtitle: 'Narrow-aisle traffic jams & a mid-shift Pack Station conveyor jam.',
    difficulty: 'Medium',
    durationSec: 150,
    layoutId: 'NARROW_AISLE',
    orderRatePerMin: 26,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: false,
      orderRateLocked: true,
      minOrderRate: 26,
      maxOrderRate: 26,
      allowAutoReslot: true,
      maxReslotsPerShift: 2,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 3,
      allowedPicking: ['SINGLE', 'BATCH'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 10,
    },
    recommendedHint:
      'Use Batch + Nearest + Congestion A* + Auto-Reslot to bring Avg Pick Travel under 80m, and click FIX JAM on Pack 2.',
    realWorldLesson:
      'Static shortest paths create aisle deadlocks, while unaddressed pack station jams quickly back up upstream totes across the floor.',
    objectives: [
      { id: 'm4-ship', label: 'Ship 28 orders', type: 'SHIP_ORDERS', targetNumber: 28 },
      { id: 'm4-route', label: 'Use Congestion A* routing', type: 'USE_ROUTING', targetRouting: 'CONGESTION_ASTAR' },
      { id: 'm4-jam', label: 'Clear Pack Station jams', type: 'CLEAR_JAMS' },
      { id: 'm4-travel', label: 'Avg Pick Travel ≤ 80m', type: 'MAX_AVG_TRAVEL', targetNumber: 80 },
      { id: 'm4-sla', label: 'Maintain SLA ≥ 90%', type: 'MIN_SLA', targetNumber: 90 },
    ],
    scriptedEvents: [
      {
        id: 'm4-e1',
        triggerAtSec: 14,
        kind: 'NOTICE',
        message: 'Enable Heatmap + Congestion A* to steer around crowded narrow aisles.',
      },
      {
        id: 'm4-e2',
        triggerAtSec: 32,
        kind: 'PACK_JAM',
        message: 'CONVEYOR JAM: Pack 2 stalled—click FIX JAM on Pack 2 (5s clear)!',
        payload: { packStationId: 'PACK-2' },
      },
      {
        id: 'm4-e3',
        triggerAtSec: 72,
        kind: 'SCANNER_FAULT',
        message: 'RF FAULT: Zone B scanner desync—click REBOOT RF on map (6s reset)!',
      },
    ],
  },
  {
    id: 5,
    title: 'Split-Wing Sync',
    subtitle: 'North & South wings separated by structural walls—zone & restock.',
    difficulty: 'Medium',
    durationSec: 170,
    layoutId: 'SPLIT_WING',
    orderRatePerMin: 24,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: false,
      orderRateLocked: true,
      minOrderRate: 24,
      maxOrderRate: 24,
      allowAutoReslot: true,
      maxReslotsPerShift: 2,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 4,
      allowedPicking: ['SINGLE', 'BATCH', 'ZONE'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 12,
    },
    recommendedHint:
      'Switch Picking Strategy to Zone, keep low bins restocked, and dispatch East trucks.',
    realWorldLesson:
      'In multi-wing warehouses, cross-bridge travel kills throughput. Zone Picking keeps pickers localized and synchronizes totes cleanly before packing.',
    objectives: [
      { id: 'm5-ship', label: 'Ship 34 orders', type: 'SHIP_ORDERS', targetNumber: 34 },
      { id: 'm5-zone', label: 'Set Picking to Zone', type: 'USE_PICKING', targetPicking: 'ZONE' },
      { id: 'm5-restock', label: 'Restock 3 low bins', type: 'MANUAL_RESTOCKS', targetNumber: 3 },
      { id: 'm5-disp', label: 'Dispatch 3 outbound trucks', type: 'DISPATCH_OUTBOUND_TRUCKS', targetNumber: 3 },
      { id: 'm5-sla', label: 'Maintain SLA ≥ 88%', type: 'MIN_SLA', targetNumber: 88 },
    ],
    scriptedEvents: [
      {
        id: 'm5-e1',
        triggerAtSec: 16,
        kind: 'NOTICE',
        message: 'Split-Wing floorplan: switch to Zone Picking to eliminate cross-wing deadheading.',
      },
      {
        id: 'm5-e2',
        triggerAtSec: 52,
        kind: 'PRINT_ERROR',
        message: 'PRINTER ERROR: Pack 4 label printer fault—click FIX PRINTER (6s)!',
        payload: { packStationId: 'PACK-4' },
      },
      {
        id: 'm5-e3',
        triggerAtSec: 92,
        kind: 'SCANNER_FAULT',
        message: 'RF FAULT: Handheld scanner timeout—click REBOOT RF (6s)!',
      },
    ],
  },
  {
    id: 6,
    title: 'Carrier Cutoffs',
    subtitle: 'Synchronize timed Wave releases with manual outbound truck dispatch.',
    difficulty: 'Medium+',
    durationSec: 190,
    layoutId: 'SPLIT_WING',
    orderRatePerMin: 25,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: false,
      orderRateLocked: true,
      minOrderRate: 25,
      maxOrderRate: 25,
      allowAutoReslot: true,
      maxReslotsPerShift: 2,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 4,
      allowedPicking: ['SINGLE', 'BATCH', 'WAVE', 'ZONE'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: [],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 12,
    },
    recommendedHint:
      'Set Picking to Wave, use Release Wave Now, and click DISPATCH on outbound trucks.',
    realWorldLesson:
      'Wave Picking aligns warehouse release bursts with carrier departure schedules so Express vans and Ground box trucks leave full and on time.',
    objectives: [
      { id: 'm6-ship', label: 'Ship 42 orders', type: 'SHIP_ORDERS', targetNumber: 42 },
      { id: 'm6-wave', label: 'Set Picking to Wave', type: 'USE_PICKING', targetPicking: 'WAVE' },
      { id: 'm6-trucks', label: 'Dispatch 4 outbound trucks', type: 'DISPATCH_OUTBOUND_TRUCKS', targetNumber: 4 },
      { id: 'm6-sla', label: 'Maintain SLA ≥ 88%', type: 'MIN_SLA', targetNumber: 88 },
    ],
    scriptedEvents: [
      {
        id: 'm6-e1',
        triggerAtSec: 20,
        kind: 'NOTICE',
        message: 'East Yard carriers await dispatch—click DISPATCH badges when trucks fill!',
      },
      {
        id: 'm6-e2',
        triggerAtSec: 58,
        kind: 'NETWORK_OUTAGE',
        message: 'NETWORK ISSUE: WMS switch outage—click CALL INFRA at NET-HUB (9s failover)!',
      },
    ],
  },
  {
    id: 7,
    title: 'Black Friday 3x',
    subtitle: '3x Flash Sale hits at 22s plus a Pack 3 jam—protect floor WIP.',
    difficulty: 'Hard',
    durationSec: 210,
    layoutId: 'CROSS_DOCK',
    orderRatePerMin: 18,
    initialResilience: {
      waveBackpressure: false,
      dynamicRerouting: true,
      idempotentRetryDlq: true,
    },
    rules: {
      allowChaosTab: true,
      orderRateLocked: true,
      minOrderRate: 18,
      maxOrderRate: 18,
      allowAutoReslot: true,
      maxReslotsPerShift: 2,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 5,
      allowedPicking: ['SINGLE', 'BATCH', 'WAVE', 'ZONE'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: ['waveBackpressure'],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: false,
      maxManualRestocksPerShift: 14,
    },
    recommendedHint:
      'Enable Wave Backpressure in Chaos, keep Single picking + switch Allocation to Nearest + run Auto-Reslot, and clear Pack jams fast.',
    realWorldLesson:
      'Unbounded queues cause Little’s Law latency explosions. Reactive backpressure buffers excess surges upstream while keeping active floor WIP fast.',
    objectives: [
      { id: 'm7-ship', label: 'Ship 58 orders', type: 'SHIP_ORDERS', targetNumber: 58 },
      {
        id: 'm7-bp',
        label: 'Enable Wave Backpressure',
        type: 'ENABLE_GUARDRAIL',
        targetGuardrail: 'waveBackpressure',
      },
      { id: 'm7-jam', label: 'Clear Pack Station jams', type: 'CLEAR_JAMS' },
      { id: 'm7-sla', label: 'Maintain SLA ≥ 85%', type: 'MIN_SLA', targetNumber: 85 },
    ],
    scriptedEvents: [
      {
        id: 'm7-e1',
        triggerAtSec: 22,
        kind: 'FLASH_SALE',
        message: 'ALERT: Black Friday 3x Flash Sale surge has hit the intake queue!',
      },
      {
        id: 'm7-e2',
        triggerAtSec: 55,
        kind: 'PACK_JAM',
        message: 'CONVEYOR JAM: Pack 3 overloaded during surge—click FIX JAM!',
        payload: { packStationId: 'PACK-3' },
      },
      {
        id: 'm7-e3',
        triggerAtSec: 95,
        kind: 'PRINT_ERROR',
        message: 'PRINTER ERROR: Pack 1 label spooler error—click FIX PRINTER (6s)!',
        payload: { packStationId: 'PACK-1' },
      },
    ],
  },
  {
    id: 8,
    title: 'Forklift Spill & Lag',
    subtitle: 'Blocked aisles & scanner latency spikes hit mid-shift.',
    difficulty: 'Hard',
    durationSec: 230,
    layoutId: 'CROSS_DOCK',
    orderRatePerMin: 22,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: false,
      idempotentRetryDlq: false,
    },
    rules: {
      allowChaosTab: true,
      orderRateLocked: true,
      minOrderRate: 22,
      maxOrderRate: 22,
      allowAutoReslot: true,
      maxReslotsPerShift: 2,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 5,
      allowedPicking: ['SINGLE', 'BATCH', 'WAVE', 'ZONE'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: [
        'waveBackpressure',
        'dynamicRerouting',
        'idempotentRetryDlq',
      ],
      allowManualFaultInjection: false,
      allowClearDockDelay: false,
      allowRetryDlq: true,
      maxManualRestocksPerShift: 14,
    },
    recommendedHint:
      'Enable Dynamic Re-routing & Idempotent Retry in Chaos, or click CLEAR on floor hazards.',
    realWorldLesson:
      'Physical disruptions and handheld scanner latency spikes are inevitable. Automated dynamic rerouting and retry dampening prevent localized failures from halting the fleet.',
    objectives: [
      { id: 'm8-ship', label: 'Ship 54 orders', type: 'SHIP_ORDERS', targetNumber: 54 },
      {
        id: 'm8-reroute',
        label: 'Enable Dynamic Re-routing',
        type: 'ENABLE_GUARDRAIL',
        targetGuardrail: 'dynamicRerouting',
      },
      { id: 'm8-blocked', label: '0 Blocked Workers at shift end', type: 'ZERO_BLOCKED' },
      { id: 'm8-disp', label: 'Dispatch 4 outbound trucks', type: 'DISPATCH_OUTBOUND_TRUCKS', targetNumber: 4 },
      { id: 'm8-sla', label: 'Maintain SLA ≥ 85%', type: 'MIN_SLA', targetNumber: 85 },
    ],
    scriptedEvents: [
      {
        id: 'm8-e1',
        triggerAtSec: 18,
        kind: 'BLOCK_AISLE',
        message: 'HAZARD: Forklift spill blocked Express aisle (25, 7)!',
        payload: { x: 25, y: 7 },
      },
      {
        id: 'm8-e2',
        triggerAtSec: 38,
        kind: 'SCANNER_LAG',
        message: 'DEGRADED API: Handheld scanner p99 latency spiked (+2200ms)!',
      },
      {
        id: 'm8-e3',
        triggerAtSec: 65,
        kind: 'BLOCK_AISLE',
        message: 'HAZARD: Second pallet obstruction at South aisle (29, 20)!',
        payload: { x: 29, y: 20 },
      },
      {
        id: 'm8-e4',
        triggerAtSec: 105,
        kind: 'NETWORK_OUTAGE',
        message: 'NETWORK ISSUE: Core WMS switch packet loss—click CALL INFRA (9s)!',
      },
    ],
  },
  {
    id: 9,
    title: 'Ghost Stock Storm',
    subtitle: 'Mega Hub under 25% Ghost Stock, Express dock hold & tight stock.',
    difficulty: 'Very Hard',
    durationSec: 260,
    layoutId: 'MEGA_HUB',
    orderRatePerMin: 24,
    lowInitialStock: true,
    disableAutoReplenish: true,
    inboundTruckIntervalSec: 38,
    initialResilience: {
      waveBackpressure: true,
      dynamicRerouting: true,
      idempotentRetryDlq: false,
    },
    rules: {
      allowChaosTab: true,
      orderRateLocked: true,
      minOrderRate: 24,
      maxOrderRate: 24,
      allowAutoReslot: true,
      maxReslotsPerShift: 3,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 6,
      allowedPicking: ['SINGLE', 'BATCH', 'WAVE', 'ZONE'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: [
        'waveBackpressure',
        'dynamicRerouting',
        'idempotentRetryDlq',
      ],
      allowManualFaultInjection: false,
      allowClearDockDelay: true,
      allowRetryDlq: true,
      maxManualRestocksPerShift: 16,
    },
    recommendedHint:
      'Enable Idempotent Retry + DLQ, clear DOCK-1 Delay in Chaos, unload supply semis & restock bins.',
    realWorldLesson:
      'Inventory discrepancies (Ghost Stock) and carrier dock holds must be handled via idempotent Dead-Letter Queues and clear exception recovery—never silent order drops.',
    objectives: [
      { id: 'm9-ship', label: 'Ship 68 orders', type: 'SHIP_ORDERS', targetNumber: 68 },
      { id: 'm9-dlq', label: '0 Pending DLQ at shift end', type: 'ZERO_DLQ' },
      { id: 'm9-recv', label: 'Unload 3 supply trucks', type: 'RECEIVE_TRUCKS', targetNumber: 3 },
      { id: 'm9-restock', label: 'Restock 4 low bins', type: 'MANUAL_RESTOCKS', targetNumber: 4 },
      { id: 'm9-sla', label: 'Maintain SLA ≥ 82%', type: 'MIN_SLA', targetNumber: 82 },
    ],
    scriptedEvents: [
      {
        id: 'm9-e1',
        triggerAtSec: 18,
        kind: 'GHOST_STOCK',
        message: 'INVENTORY DRIFT: 25% Ghost Stock short-picks detected across Mega Hub!',
      },
      {
        id: 'm9-e2',
        triggerAtSec: 40,
        kind: 'DOCK_DELAY',
        message: 'CARRIER HOLD: DOCK-1 Express Air truck delayed—clear in Chaos tab!',
        payload: { dockId: 'DOCK-1' },
      },
      {
        id: 'm9-e3',
        triggerAtSec: 65,
        kind: 'DISPATCH_SUPPLY',
        message: 'Emergency supply truck arriving—click UNLOAD on West Yard!',
      },
      {
        id: 'm9-e4',
        triggerAtSec: 85,
        kind: 'PRINT_ERROR',
        message: 'PRINTER ERROR: Pack 4 label printer stalled—click FIX PRINTER (6s)!',
        payload: { packStationId: 'PACK-4' },
      },
      {
        id: 'm9-e5',
        triggerAtSec: 130,
        kind: 'NETWORK_OUTAGE',
        message: 'NETWORK ISSUE: WMS switch brownout—click CALL INFRA at NET-HUB (9s)!',
      },
    ],
  },
  {
    id: 10,
    title: 'Peak Shift Architect',
    subtitle: 'Full Mega Hub Boss Shift: 3x surge + spills + Pack jam + Ghost Stock + dock hold.',
    difficulty: 'Boss',
    durationSec: 300,
    layoutId: 'MEGA_HUB',
    orderRatePerMin: 22,
    lowInitialStock: true,
    disableAutoReplenish: true,
    inboundTruckIntervalSec: 38,
    initialResilience: {
      waveBackpressure: false,
      dynamicRerouting: false,
      idempotentRetryDlq: false,
    },
    rules: {
      allowChaosTab: true,
      orderRateLocked: true,
      minOrderRate: 22,
      maxOrderRate: 22,
      allowAutoReslot: true,
      maxReslotsPerShift: 3,
      allowSupplyDispatch: true,
      maxSupplyDispatchesPerShift: 6,
      allowedPicking: ['SINGLE', 'BATCH', 'WAVE', 'ZONE'],
      allowedAllocation: ['FIFO', 'FEFO', 'NEAREST'],
      allowedRouting: ['ASTAR', 'CONGESTION_ASTAR', 'SSHAPE'],
      allowedGuardrails: [
        'waveBackpressure',
        'dynamicRerouting',
        'idempotentRetryDlq',
      ],
      allowManualFaultInjection: false,
      allowClearDockDelay: true,
      allowRetryDlq: true,
      maxManualRestocksPerShift: 18,
    },
    recommendedHint:
      'Run Auto-Reslot + Batch early, turn ALL Guardrails ON, clear Pack 2 jam & DOCK-1 hold, and keep trucks/bins moving.',
    realWorldLesson:
      'True operational resilience combines domain optimization (slotting, batching, receiving) with distributed-systems guardrails (backpressure, rerouting, idempotent DLQs).',
    objectives: [
      { id: 'm10-ship', label: 'Ship 95 orders', type: 'SHIP_ORDERS', targetNumber: 95 },
      { id: 'm10-reslot', label: 'Run Auto-Reslot (ABC)', type: 'RESLOT_DONE' },
      { id: 'm10-dlq', label: '0 Pending DLQ at shift end', type: 'ZERO_DLQ' },
      { id: 'm10-jam', label: 'Clear Pack Station jams', type: 'CLEAR_JAMS' },
      { id: 'm10-sla', label: 'Maintain SLA ≥ 85%', type: 'MIN_SLA', targetNumber: 85 },
    ],
    scriptedEvents: [
      {
        id: 'm10-e1',
        triggerAtSec: 20,
        kind: 'FLASH_SALE',
        message: 'BOSS WAVE 1: Peak 3x order surge incoming!',
      },
      {
        id: 'm10-e2',
        triggerAtSec: 42,
        kind: 'BLOCK_AISLE',
        message: 'BOSS WAVE 2: Central Mega Hub aisle (25, 12) blocked!',
        payload: { x: 25, y: 12 },
      },
      {
        id: 'm10-e3',
        triggerAtSec: 65,
        kind: 'PACK_JAM',
        message: 'BOSS WAVE 3: Pack 2 conveyor jammed—click FIX JAM!',
        payload: { packStationId: 'PACK-2' },
      },
      {
        id: 'm10-e4',
        triggerAtSec: 88,
        kind: 'GHOST_STOCK',
        message: 'BOSS WAVE 4: Ghost Stock exceptions triggered!',
      },
      {
        id: 'm10-e5',
        triggerAtSec: 112,
        kind: 'DOCK_DELAY',
        message: 'BOSS WAVE 5: DOCK-1 Express delayed—clear in Chaos tab!',
        payload: { dockId: 'DOCK-1' },
      },
      {
        id: 'm10-e6',
        triggerAtSec: 140,
        kind: 'NETWORK_OUTAGE',
        message: 'BOSS WAVE 6: Network switch outage—click CALL INFRA (9s)!',
      },
      {
        id: 'm10-e7',
        triggerAtSec: 170,
        kind: 'PRINT_ERROR',
        message: 'BOSS WAVE 7: Pack 4 printer error—click FIX PRINTER (6s)!',
        payload: { packStationId: 'PACK-4' },
      },
    ],
  },
];

export function getMissionById(missionId: number): MissionDefinition {
  return MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
}

export function createMissionSimulation(missionId: number): {
  state: SimulationState;
  mission: MissionDefinition;
} {
  const mission = getMissionById(missionId);
  const state = createInitialSimulation(mission.layoutId, {
    lowInitialStock: mission.lowInitialStock,
    disableAutoReplenish: mission.disableAutoReplenish,
    inboundTruckIntervalSec: mission.inboundTruckIntervalSec ?? 35,
    missionId: mission.id,
    manualOperations: true,
    seedRestockOpportunities: true,
  });

  state.orderRatePerMin = mission.orderRatePerMin;
  state.resilience = { ...mission.initialResilience };
  state.missionRules = mission.rules;
  rebuildManualPrompts(state);

  appendSimEvent(
    state,
    'MISSION_EVENT',
    `Mission ${mission.id}: ${mission.title} started (${mission.durationSec}s · ${mission.layoutId})`
  );

  return { state, mission };
}

export function processMissionTick(
  state: SimulationState,
  mission: MissionDefinition,
  firedEventIds: Set<string>
): string | null {
  let latestAlert: string | null = null;

  for (const ev of mission.scriptedEvents) {
    if (firedEventIds.has(ev.id)) continue;
    if (state.simSeconds < ev.triggerAtSec) continue;

    firedEventIds.add(ev.id);
    latestAlert = ev.message;

    switch (ev.kind) {
      case 'FLASH_SALE':
        state.chaos.flashSaleActive = true;
        appendSimEvent(state, 'CHAOS_INJECTED', ev.message);
        break;
      case 'BLOCK_AISLE':
        if (ev.payload?.x !== undefined && ev.payload?.y !== undefined) {
          triggerIncident(state, 'AISLE_HAZARD', {
            x: ev.payload.x,
            y: ev.payload.y,
          });
        }
        break;
      case 'SCANNER_LAG':
        state.chaos.scannerLatencyMs = 2200;
        appendSimEvent(state, 'CHAOS_INJECTED', ev.message);
        break;
      case 'GHOST_STOCK':
        state.chaos.ghostStockRate = 0.25;
        appendSimEvent(state, 'CHAOS_INJECTED', ev.message);
        break;
      case 'DOCK_DELAY':
        setDockDelayed(state, ev.payload?.dockId ?? 'DOCK-1', true);
        appendSimEvent(state, 'CHAOS_INJECTED', ev.message);
        break;
      case 'DISPATCH_SUPPLY':
        runDispatchSupplyTruck(state, true);
        appendSimEvent(state, 'MISSION_EVENT', ev.message);
        break;
      case 'PACK_JAM': {
        const targetId = ev.payload?.packStationId ?? 'PACK-2';
        triggerIncident(state, 'PACK_JAM', { packStationId: targetId });
        break;
      }
      case 'PRINT_ERROR': {
        const targetId = ev.payload?.packStationId ?? 'PACK-1';
        triggerIncident(state, 'PRINT_ERROR', { packStationId: targetId });
        break;
      }
      case 'NETWORK_OUTAGE':
        triggerIncident(state, 'NETWORK_OUTAGE');
        break;
      case 'SCANNER_FAULT':
        triggerIncident(state, 'SCANNER_FAULT');
        break;
      case 'NOTICE':
        appendSimEvent(state, 'MISSION_EVENT', ev.message);
        break;
    }

    rebuildManualPrompts(state);
  }

  return latestAlert;
}

export function evaluateMissionObjectives(
  state: SimulationState,
  mission: MissionDefinition
): ObjectiveStatus[] {
  return mission.objectives.map((obj) => {
    switch (obj.type) {
      case 'SHIP_ORDERS': {
        const target = obj.targetNumber ?? 10;
        const curr = state.metrics.ordersShipped;
        return {
          id: obj.id,
          label: obj.label,
          met: curr >= target,
          progressText: `${curr}/${target}`,
        };
      }
      case 'MIN_SLA': {
        const target = obj.targetNumber ?? 90;
        const curr = state.metrics.slaCompliancePct;
        const hasShipped = state.metrics.ordersShipped > 0;
        return {
          id: obj.id,
          label: obj.label,
          met: hasShipped && curr >= target,
          progressText: hasShipped
            ? `${curr.toFixed(0)}%/${target}%`
            : `${curr.toFixed(0)}% (0 shipped)`,
        };
      }
      case 'RESLOT_DONE': {
        return {
          id: obj.id,
          label: obj.label,
          met: state.isReslotted,
          progressText: state.isReslotted ? 'Done' : 'Pending',
        };
      }
      case 'RECEIVE_TRUCKS': {
        const target = obj.targetNumber ?? 2;
        const curr = state.metrics.inboundTrucksReceived;
        return {
          id: obj.id,
          label: obj.label,
          met: curr >= target,
          progressText: `${curr}/${target}`,
        };
      }
      case 'DISPATCH_OUTBOUND_TRUCKS': {
        const target = obj.targetNumber ?? 4;
        const curr = state.metrics.outboundTrucksDispatched;
        return {
          id: obj.id,
          label: obj.label,
          met: curr >= target,
          progressText: `${curr}/${target}`,
        };
      }
      case 'USE_ALLOCATION': {
        const met = state.wms.allocationStrategy === obj.targetAllocation;
        return {
          id: obj.id,
          label: obj.label,
          met,
          progressText: state.wms.allocationStrategy,
        };
      }
      case 'USE_PICKING': {
        const met = state.wms.pickingStrategy === obj.targetPicking;
        return {
          id: obj.id,
          label: obj.label,
          met,
          progressText: state.wms.pickingStrategy,
        };
      }
      case 'USE_ROUTING': {
        const met = state.wms.routingAlgorithm === obj.targetRouting;
        return {
          id: obj.id,
          label: obj.label,
          met,
          progressText: met ? 'Active' : state.wms.routingAlgorithm,
        };
      }
      case 'MAX_AVG_TRAVEL': {
        const target = obj.targetNumber ?? 80;
        const curr = state.metrics.avgTravelDistanceM;
        const met = curr > 0 && curr <= target;
        return {
          id: obj.id,
          label: obj.label,
          met,
          progressText: curr > 0 ? `${curr.toFixed(1)}m` : '—',
        };
      }
      case 'ENABLE_GUARDRAIL': {
        const key = obj.targetGuardrail ?? 'waveBackpressure';
        const met = Boolean(state.resilience[key]);
        return {
          id: obj.id,
          label: obj.label,
          met,
          progressText: met ? 'ON' : 'OFF',
        };
      }
      case 'ZERO_BLOCKED': {
        const blocked = state.workers.filter(
          (w) => w.state === 'BLOCKED'
        ).length;
        const hasShipped = state.metrics.ordersShipped > 0;
        return {
          id: obj.id,
          label: obj.label,
          met: hasShipped && blocked === 0,
          progressText: !hasShipped ? '0 shipped' : `${blocked} blocked`,
        };
      }
      case 'ZERO_DLQ': {
        const pending = state.metrics.dlqPending;
        const hasShipped = state.metrics.ordersShipped > 0;
        return {
          id: obj.id,
          label: obj.label,
          met: hasShipped && pending === 0,
          progressText: !hasShipped ? '0 shipped' : `${pending} pending`,
        };
      }
      case 'MANUAL_RESTOCKS': {
        const target = obj.targetNumber ?? 2;
        const curr = state.manualRestocksCompleted;
        return {
          id: obj.id,
          label: obj.label,
          met: curr >= target,
          progressText: `${curr}/${target}`,
        };
      }
      case 'CLEAR_JAMS': {
        const activeJams = state.packStations.filter((p) => p.jammed).length;
        const met = activeJams === 0 && state.manualJamsCleared > 0;
        return {
          id: obj.id,
          label: obj.label,
          met,
          progressText:
            activeJams > 0
              ? `${activeJams} jammed`
              : state.manualJamsCleared > 0
                ? 'Cleared'
                : 'Waiting',
        };
      }
    }
  });
}

export function gradeMissionResult(
  state: SimulationState,
  mission: MissionDefinition
): MissionResult {
  const objectives = evaluateMissionObjectives(state, mission);
  const passed = objectives.every((o) => o.met);
  const metRatio =
    objectives.length > 0
      ? objectives.filter((o) => o.met).length / objectives.length
      : 0;

  const sla = state.metrics.slaCompliancePct;
  const hasShipped = state.metrics.ordersShipped > 0;
  const rawScore = Math.round(
    metRatio * 600 +
      (hasShipped
        ? Math.min(250, sla * 2.5) + Math.min(150, state.metrics.uph * 0.08)
        : 0) -
      state.metrics.dlqPending * 30
  );
  const score = Math.max(0, rawScore);

  let rank: MissionRank = 'F';
  let stars: 0 | 1 | 2 | 3 = 0;

  if (passed) {
    if (sla >= 94 && score >= 880) {
      rank = 'S';
      stars = 3;
    } else if (sla >= 88 && score >= 780) {
      rank = 'A';
      stars = 3;
    } else if (score >= 680) {
      rank = 'B';
      stars = 2;
    } else {
      rank = 'C';
      stars = 1;
    }
  }

  return {
    missionId: mission.id,
    passed,
    rank,
    stars,
    score,
    objectives,
    realWorldTakeaway: mission.realWorldLesson,
    summary: {
      ordersShipped: state.metrics.ordersShipped,
      slaPct: state.metrics.slaCompliancePct,
      uph: state.metrics.uph,
      avgTravelM: state.metrics.avgTravelDistanceM,
      inboundTrucks: state.metrics.inboundTrucksReceived,
      outboundTrucks: state.metrics.outboundTrucksDispatched,
      dlqPending: state.metrics.dlqPending,
    },
  };
}
