import type { PortScenarioId } from '../engine/port/types';
import type { PortLessonId } from './portTutorials';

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
  | 'hazmat'
  | 'straddle'
  | 'reach_stacker'
  | 'oog';

export interface PortMachineGuideEntry {
  id: PortMachineIconId;
  plainName: string;
  acronym: string;
  category: PortMachineCategory;
  simStatus?: 'LIVE_IN_SIM' | 'REAL_WORLD_OPS';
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
    simStatus: 'LIVE_IN_SIM',
    whatItLooksLike: 'Amber box marked with an exclamation mark (!T#).',
    whatItDoes: 'Carries regulated chemicals or flammable freight that must stay segregated from general cargo.',
    tip: 'Segregated & Departure-Aware stacking keep Hazmat boxes inside their safe zone.',
  },
  {
    id: 'straddle',
    plainName: 'Straddle Carrier',
    acronym: 'STRADDLE',
    category: 'Yard Fleet',
    simStatus: 'REAL_WORLD_OPS',
    whatItLooksLike: 'Tall leggy steel arch on wheels that walks directly over a single row of containers.',
    whatItDoes: 'Lifts, carries, and stacks boxes directly between quay and yard without needing separate ITV tractors.',
    tip: 'Common at mid-size European and Australian terminals where yard flexibility beats ultra-dense stacking.',
  },
  {
    id: 'reach_stacker',
    plainName: 'Reach Stacker',
    acronym: 'RS',
    category: 'Yard Fleet',
    simStatus: 'REAL_WORLD_OPS',
    whatItLooksLike: 'Heavy industrial truck with a telescoping angled boom and top-lift spreader.',
    whatItDoes: 'Loads railcars, shifts empties in depots, and digs out odd boxes across 2–3 rows deep.',
    tip: 'Priced lower than an RTG gantry and highly maneuverable for intermodal yards and empty depots.',
  },
  {
    id: 'oog',
    plainName: 'Oversized / Flat-Rack Cargo',
    acronym: 'OOG',
    category: 'Container Types',
    simStatus: 'REAL_WORLD_OPS',
    whatItLooksLike: 'Open-top or flat steel deck with yellow-black wide load stripes carrying turbines or yachts.',
    whatItDoes: 'Moves cargo too wide, tall, or heavy to fit inside a standard enclosed 20ft or 40ft container.',
    tip: 'Cannot be stacked normally—must be placed on top tiers or dedicated flat-rack bays with special crane gear.',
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
  | 'Chaos & Resilience'
  | 'Docs & Commercial';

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
  {
    term: 'Bayplan / Stowage Map Message',
    acronym: 'BAPLIE',
    category: 'Docs & Commercial',
    shortDef: 'UN/EDIFACT electronic blueprint listing the exact Bay-Row-Tier position, weight, and cargo type of every box aboard a ship.',
    everydayExample: 'Like a detailed airplane seating chart—except for thousands of steel cargo boxes.',
    whyItMatters: 'Sent before arrival so planners can sequence cranes and confirm ship stability ahead of docking.',
  },
  {
    term: 'Container Announcement Message',
    acronym: 'COPARN',
    category: 'Docs & Commercial',
    shortDef: 'Pre-arrival EDI instruction announcing an export container booking, release order, or pickup authorization.',
    everydayExample: 'Like telling a hotel reception in advance which guests are checking in today.',
    whyItMatters: 'Lets the gatehouse OCR verify trucks automatically instead of turning them away at the booth.',
  },
  {
    term: 'Container Delivery & Condition Report',
    acronym: 'CODECO',
    category: 'Docs & Commercial',
    shortDef: 'EDI message sent by the terminal to the shipping line whenever a box physically enters or exits the gate.',
    everydayExample: 'An instant delivery scan notification confirming a parcel crossed the depot door.',
    whyItMatters: 'Keeps carrier billing, tracking websites, and Free Time / Demurrage clocks synchronized in real time.',
  },
  {
    term: 'Verified Gross Mass',
    acronym: 'VGM (SOLAS)',
    category: 'Docs & Commercial',
    shortDef: 'Legally certified total weight of a loaded container (cargo + box tare) required before a vessel may load it.',
    everydayExample: 'Weighing checked luggage at the airport counter before it enters the cargo hold.',
    whyItMatters: 'Prevents overloaded upper tiers, collapsed stacks at sea, and dangerous vessel listing.',
  },
  {
    term: 'Equipment Interchange Report',
    acronym: 'EIR',
    category: 'Docs & Commercial',
    shortDef: 'Legal gate receipt documenting container ID, chassis, seal number, timestamp, and any existing physical damage.',
    everydayExample: 'The walk-around scratch-and-dent diagram you sign when picking up a rental car.',
    whyItMatters: 'Transfers liability cleanly between the terminal, shipping line, and trucking company.',
  },
  {
    term: 'Pilotage & Mooring',
    category: 'Machines',
    shortDef: 'Local harbor pilots guide mega-ships through narrow channels while tugboats push them flush and line handlers tie mooring ropes.',
    everydayExample: 'Like a local valet parking your oversized RV in a tight spot while helpers tie it down.',
    whyItMatters: 'Container ships have massive windage and momentum; safe mooring protects the quay wall and cranes.',
  },
  {
    term: 'Twistlocks & Lashing',
    category: 'Machines',
    shortDef: 'Steel corner locking pins (twistlocks) and diagonal tension rods/turnbuckles securing stacked containers on deck.',
    everydayExample: 'Heavy-duty bungee straps and corner latches locking crates inside a moving pickup truck.',
    whyItMatters: 'Lashing gangs must unlock them before cranes start—and re-lock every loaded tier before sailing.',
  },
  {
    term: 'Stowage & Bay-Row-Tier Addressing',
    category: 'TOS Strategies',
    shortDef: '3D ship coordinate map (Bay = front-to-back, Row = side-to-side, Tier = height) optimizing stability and discharge order.',
    everydayExample: 'Like Battleship coordinates combined with a multi-floor parking garage.',
    whyItMatters: 'Prevents overstowing next-port boxes and keeps heavy containers low to stabilize the hull.',
  },
  {
    term: 'Transshipment',
    acronym: 'T/S',
    category: 'TOS Strategies',
    shortDef: 'Containers transferred from one ocean ship ("mother") through a yard buffer onto a connecting ship ("feeder") without exiting the gate.',
    everydayExample: 'Making a connecting flight inside an international hub airport.',
    whyItMatters: 'Powers global hub ports like Singapore, Rotterdam, and Busan where most boxes never touch local roads.',
  },
  {
    term: 'Reefer Pre-Trip Inspection',
    acronym: 'PTI',
    category: 'Chaos & Resilience',
    shortDef: 'Diagnostic check verifying a refrigerated container’s compressor, thermostat, cleanliness, and seal before cargo loading.',
    everydayExample: 'Testing a camping fridge and door gasket before filling it with frozen groceries.',
    whyItMatters: 'Prevents spoiled pharmaceuticals or produce mid-ocean where repairs are far harder.',
  },
  {
    term: 'Dangerous Goods Code',
    acronym: 'IMDG',
    category: 'Chaos & Resilience',
    shortDef: 'International Maritime Dangerous Goods rules governing labeling, documentation, and mandatory separation of hazardous cargo.',
    everydayExample: 'Storing fireworks and cleaning bleach far apart from food and open sparks.',
    whyItMatters: 'Prevents chemical fires or toxic leaks inside dense container stacks and aboard vessels.',
  },
  {
    term: 'Out-of-Gauge Cargo',
    acronym: 'OOG',
    category: 'Machines',
    shortDef: 'Freight taller, wider, or longer than a standard enclosed box, shipped on open-top or flat-rack steel platforms.',
    everydayExample: 'Hauling a wide bulldozer or yacht frame on an open flatbed with wide-load warning flags.',
    whyItMatters: 'Requires special over-height crane frames and cannot sit underneath standard container stacks.',
  },
  {
    term: 'Demurrage vs. Detention',
    acronym: 'D&D',
    category: 'Docs & Commercial',
    shortDef: 'Demurrage charges for keeping a container inside the port past free days; Detention charges for returning the empty box late outside the port.',
    everydayExample: 'Airport long-term parking fees (Demurrage) vs. late rental-car return fees (Detention).',
    whyItMatters: 'Encourages fast cargo pickup and quick empty returns so yards never fill to gridlock.',
  },
  {
    term: 'Container Freight Station & Empty Depot',
    acronym: 'CFS / M&R',
    category: 'Docs & Commercial',
    shortDef: 'CFS consolidates or strips shared LCL shipments; Empty Depots inspect, wash, repair (M&R), and store idle empty boxes.',
    everydayExample: 'A shared moving van hub (CFS) and a car-wash/body shop for returning rental boxes (Empty Depot).',
    whyItMatters: 'Allows small businesses to share a container and keeps healthy empty supply ready for exporters.',
  },
  {
    term: 'Cold Ironing (AMP) & Bunkering',
    acronym: 'AMP',
    category: 'Machines',
    shortDef: 'Cold Ironing plugs docked ships into dockside shore electricity so diesel engines turn off; Bunkering refuels vessels via barge or truck.',
    everydayExample: 'Plugging an RV into a campground outlet while a fuel truck tops off the tank.',
    whyItMatters: 'Cuts harbor air pollution dramatically while preparing ships for their next ocean leg.',
  },
];

export type PortLifecycleStage =
  | 'Waterside & Berth'
  | 'Quay & Stowage'
  | 'Yard & Special Cargo'
  | 'Gate, Customs & Commercial';

export interface PortLifecycleOperation {
  id: string;
  stepOrder: number;
  stage: PortLifecycleStage;
  title: string;
  codes: string[];
  simStatus: 'LIVE_IN_SIM' | 'REAL_WORLD_OPS';
  ownerRole: string;
  plainSummary: string;
  everydayAnalogy: string;
  keyCheck: string;
  relatedLessonId?: PortLessonId;
}

export const PORT_LIFECYCLE_OPERATIONS: PortLifecycleOperation[] = [
  {
    id: 'pre_arrival_edi',
    stepOrder: 1,
    stage: 'Waterside & Berth',
    title: 'Pre-Arrival Digital Handshake & VGM',
    codes: ['BAPLIE', 'COPARN', 'SOLAS VGM'],
    simStatus: 'REAL_WORLD_OPS',
    ownerRole: 'Shipping Line & TOS Planner',
    plainSummary:
      'Before a ship even enters the harbor, electronic files arrive listing every box on board, export bookings, customs flags, and SOLAS-verified weights (VGM).',
    everydayAnalogy:
      'Sending a hotel your guest list, allergies, and luggage count before the tour bus pulls up.',
    keyCheck: 'Containers lacking a verified VGM are legally barred from loading onto the vessel.',
    relatedLessonId: 'stowage_lashing',
  },
  {
    id: 'pilotage_mooring',
    stepOrder: 2,
    stage: 'Waterside & Berth',
    title: 'Pilotage, Tugs, Fairway & Mooring',
    codes: ['ETA', 'Berth Window', 'Bollards'],
    simStatus: 'LIVE_IN_SIM',
    ownerRole: 'Marine Pilot & Mooring Gang',
    plainSummary:
      'A local harbor pilot guides the ship through the one-way fairway while tugs ease it sideways into its berth pocket and crews tie heavy mooring lines to bollards.',
    everydayAnalogy:
      'A local harbor valet steering an oversized RV cleanly into a tight dockside bay and securing it.',
    keyCheck: 'Confirm berth clearance and fairway right-of-way so arriving and departing ships never cross.',
    relatedLessonId: 'berthing',
  },
  {
    id: 'unlashing_twistlocks',
    stepOrder: 3,
    stage: 'Quay & Stowage',
    title: 'Unlashing, Twistlocks & Gangway Safety',
    codes: ['Twistlocks', 'Lashing Rods', 'Turnbuckles'],
    simStatus: 'REAL_WORLD_OPS',
    ownerRole: 'Stevedore Lashing Gang',
    plainSummary:
      'Once moored and gangways are secured, lashing crews climb aboard to loosen diagonal steel rods and unlock corner twistlocks holding deck boxes together.',
    everydayAnalogy:
      'Unbuckling every strap on a roof rack before you start lifting suitcases down.',
    keyCheck: 'Cranes cannot safely hoist deck tiers until lashing clearance is signed off.',
    relatedLessonId: 'stowage_lashing',
  },
  {
    id: 'sts_discharge_dual',
    stepOrder: 4,
    stage: 'Quay & Stowage',
    title: 'STS Discharge, Loading & Dual-Cycling',
    codes: ['STS', 'GMPH', 'Dual-Cycle'],
    simStatus: 'LIVE_IN_SIM',
    ownerRole: 'STS Crane Operators',
    plainSummary:
      'Rail-mounted quay cranes lift import boxes off the ship and load export boxes back aboard—pairing both moves in one swing under Dual-Cycling.',
    everydayAnalogy:
      'Taking out the trash and grabbing groceries on the return walk instead of walking empty.',
    keyCheck: 'Watch Gross Moves Per Hour (GMPH) and keep cranes healthy during high winds or faults.',
    relatedLessonId: 'sts_cranes',
  },
  {
    id: 'vessel_stowage',
    stepOrder: 5,
    stage: 'Quay & Stowage',
    title: 'Vessel Stowage & Stability Planning',
    codes: ['Bay-Row-Tier', 'Stack Weight', 'Overstow'],
    simStatus: 'REAL_WORLD_OPS',
    ownerRole: 'Vessel Stowage Planner',
    plainSummary:
      'Planners build a 3D map balancing port-to-starboard weight, placing heavier containers low in the bay and next-port discharge cargo on top.',
    everydayAnalogy:
      'Packing heavy books at the bottom of a backpack and putting what you need first right on top.',
    keyCheck: 'Prevent overstowing (blocking earlier ports’ cargo) and keep deck stacks within weight limits.',
    relatedLessonId: 'stowage_lashing',
  },
  {
    id: 'yard_haulage_stacking',
    stepOrder: 6,
    stage: 'Yard & Special Cargo',
    title: 'Road Haulage, 3D Yard Stacking & Grooming',
    codes: ['ITV/AGV', 'RTG/RMG', 'Rehandles'],
    simStatus: 'LIVE_IN_SIM',
    ownerRole: 'Yard Ops & TOS Dispatcher',
    plainSummary:
      'Shuttles travel strictly along paved roads to deliver boxes to yard blocks where RTG/RMG gantries stack them 4–5 high using Departure-Aware rules.',
    everydayAnalogy:
      'Organizing a tight outdoor closet so tomorrow’s jacket sits on top rather than buried at the bottom.',
    keyCheck: 'Run Groom Stacks to cut wasted reshuffles (Rehandle Rate %) before peak trucks arrive.',
    relatedLessonId: 'stacking',
  },
  {
    id: 'transshipment_hub',
    stepOrder: 7,
    stage: 'Yard & Special Cargo',
    title: 'Transshipment Buffer (Mother → Feeder)',
    codes: ['T/S', 'Rollover Risk', 'Feeder Connect'],
    simStatus: 'REAL_WORLD_OPS',
    ownerRole: 'Transshipment Coordinator',
    plainSummary:
      'Hub terminals hold connecting boxes in temporary yard buffers so they transfer directly from mega "mother" ships onto smaller regional "feeder" vessels.',
    everydayAnalogy:
      'Connecting luggage moving from an international jet to a regional plane inside one airport.',
    keyCheck: 'Track connecting feeder cutoffs tightly to avoid cargo rollovers onto next week’s sailing.',
    relatedLessonId: 'transshipment_depot',
  },
  {
    id: 'special_cargo_pti',
    stepOrder: 8,
    stage: 'Yard & Special Cargo',
    title: 'Reefer PTI, IMDG Hazmat & OOG Cargo',
    codes: ['Reefer PTI', 'IMDG', 'OOG Flat-Rack'],
    simStatus: 'LIVE_IN_SIM',
    ownerRole: 'Reefer Tech & Safety Officer',
    plainSummary:
      'Frozen cargo plugs into powered racks after a Pre-Trip Inspection (PTI); hazardous goods follow IMDG segregation; oversized OOG cargo rides flat-racks.',
    everydayAnalogy:
      'Testing a freezer plug, separating chemicals from food, and giving wide loads their own lane.',
    keyCheck: 'Restore Reefer shore power before temps rise above -14°C and isolate IMDG classes.',
    relatedLessonId: 'reefer_customs',
  },
  {
    id: 'empty_depot_cfs',
    stepOrder: 9,
    stage: 'Yard & Special Cargo',
    title: 'Empty Container Depot, M&R & CFS',
    codes: ['Empty Depot', 'M&R', 'CFS LCL'],
    simStatus: 'REAL_WORLD_OPS',
    ownerRole: 'Depot & CFS Manager',
    plainSummary:
      'Empty boxes go to dedicated depots for cleaning, repair (M&R), and grading, while Container Freight Stations (CFS) stuff or strip shared LCL cargo.',
    everydayAnalogy:
      'A wash-and-repair bay for returning moving crates alongside a sorting room for shared boxes.',
    keyCheck: 'Maintain steady empty supply so exporters always have clean, seaworthy boxes ready.',
    relatedLessonId: 'transshipment_depot',
  },
  {
    id: 'customs_xray_edi',
    stepOrder: 10,
    stage: 'Gate, Customs & Commercial',
    title: 'Customs EDI Clearance & X-Ray Inspection',
    codes: ['Customs EDI', 'DLQ', 'VACIS / X-Ray'],
    simStatus: 'LIVE_IN_SIM',
    ownerRole: 'Customs Broker & Security',
    plainSummary:
      'Authorities screen manifests electronically via EDI and pull flagged boxes through high-energy X-ray arches (VACIS) before releasing them to inland roads.',
    everydayAnalogy:
      'Passport control plus baggage X-ray before stepping out into the arrival hall.',
    keyCheck: 'Keep Idempotent EDI Retry + DLQ enabled so network hiccups never drop clearance records.',
    relatedLessonId: 'eir_demurrage',
  },
  {
    id: 'gate_eir_demurrage',
    stepOrder: 11,
    stage: 'Gate, Customs & Commercial',
    title: 'Gatehouse OCR, EIR Liability & Demurrage/Detention',
    codes: ['EIR', 'CODECO', 'TAS', 'Demurrage', 'Detention'],
    simStatus: 'REAL_WORLD_OPS',
    ownerRole: 'Gatehouse & Commercial Ops',
    plainSummary:
      'Trucks arrive in TAS-scheduled slots, pass OCR cameras, verify seals, and receive a legal EIR receipt that logs damage and fires CODECO & Demurrage/Detention clocks.',
    everydayAnalogy:
      'Signing a rental-car scratch inspection sheet with timed return deadlines to avoid late fees.',
    keyCheck: 'Keep TAS Backpressure ON during 3× surges to protect Truck Turn Time (TTT).',
    relatedLessonId: 'eir_demurrage',
  },
  {
    id: 'intermodal_cold_ironing',
    stepOrder: 12,
    stage: 'Gate, Customs & Commercial',
    title: 'Intermodal Rail, Cold Ironing (AMP) & Bunkering',
    codes: ['Rail Spur', 'AMP', 'Bunkering'],
    simStatus: 'LIVE_IN_SIM',
    ownerRole: 'Rail & Marine Services',
    plainSummary:
      'Bulk export trains load directly along the terminal rail spur while docked vessels plug into clean shore electricity (AMP) or refuel via bunker barges.',
    everydayAnalogy:
      'Loading suitcases onto one express train while plugging an RV into campground power to refuel.',
    keyCheck: 'Balance rail consist cutoffs with road haulage so trains depart on time with zero lost boxes.',
    relatedLessonId: 'gate_rail',
  },
];
