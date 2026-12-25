import type { PortScenarioId } from '../engine/port/types';

export interface PortTooltipEntry {
  title: string;
  description: string;
}

export const PORT_TOOLTIPS = {
  kpis: {
    gmph: {
      title: 'Gross Moves Per Hour (GMPH)',
      description:
        'Total container lifts per hour across STS quay cranes, gate transfers, and rail. Higher GMPH means faster vessel turnarounds.',
    },
    berthSla: {
      title: 'Berth SLA Compliance',
      description:
        'Percentage of vessels that finished discharging all imports and sailed before their carrier cutoff deadline.',
    },
    rehandleRate: {
      title: 'Yard Rehandle Rate',
      description:
        'Share of moves wasted lifting non-target containers out of the way to reach a buried box below. Lower is dramatically better.',
    },
    truckTurn: {
      title: 'Truck Turn Time (TTT)',
      description:
        'Average seconds a drayage truck spends inside the port from Gate-In OCR to Gate-Out exit.',
    },
    yardUtil: {
      title: 'Yard Utilization & Exceptions',
      description:
        'Occupied container stack tiers vs. total yard capacity, alongside active chaos incidents and pending Customs EDI DLQ entries.',
    },
  },
  stacking: {
    NEAREST: {
      title: 'Nearest Slot Stacking',
      description:
        'Drops every container into the closest open stack. Fast initial placement, but mixes flows and buries urgent boxes.',
    },
    SEGREGATED: {
      title: 'Segregated Block Stacking',
      description:
        'Routes Imports, Exports, Reefers, and Hazmat into dedicated blocks to reduce mix-ups and meet safety rules.',
    },
    DEPARTURE_AWARE: {
      title: 'Departure-Aware Stacking',
      description:
        'Matches block rules AND places earlier-departure containers on top so urgent boxes can be picked with zero rehandles.',
    },
  },
  cranes: {
    FIFO_BERTH: {
      title: 'FIFO Single-Cycle',
      description:
        'STS cranes complete one import discharge or one export load per cycle in arrival order.',
    },
    SHORTEST_TURNAROUND: {
      title: 'Shortest Turnaround',
      description:
        'Optimizes crane swing speed to clear docked vessels inside tight carrier windows.',
    },
    DUAL_CYCLING: {
      title: 'Dual-Cycling STS',
      description:
        'Pairs an import discharge with an export load in the same crane swing—eliminating empty return trips.',
    },
  },
  pooling: {
    DEDICATED: {
      title: 'Dedicated Berth ITVs',
      description:
        'Each yard tractor only serves its home berth. Simple, but leaves idle tractors stranded during uneven demand.',
    },
    POOLED: {
      title: 'Pooled Terminal Dispatch',
      description:
        'Any idle tractor/AGV dynamically serves the closest active STS crane or rail consist, reducing empty travel.',
    },
  },
  guardrails: {
    dynamicCraneRebalance: {
      title: 'Dynamic Crane & ITV Rebalancing',
      description:
        'Softens high-wind delays and lets neighboring cranes and idle tractors absorb faulted berth work automatically.',
    },
    idempotentEdiRetryDlq: {
      title: 'Idempotent Customs EDI Retry + DLQ',
      description:
        'Queues failed customs messages during EDI outages and retries them safely with zero duplicate clearances.',
    },
    tasAppointmentBackpressure: {
      title: 'TAS Gate Backpressure',
      description:
        'Truck Appointment System caps concurrent inside-gate trucks during 3× surges to protect Truck Turn Time.',
    },
  },
} satisfies Record<string, Record<string, PortTooltipEntry>>;

export type PortMachineCategory =
  | 'Sea & Quay'
  | 'Yard Fleet'
  | 'Inland'
  | 'Container Types';

export type PortMachineIconId =
  | 'ship'
  | 'sts'
  | 'rtg_rmg'
  | 'itv'
  | 'agv'
  | 'drayage'
  | 'rail'
  | 'dry_teu'
  | 'reefer'
  | 'hazmat';

export interface PortMachineGuideEntry {
  id: PortMachineIconId;
  plainName: string;
  acronym: string;
  category: PortMachineCategory;
  whatItLooksLike: string;
  whatItDoes: string;
  tip: string;
}

export const PORT_MACHINES_GUIDE: PortMachineGuideEntry[] = [
  {
    id: 'ship',
    plainName: 'Container Ship',
    acronym: 'Vessel',
    category: 'Sea & Quay',
    whatItLooksLike: 'Dark navy hull with red waterline, white aft bridge & colored deck bays.',
    whatItDoes: 'Carries hundreds of import and export steel boxes between global ports on strict deadlines.',
    tip: 'Ships travel east in the Outer Fairway and slide vertically down into Berth Pockets—never overlapping.',
  },
  {
    id: 'sts',
    plainName: 'Dockside Quay Crane',
    acronym: 'STS (Ship-to-Shore)',
    category: 'Sea & Quay',
    whatItLooksLike: 'Tall orange lattice boom spanning from the quay wall out over the ship.',
    whatItDoes: 'Unloads import boxes from the ship deck and loads export boxes back aboard.',
    tip: 'Enable Dual-Cycling so STS cranes work both directions in a single swing.',
  },
  {
    id: 'rtg_rmg',
    plainName: 'Yard Stacking Gantry',
    acronym: 'RTG / RMG',
    category: 'Yard Fleet',
    whatItLooksLike: 'Wide amber (RTG tires) or indigo (RMG rail) H-frame straddling each storage block.',
    whatItDoes: 'Stacks arriving boxes up to 4–5 high and digs out buried boxes when trucks need them.',
    tip: 'Use Groom Stacks to keep urgent boxes on top so the gantry wastes fewer reshuffles.',
  },
  {
    id: 'itv',
    plainName: 'Terminal Yard Tractor',
    acronym: 'ITV',
    category: 'Yard Fleet',
    whatItLooksLike: 'White cab with blue windshield, amber roof beacon & dark flatbed trailer.',
    whatItDoes: 'Hauls containers strictly along painted terminal roads between quay cranes and yard blocks.',
    tip: 'Switch from Dedicated to Pooled Dispatch to balance tractors across busy berths.',
  },
  {
    id: 'agv',
    plainName: 'Driverless Robot Shuttle',
    acronym: 'AGV',
    category: 'Yard Fleet',
    whatItLooksLike: 'Indigo autonomous platform with 4 yellow corner lidar beacons & white arrow.',
    whatItDoes: 'Replaces human ITVs in the Automated RMG hub with faster continuous routing.',
    tip: 'Available inside the Automated RMG layout alongside 5-tier rail gantries.',
  },
  {
    id: 'drayage',
    plainName: 'Highway Semi-Truck',
    acronym: 'Drayage',
    category: 'Inland',
    whatItLooksLike: 'Dark articulated semi-cab hauling a container chassis through OCR gate booths.',
    whatItDoes: 'Brings export cargo from factories and takes cleared import boxes to inland warehouses.',
    tip: 'Watch Truck Turn Time (TTT)—keep TAS Backpressure ON during 3× gate surges.',
  },
  {
    id: 'rail',
    plainName: 'Intermodal Freight Train',
    acronym: 'Rail Spur',
    category: 'Inland',
    whatItLooksLike: 'Locomotive with amber stripe pulling 4 coupled container flatcars.',
    whatItDoes: 'Moves large batches of export boxes inland cleanly without crowding the highway gate.',
    tip: 'Active in Intermodal Gateway and Automated RMG layouts.',
  },
  {
    id: 'dry_teu',
    plainName: 'Standard Steel Boxes',
    acronym: '20FT / 40FT · TEU',
    category: 'Container Types',
    whatItLooksLike: 'Blue (Import), Teal/Green (Export), or Slate (Empty) corrugated rectangles marked T1–T5.',
    whatItDoes: '1 TEU equals one 20-foot box; one 40-foot box equals 2 TEU.',
    tip: 'The T-number shows how many containers are stacked vertically in that slot.',
  },
  {
    id: 'reefer',
    plainName: 'Refrigerated Cold Box',
    acronym: 'Reefer (*)',
    category: 'Container Types',
    whatItLooksLike: 'Cyan box marked with an asterisk (*T#) sitting inside the powered Reefer block.',
    whatItDoes: 'Keeps food and medicine frozen at -18°C using continuous dockside shore power.',
    tip: 'Turns pulsing red above -14°C if shore power trips—click RESTORE PWR immediately!',
  },
  {
    id: 'hazmat',
    plainName: 'Hazardous Cargo Box',
    acronym: 'Hazmat (!)',
    category: 'Container Types',
    whatItLooksLike: 'Amber box marked with an exclamation mark (!T#).',
    whatItDoes: 'Carries regulated chemicals or flammable freight that must stay segregated from general cargo.',
    tip: 'Segregated & Departure-Aware stacking keep Hazmat boxes inside their safe zone.',
  },
];

export interface PortScenarioPlaybook {
  scenarioId: PortScenarioId;
  title: string;
  subtitle: string;
  severity: 'steady' | 'surge' | 'chaos';
  whatStartsActive: string[];
  steps: Array<{ title: string; detail: string }>;
  expectedOutcome: string;
}

export const PORT_SCENARIO_PLAYBOOKS: PortScenarioPlaybook[] = [
  {
    scenarioId: 'BASELINE',
    title: 'Baseline Shift',
    subtitle: 'Steady ocean calls and balanced gate truck traffic',
    severity: 'steady',
    whatStartsActive: [
      'Normal vessel arrivals & 5 drayage trucks/min',
      'Segregated block stacking & FIFO single-cycle cranes',
      'All 3 self-healing guardrails turned ON',
    ],
    steps: [
      {
        title: 'Inspect a yard stack',
        detail:
          'Click any T2–T3 container stack on the map to see vertical tiers from Top down to Tier 1.',
      },
      {
        title: 'Compare stacking policies',
        detail:
          'Try Scramble in TOS Ops, watch buried urgent boxes spike, then click Groom Stacks to fix them instantly.',
      },
      {
        title: 'Boost throughput',
        detail:
          'Switch cranes to Dual-Cycling and ITVs to Pooled Dispatch to see GMPH climb.',
      },
    ],
    expectedOutcome:
      'High Berth SLA (≥ 95%), low Rehandle Rate (≤ 12%), and smooth gate turnaround.',
  },
  {
    scenarioId: 'PEAK_SEASON',
    title: 'Peak Season (3× Gate Surge)',
    subtitle: 'Holiday retail rush floods the landside gatehouse',
    severity: 'surge',
    whatStartsActive: [
      '3× Drayage truck surge active immediately',
      'Stacking starts on NEAREST (high rehandle risk!)',
      'Higher baseline arrival rate (10/min)',
    ],
    steps: [
      {
        title: 'Protect the gatehouse',
        detail:
          'Verify TAS Gate Backpressure is ON inside Chaos so trucks queue cleanly without gridlock.',
      },
      {
        title: 'Fix stacking & groom',
        detail:
          'Switch Yard Stacking from Nearest to Departure-Aware and click Groom Stacks.',
      },
      {
        title: 'Turn vessels faster',
        detail:
          'Turn on Dual-Cycling STS + Pooled ITVs to clear ships ahead of cutoff.',
      },
    ],
    expectedOutcome:
      'Controlled Truck Turn Time and sharply reduced Rehandles despite 3× truck volume.',
  },
  {
    scenarioId: 'TYPHOON_DRILL',
    title: 'Typhoon Drill (All Faults)',
    subtitle: 'Multi-incident stress test with guardrails turned OFF',
    severity: 'chaos',
    whatStartsActive: [
      'High Wind berth slowdown + 1 faulted STS crane',
      'Customs EDI gateway offline (DLQ filling up)',
      'Reefer shore power tripped + all 3 guardrails OFF',
    ],
    steps: [
      {
        title: 'Enable all 3 guardrails',
        detail:
          'Open the Chaos tab and click All ON (Crane Rebalance, EDI Retry + DLQ, TAS Backpressure).',
      },
      {
        title: 'Resolve live map alerts',
        detail:
          'Click the pulsing rose badges (or locate them via the Left Monitor) to repair the crane, restore Reefer power, and restart EDI.',
      },
      {
        title: 'Drain the DLQ',
        detail:
          'Click Retry Pending under EDI DLQ once the gateway recovers to clear trapped customs boxes.',
      },
    ],
    expectedOutcome:
      'Zero pending DLQ entries, Reefer temperatures cooling back to -18°C, and full crane recovery.',
  },
];

export type PortGlossaryCategory =
  | 'Machines'
  | 'KPIs'
  | 'TOS Strategies'
  | 'Chaos & Resilience';

export interface PortGlossaryItem {
  term: string;
  acronym?: string;
  category: PortGlossaryCategory;
  shortDef: string;
  everydayExample: string;
  whyItMatters: string;
}

export const PORT_GLOSSARY_ITEMS: PortGlossaryItem[] = [
  {
    term: 'Twenty-Foot Equivalent Unit',
    acronym: 'TEU',
    category: 'KPIs',
    shortDef: 'The standard unit for counting shipping containers: a 20ft box = 1 TEU, a 40ft box = 2 TEU.',
    everydayExample: 'Like counting drinks in standard cans so big and small bottles compare fairly.',
    whyItMatters: 'Lets ports measure ship capacity, rail loads, and total volume accurately.',
  },
  {
    term: 'Terminal Operating System',
    acronym: 'TOS',
    category: 'TOS Strategies',
    shortDef: 'The control-tower software that assigns berths, cranes, yard slots, tractors, and gate appointments.',
    everydayExample: 'Like air-traffic control—except for ships, cranes, and thousands of steel boxes.',
    whyItMatters: 'Coordinates every moving machine so ships sail on time without collisions or gridlock.',
  },
  {
    term: 'Ship-to-Shore Crane',
    acronym: 'STS',
    category: 'Machines',
    shortDef: 'Giant rail-mounted dockside crane that lifts containers directly between ship bays and the quay apron.',
    everydayExample: 'A massive dockside claw machine.',
    whyItMatters: 'Usually the primary bottleneck deciding how fast a vessel finishes unloading.',
  },
  {
    term: 'Yard Stacking Gantry',
    acronym: 'RTG / RMG',
    category: 'Machines',
    shortDef: 'Bridge crane straddling container rows to stack and retrieve boxes vertically (RTG uses rubber tires; RMG runs on rails).',
    everydayExample: 'An overhead moving bridge inside a giant outdoor parking garage for boxes.',
    whyItMatters: 'Controls stack height and executes every reshuffle (rehandle) inside the yard.',
  },
  {
    term: 'Internal Transfer Vehicle / Automated Guided Vehicle',
    acronym: 'ITV / AGV',
    category: 'Machines',
    shortDef: 'Shuttle vehicles carrying containers along paved terminal roads between quay cranes, yard blocks, and rail.',
    everydayExample: 'Airport luggage tugs driving between planes and terminals.',
    whyItMatters: 'Keeps STS cranes fed so giant quay cranes never sit idle waiting for a ride.',
  },
  {
    term: 'Drayage Truck',
    acronym: 'DRAY',
    category: 'Machines',
    shortDef: 'External highway semi-truck hauling containers a short distance between the port gate and inland warehouses.',
    everydayExample: 'A local delivery driver picking up your package at the main freight hub.',
    whyItMatters: 'Links maritime ocean shipping to regional stores and fulfillment warehouses.',
  },
  {
    term: 'Intermodal Rail Spur',
    acronym: 'RAIL',
    category: 'Machines',
    shortDef: 'Train track running into the terminal so flatcars can load stacks of export boxes directly.',
    everydayExample: 'Carrying 50 suitcases on one train instead of 50 separate taxis.',
    whyItMatters: 'Moves high volume inland cleanly without clogging highway gate lanes.',
  },
  {
    term: 'Gross Moves Per Hour',
    acronym: 'GMPH',
    category: 'KPIs',
    shortDef: 'Projected number of container lifts completed per hour across cranes, gates, and rail.',
    everydayExample: 'Like checkout items scanned per hour at a busy supermarket.',
    whyItMatters: 'Primary productivity metric for shipping lines choosing which port to call.',
  },
  {
    term: 'Rehandle (Reshuffle)',
    category: 'KPIs',
    shortDef: 'Any wasted gantry lift spent moving a blocking container out of the way to reach a box buried underneath.',
    everydayExample: 'Pulling 3 suitcases out of a trunk just to reach the one on the bottom.',
    whyItMatters: 'High rehandle rates waste crane time, energy, and slow down truck pickups.',
  },
  {
    term: 'Berth SLA & Cutoff',
    acronym: 'SLA',
    category: 'KPIs',
    shortDef: 'Share of vessels that finish discharging and depart before their scheduled carrier cutoff timer hits zero.',
    everydayExample: 'Making sure a flight finishes boarding before its departure slot expires.',
    whyItMatters: 'Missing a berth window cascades delays across every downstream port on a ship’s route.',
  },
  {
    term: 'Truck Turn Time',
    acronym: 'TTT',
    category: 'KPIs',
    shortDef: 'Average time a highway truck spends inside the port from Gate-In OCR to Gate-Out exit.',
    everydayExample: 'Total minutes spent inside a drive-thru from ordering to pulling away.',
    whyItMatters: 'Lower turn times mean happier truckers, lower fees, and zero highway queues.',
  },
  {
    term: 'Departure-Aware Stacking',
    category: 'TOS Strategies',
    shortDef: 'Places containers by block type AND keeps earlier-departure boxes on top of later-departure ones.',
    everydayExample: 'Packing tomorrow’s outfit on top of the suitcase instead of at the very bottom.',
    whyItMatters: 'Slashes wasted reshuffles dramatically compared to Nearest-slot stacking.',
  },
  {
    term: 'Yard Grooming (Housekeeping)',
    category: 'TOS Strategies',
    shortDef: 'Reorders messy stacks during quiet moments so buried urgent containers move back to the top tier.',
    everydayExample: 'Tidying up your fridge or closet before guests arrive.',
    whyItMatters: 'Prevents surprise rehandle spikes when peak-hour trucks arrive.',
  },
  {
    term: 'Dual-Cycling',
    category: 'TOS Strategies',
    shortDef: 'Combining an import unload and an export load inside one STS crane loop instead of swinging back empty.',
    everydayExample: 'Taking the trash out and bringing groceries back in one trip.',
    whyItMatters: 'Can dramatically boost GMPH and shorten vessel berth stays.',
  },
  {
    term: 'Reefer & Hazmat Segregation',
    category: 'Chaos & Resilience',
    shortDef: 'Special storage rules: powered racks for frozen food/medicine (-18°C) and isolated zones for hazardous goods.',
    everydayExample: 'Keeping ice cream in the freezer and cleaning supplies away from food.',
    whyItMatters: 'Prevents cargo spoilage during power trips and protects terminal safety.',
  },
  {
    term: 'Customs EDI Retry + DLQ & TAS Backpressure',
    acronym: 'DLQ / TAS',
    category: 'Chaos & Resilience',
    shortDef: 'EDI Retry replays failed customs messages safely from a Dead-Letter Queue; TAS caps concurrent gate trucks during surges.',
    everydayExample: 'Retrying a declined card safely once Wi-Fi returns—and handing out timed tickets during a concert rush.',
    whyItMatters: 'Mirrors production distributed-systems patterns (Kafka DLT + API rate limiting) so outages never stall the port.',
  },
];
