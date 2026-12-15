import type { ScenarioId } from '../engine/types';

export const TOUR_STORAGE_KEY = 'oscorp_logistics_tour_v1';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TourStep {
  id: string;
  target: string;
  badge: string;
  title: string;
  description: string;
  tip: string;
  preferredPlacement: TourPlacement;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'floorplan',
    target: 'canvas',
    badge: '1 · Floorplan',
    title: 'Welcome to the Live Warehouse Digital Twin',
    description:
      'Watch Human Pickers (blue circles) and Autonomous Mobile Robots (teal squares) pick e-commerce SKUs from racks, drop totes at Pack Stations, and load Outbound Carrier Docks in real time.',
    tip: 'Use the top-left pills to toggle Heatmaps or ABC Slotting, or click any rack bin or worker to inspect live inventory lots and pick queues.',
    preferredPlacement: 'right',
  },
  {
    id: 'kpis',
    target: 'kpis',
    badge: '2 · Telemetry',
    title: 'Real-Time Operational KPIs',
    description:
      'Track warehouse health at a glance: Throughput (Units Per Hour), Order Cycle Time (avg & p95), On-Time SLA %, Average Pick Travel Distance, and Fleet Utilization.',
    tip: 'Hover any small (i) icon on a KPI card or button anytime for a plain-English explanation of what it measures.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'scenarios',
    target: 'scenarios',
    badge: '3 · Scenarios',
    title: 'One-Click Operational Scenarios',
    description:
      'Jump straight into realistic fulfillment situations: Baseline Shift (steady 18 ord/min), Black Friday 3x Surge (flash sale peak load), or Chaos Drill (live faults & incident recovery).',
    tip: 'Try Chaos Drill after this tour to see broken aisles and delayed docks—then switch Resilience ON to watch the warehouse self-heal.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'controls',
    target: 'sidebar',
    badge: '4 · Controls',
    title: 'WMS Operations, Chaos & Inspector',
    description:
      'Switch between Ops (Picking Strategies, FIFO/FEFO Allocation, Routing Engine, ABC Auto-Reslot), Chaos (5 fault injectors & 3 self-healing guardrails), and Inspect (live bin & worker details).',
    tip: 'Click Auto-Reslot (ABC) in the Ops tab to relocate fast-moving Class A items closer to Pack Stations and see travel distance drop.',
    preferredPlacement: 'left',
  },
  {
    id: 'guides',
    target: 'help-actions',
    badge: '5 · Guides',
    title: 'Ops Guide, Tour & System Design',
    description:
      'Need a step-by-step playbook or plain-English glossary? Open Ops Guide anytime. Want the distributed-systems architecture behind this app? Open System Design.',
    tip: 'You can replay this tour anytime using the Tour button right here in the top bar.',
    preferredPlacement: 'bottom',
  },
];

export interface TooltipCopy {
  title: string;
  description: string;
}

export const TOOLTIPS = {
  scenarios: {
    BASELINE: {
      title: 'Baseline Shift',
      description:
        'Steady e-commerce demand (18 orders/min) using Single-Order picking, FIFO stock rotation, and A* shortest-path routing with all guardrails active.',
    },
    BLACK_FRIDAY: {
      title: 'Black Friday 3x Surge',
      description:
        'Simulates a 3x flash-sale order spike with Batch Picking, FEFO allocation, Congestion-Aware A* routing, and the aisle Heatmap turned ON.',
    },
    CHAOS_DRILL: {
      title: 'Chaos Drill (Incident Recovery)',
      description:
        'Injects 2 blocked aisles, +2200ms scanner lag, 25% Ghost Stock short-picks, and a DOCK-1 Express delay with guardrails OFF—flip Resilience ON in the Chaos tab to self-heal.',
    },
  },
  kpis: {
    uph: {
      title: 'Throughput (Units Per Hour)',
      description:
        'Projected hourly unit pick rate based on total units picked over elapsed shift time. Shows a "Throttled" badge when Wave Backpressure buffers excess surge orders.',
    },
    cycleTime: {
      title: 'Order Cycle Time (Avg & p95)',
      description:
        'Elapsed seconds from order creation until outbound dock shipment. p95 tracks the slowest 5% tail latency—critical for spotting bottlenecks.',
    },
    sla: {
      title: 'On-Time SLA Compliance',
      description:
        'Percentage of orders shipped before their carrier cutoff (60s Express, 110s Standard). Drops into At Risk (<95%) during unmitigated delays or stalls.',
    },
    travel: {
      title: 'Avg Pick Travel Distance',
      description:
        'Average walking/driving meters per order (2.0m per grid cell). Drops noticeably when switching from Single to Batch picking or running ABC Auto-Reslot.',
    },
    utilization: {
      title: 'Fleet Utilization & Exceptions',
      description:
        'Share of shift time the 6 Human Pickers and 4 AMRs spend actively fulfilling orders, alongside active blocked-aisle or DLQ exception counts.',
    },
  },
  overlays: {
    heatmap: {
      title: 'Aisle Congestion Heatmap',
      description:
        'Highlights live foot/AMR traffic density across aisles (emerald → amber → rose) so you can spot choke points.',
    },
    abcSlotting: {
      title: 'ABC Velocity Slotting View',
      description:
        'Colors every rack bin by SKU turnover class: Class A (blue, fast-moving), Class B (teal, standard), Class C (slate, bulk/slow).',
    },
    pathTrails: {
      title: 'Active Path Trails',
      description:
        'Draws dashed navigation paths ahead of every active Picker, AMR, and warehouse machine to visualize routing.',
    },
    conveyors: {
      title: 'Motorized Conveyor Belts',
      description:
        'Visualizes animated pack outfeed and sortation conveyor lanes transporting packed orders to Outbound Dock Loaders.',
    },
    blockAisle: {
      title: 'Interactive Block Aisle Mode',
      description:
        'When active, click any walkable aisle tile on the floorplan to drop or clear a forklift spill/hazard cone.',
    },
  },
  ops: {
    orderPipeline: {
      title: 'Order Pipeline & Intake Rate',
      description:
        'Tracks live order counts across Queued, Picking, Packing, and Shipped stages. Drag the slider to stress-test 6 to 40 base orders/min.',
    },
    pickingStrategy: {
      title: 'Picking Strategy',
      description:
        'Single: 1 worker = 1 order. Batch: combines up to 3 orders per trip. Wave: holds orders into timed 12s waves. Zone: workers pick only inside their assigned A/B/C zone.',
    },
    allocationStrategy: {
      title: 'Inventory Allocation Rule',
      description:
        'FIFO picks oldest received lot first. FEFO picks soonest-expiring lot first (critical for consumables). Nearest picks the closest stocked bin.',
    },
    routingAlgorithm: {
      title: 'Pathfinding & Routing Engine',
      description:
        'A*: shortest grid route. Congestion A*: avoids crowded aisles on the heatmap. S-Shape: classic warehouse snake traversal via aisle ends.',
    },
    abcOptimizer: {
      title: 'ABC Slotting Optimizer',
      description:
        'Bins start with realistic slotting drift (fast Class A SKUs scattered far away). Click Auto-Reslot (ABC) to move Class A SKUs closest to Pack Stations.',
    },
    dispatchTruck: {
      title: 'Inbound Supply & Outbound Fleet',
      description:
        'Managers dispatch Inbound Supply Trucks to replenish low-stock rack bins (+20 units into lowest 14 bins per truck), while Outbound Distribution Trucks haul packed orders from East bays.',
    },
    layoutSelector: {
      title: 'Warehouse Layout Topology',
      description:
        'Switch between 5 architectural warehouse floorplans (Classic, Narrow Aisle, Split-Wing, Cross-Dock, Mega Hub) in Sandbox mode.',
    },
  },
  chaos: {
    dynamicRerouting: {
      title: 'Dynamic Congestion Re-routing',
      description:
        'When ON, workers immediately compute detour paths around blocked aisles. When OFF, workers hitting a hazard stall in BLOCKED state.',
    },
    idempotentRetryDlq: {
      title: 'Idempotent Retry + DLQ',
      description:
        'When ON, Ghost Stock short-picks auto-reallocate to alternate bins (DLQ_RECOVERED) and scanner lag impact is dampened by 55%.',
    },
    waveBackpressure: {
      title: 'Wave Backpressure',
      description:
        'Caps active floor work-in-progress at 14 orders during demand spikes, buffering excess intake cleanly until pack stations clear below 12.',
    },
    aisleBlockage: {
      title: 'Aisle Blockage Hazard',
      description:
        'Simulates physical aisle obstructions (spills, stalled forklifts). Drop a random hazard or use Block Mode to click directly on the floorplan.',
    },
    ghostStock: {
      title: 'Ghost Stock / Short-Pick',
      description:
        'Simulates inventory mismatch where a picker arrives at a bin and finds missing stock, triggering a short-pick exception and DLQ event.',
    },
    scannerLatency: {
      title: 'Scanner / WMS API Latency',
      description:
        'Injects a +2200ms confirmation delay at pick faces and pack stations, mimicking degraded handheld scanner or backend API response times.',
    },
    dockDelay: {
      title: 'DOCK-1 Express Carrier Delay',
      description:
        'Holds Express Air departures. Up to 5 orders stage at the dock; once full, backpressure stalls upstream Pack Stations until cleared.',
    },
    flashSale: {
      title: 'Flash Sale 3x Order Surge',
      description:
        'Multiplies incoming order arrival rate by 3x to stress-test picking capacity, aisle congestion, and Wave Backpressure.',
    },
    dlq: {
      title: 'Dead-Letter Queue (DLQ)',
      description:
        'Captures failed pick confirmations and inventory exceptions. Pending entries stall fulfillment until Retry Pending or Idempotent Retry recovers them.',
    },
  },
} as const;

export type GlossaryCategory = 'KPIs' | 'WMS' | 'Chaos & Resilience';

export interface GlossaryItem {
  term: string;
  category: GlossaryCategory;
  shortDef: string;
  whyItMatters: string;
}

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Throughput (UPH)',
    category: 'KPIs',
    shortDef: 'Units Per Hour — projected hourly rate of items picked across the warehouse.',
    whyItMatters: 'Measures raw fulfillment capacity and labor/robotics productivity.',
  },
  {
    term: 'p95 Order Cycle Time',
    category: 'KPIs',
    shortDef: 'The time within which 95% of orders move from intake to outbound shipment.',
    whyItMatters: 'Averages hide tail delays; p95 immediately exposes blocked aisles or pack bottlenecks.',
  },
  {
    term: 'On-Time SLA %',
    category: 'KPIs',
    shortDef: 'Share of orders shipped before carrier cutoff (60s Express, 110s Standard).',
    whyItMatters: 'Missed cutoffs delay same-day/next-day promises and incur carrier penalties.',
  },
  {
    term: 'Single vs. Batch Picking',
    category: 'WMS',
    shortDef: 'Single fulfills 1 order per trip; Batch groups up to 3 orders into one multi-stop trip.',
    whyItMatters: 'Batching amortizes walking distance across orders, boosting UPH under high volume.',
  },
  {
    term: 'Wave Picking',
    category: 'WMS',
    shortDef: 'Buffers incoming orders and releases them in synchronized 12s batches (or manually).',
    whyItMatters: 'Aligns floor picking bursts with carrier pickup schedules and reduces aisle churn.',
  },
  {
    term: 'Zone Picking',
    category: 'WMS',
    shortDef: 'Assigns workers exclusively to Zone A, B, or C; orders consolidate at Pack Stations.',
    whyItMatters: 'Eliminates long cross-warehouse walks and keeps specialists inside one zone.',
  },
  {
    term: 'FIFO vs. FEFO Allocation',
    category: 'WMS',
    shortDef: 'FIFO picks the oldest received lot; FEFO picks the lot with the soonest expiry date.',
    whyItMatters: 'Prevents dead stock (FIFO) and spoilage/waste for consumables (FEFO).',
  },
  {
    term: 'A* & Congestion-Aware A*',
    category: 'WMS',
    shortDef: 'Shortest-path graph search; Congestion A* adds dynamic penalties for busy aisles.',
    whyItMatters: 'Prevents AMRs and pickers from bunching up in the same narrow corridor.',
  },
  {
    term: 'S-Shape Routing',
    category: 'WMS',
    shortDef: 'Classic warehouse heuristic that snakes down aisles end-to-end via cross-aisles.',
    whyItMatters: 'Provides a real-world benchmark to compare traditional walks against shortest-path A*.',
  },
  {
    term: 'ABC Slotting & Auto-Reslot',
    category: 'WMS',
    shortDef: 'Places fastest-selling Class A SKUs closest to Pack Stations and slow Class C SKUs farthest away.',
    whyItMatters: 'Cuts travel distance per order without adding any extra workers or robots.',
  },
  {
    term: 'Ghost Stock / Short-Pick',
    category: 'Chaos & Resilience',
    shortDef: 'WMS expects stock in a bin, but the picker finds missing/damaged units on arrival.',
    whyItMatters: 'Without automated reallocation, orders stall waiting for manual cycle counts.',
  },
  {
    term: 'Dead-Letter Queue (DLQ)',
    category: 'Chaos & Resilience',
    shortDef: 'Isolated queue storing failed pick/confirmation events that could not complete normally.',
    whyItMatters: 'Ensures zero silent order loss—failed events can be retried idempotently or audited.',
  },
  {
    term: 'Idempotent Retry',
    category: 'Chaos & Resilience',
    shortDef: 'Safely retrying a failed pick allocation or API confirmation without double-deducting stock.',
    whyItMatters: 'Essential in distributed WMS microservices when scanners or networks drop.',
  },
  {
    term: 'Wave Backpressure',
    category: 'Chaos & Resilience',
    shortDef: 'Throttles order release when active floor WIP reaches capacity (14 orders), draining smoothly below 12.',
    whyItMatters: 'Stops flash-sale surges from causing floor gridlock and cascading SLA breaches.',
  },
];

export interface ScenarioPlaybook {
  scenarioId: ScenarioId;
  title: string;
  subtitle: string;
  severity: 'normal' | 'surge' | 'chaos';
  whatStartsActive: string[];
  steps: Array<{ title: string; detail: string }>;
  expectedOutcome: string;
}

export const SCENARIO_PLAYBOOKS: ScenarioPlaybook[] = [
  {
    scenarioId: 'BASELINE',
    title: 'Baseline Shift',
    subtitle: 'Steady-state e-commerce benchmarking & WMS optimization',
    severity: 'normal',
    whatStartsActive: [
      '18 orders/min steady intake (30% Express, 70% Standard)',
      'Single-Order picking, FIFO allocation, A* shortest-path routing',
      'Mixed initial slotting drift (Class A/B/C spread across zones)',
    ],
    steps: [
      {
        title: 'Observe Baseline KPIs (15–20s)',
        detail:
          'Let the floor run briefly to establish baseline UPH, Cycle Time, and Avg Pick Travel (m/order).',
      },
      {
        title: 'Visualize Slotting Drift',
        detail:
          'Toggle the ABC Slotting pill on the canvas top-left—notice blue Class A items scattered deep in Zones B & C.',
      },
      {
        title: 'Run Auto-Reslot (ABC)',
        detail:
          'In the Ops tab, click Auto-Reslot (ABC). Watch Class A SKUs move next to Pack Stations and see the % travel savings report.',
      },
      {
        title: 'Verify Lot Rotation in Inspector',
        detail:
          'Switch Allocation from FIFO to FEFO and click any rack bin on the map to see the NEXT lot highlight shift to the soonest Expiry.',
      },
    ],
    expectedOutcome:
      'On-Time SLA stays near 100%, while Auto-Reslot measurably cuts average pick travel distance.',
  },
  {
    scenarioId: 'BLACK_FRIDAY',
    title: 'Black Friday 3x Surge',
    subtitle: 'High-throughput flash-sale load & congestion mitigation',
    severity: 'surge',
    whatStartsActive: [
      'Flash Sale 3x surge active (54 effective orders/min)',
      'Batch Picking (3 orders/trip), FEFO allocation, Congestion-Aware A*',
      'Aisle Congestion Heatmap overlay enabled automatically',
    ],
    steps: [
      {
        title: 'Inspect Hotspots on the Heatmap',
        detail:
          'Watch amber/red corridors form near high-demand racks as the fleet handles 3x order volume.',
      },
      {
        title: 'Compare Single vs. Batch Picking',
        detail:
          'Switch Picking Strategy from Batch back to Single briefly—notice Queued orders climb and Avg Pick Travel jump—then restore Batch.',
      },
      {
        title: 'Optimize Slotting Under Load',
        detail:
          'Run Auto-Reslot (ABC) in the Ops tab to shorten round-trips from Zone A into Pack Stations.',
      },
      {
        title: 'Observe Wave Backpressure',
        detail:
          'When floor WIP hits 14, a "Throttled" badge appears under Throughput—preventing pack station gridlock.',
      },
    ],
    expectedOutcome:
      'Batching + Congestion A* + Wave Backpressure keeps UPH high and protects p95 cycle time during 3x volume.',
  },
  {
    scenarioId: 'CHAOS_DRILL',
    title: 'Chaos Drill (Incident Response)',
    subtitle: 'Diagnose multi-fault outage & verify live self-healing',
    severity: 'chaos',
    whatStartsActive: [
      '2 blocked aisles at (17, 6) & (21, 13) + +2200ms scanner latency',
      '25% Ghost Stock short-pick rate + DOCK-1 Express carrier delay',
      'All 3 Resilience Guardrails initially OFF so failures are visible',
    ],
    steps: [
      {
        title: '1. Diagnose Active Failures (10–15s)',
        detail:
          'Watch workers stall in rose (BLOCKED), DLQ Pending exceptions climb, and DOCK-1 fill to 5/5 staging capacity—stalling Pack Stations.',
      },
      {
        title: '2. Engage Self-Healing Guardrails',
        detail:
          'Open the Chaos tab and click "All On" under Resilience Guardrails. Dynamic Re-routing immediately frees blocked workers, and Idempotent Retry recovers pending DLQ items.',
      },
      {
        title: '3. Clear Carrier Dock Hold',
        detail:
          'Click "DOCK-1 Express Carrier Delay" in Fault Injectors to release the carrier hold—all staged Express orders immediately flush to Shipped.',
      },
      {
        title: '4. Clear Physical Aisle Hazards',
        detail:
          'Click "Clear (2)" under Aisle Blockage (or click the rose hazard tiles in Block Mode) to restore full warehouse throughput.',
      },
    ],
    expectedOutcome:
      'Stalled workers resume picking automatically, pending DLQ drops to 0, and On-Time SLA recovers.',
  },
];
