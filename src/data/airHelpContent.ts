import type { AirScenarioId } from '../engine/air/types';

export const AIR_TOOLTIPS = {
  kpis: {
    uldsPerHour: {
      title: 'Cargo Throughput (ULDs/hr)',
      description:
        'Rolling hourly pace of Unit Load Devices (PMC pallets, AKE containers, RKN pharma units) handled across main-deck and belly loaders.',
    },
    turnaroundSla: {
      title: 'Flight Turnaround SLA',
      description:
        'Percentage of departed freighters pushed back within their scheduled time of departure (STD) slot window.',
    },
    screeningDwell: {
      title: 'Security & Customs Dwell',
      description:
        'Average seconds outbound air cargo waits in X-Ray screening / ETD hold before receiving SPX clearance.',
    },
    coldChain: {
      title: 'CEIV Cold-Chain Integrity',
      description:
        'Percentage of active RKN pharma ULDs kept safely inside the +2°C to +8°C temperature corridor.',
    },
    truckTurn: {
      title: 'Landside Truck Turnaround',
      description:
        'Average time forwarder box trucks and reefer semis spend from TDAS gate entry to departure toward Oscorp Warehouses.',
    },
  },
  controls: {
    standDispatch: {
      title: 'Stand & Loader Dispatch',
      description:
        'Prioritizes arriving freighters by FIFO arrival order, Earliest STD departure cutoff, or high-priority Pharma/Valuable cargo.',
    },
    bayAllocation: {
      title: 'ETV & Bay Allocation',
      description:
        'Nearest drops ULDs fastest; Zone-Segregated isolates RKN Pharma, DGR/VAL, and Export stages; Flight-Wave optimizes export cutoff proximity.',
    },
    screeningPolicy: {
      title: 'Security Screening Policy',
      description:
        'Standard queues all pallets equally. SPX Fast-Track lets vetted Known-Consignor freight bypass the queue. Load-Balanced avoids alarmed tunnels.',
    },
  },
};

export type AirLifecycleStage =
  | 'ORIGIN_AIRSIDE'
  | 'RAMP_ULD'
  | 'CARGO_HALL'
  | 'SECURITY_CUSTOMS';

export interface AirLifecycleOperation {
  id: string;
  step: number;
  title: string;
  stage: AirLifecycleStage;
  status: 'LIVE_IN_SIM' | 'REAL_WORLD_OPS';
  owner: string;
  summary: string;
  iataCodes: string[];
}

export const AIR_LIFECYCLE_OPERATIONS: AirLifecycleOperation[] = [
  {
    id: 'booking-eawb',
    step: 1,
    title: 'Booking & e-AWB Creation',
    stage: 'ORIGIN_AIRSIDE',
    status: 'REAL_WORLD_OPS',
    owner: 'Freight Forwarder',
    summary: 'Digital Air Waybill replaces paper manifests with weight, HS code, and cold-chain specs.',
    iataCodes: ['e-AWB', 'FWB'],
  },
  {
    id: 'rcs-acceptance',
    step: 2,
    title: 'Landside Dock Acceptance',
    stage: 'ORIGIN_AIRSIDE',
    status: 'LIVE_IN_SIM',
    owner: 'Cargo Terminal Operator',
    summary: 'Forwarder trucks clear TDAS gate slots and drop loose export pallets flush at dock bays.',
    iataCodes: ['RCS', 'TDAS'],
  },
  {
    id: 'xray-screening',
    step: 3,
    title: 'Dual-View X-Ray & ETD Swab',
    stage: 'SECURITY_CUSTOMS',
    status: 'LIVE_IN_SIM',
    owner: 'Aviation Security',
    summary: 'Outbound pallets earn SPX secured status; opaque anomalies trigger secondary ETD holds.',
    iataCodes: ['SPX', 'e-CSD'],
  },
  {
    id: 'buildup',
    step: 4,
    title: 'ULD Build-Up & Netting',
    stage: 'CARGO_HALL',
    status: 'LIVE_IN_SIM',
    owner: 'BUP Team',
    summary: 'Screened AWB pallets are contoured, netted, and weighed onto PMC pallets or AKE containers.',
    iataCodes: ['BUP', 'FHL'],
  },
  {
    id: 'loadsheet',
    step: 5,
    title: 'Weight & Balance Loadsheet',
    stage: 'RAMP_ULD',
    status: 'REAL_WORLD_OPS',
    owner: 'Loadmaster',
    summary: 'Ensures aircraft center-of-gravity and main/lower deck load limits stay certified.',
    iataCodes: ['NOTOC', 'UWS'],
  },
  {
    id: 'ramp-loading',
    step: 6,
    title: 'MDL/LDL Ramp Loading',
    stage: 'RAMP_ULD',
    status: 'LIVE_IN_SIM',
    owner: 'Ramp Crew',
    summary: 'Main-Deck High Loaders and Lower-Deck Loaders load ULDs concurrently before STD cutoff.',
    iataCodes: ['STD', 'UCM'],
  },
  {
    id: 'flight-arrival',
    step: 7,
    title: 'Taxi-In & Nose-In Parking',
    stage: 'ORIGIN_AIRSIDE',
    status: 'LIVE_IN_SIM',
    owner: 'ATC & Marshaller',
    summary: 'Freighters follow one-way taxiways, hold short for clearance, and block in on apron stands.',
    iataCodes: ['ATA', 'ONB'],
  },
  {
    id: 'ramp-discharge',
    step: 8,
    title: 'Dual-Deck Discharge & Tow',
    stage: 'RAMP_ULD',
    status: 'LIVE_IN_SIM',
    owner: 'GSE Operators',
    summary: 'Tow-tractors pull linked roller dollies from loaders along painted apron lanes to the CTB.',
    iataCodes: ['RCF', 'GSE'],
  },
  {
    id: 'etv-storage',
    step: 9,
    title: 'Automated ETV Rack Storage',
    stage: 'CARGO_HALL',
    status: 'LIVE_IN_SIM',
    owner: 'CMS / ETV PLC',
    summary: 'Rail-guided Elevating Transfer Vehicles store ULDs directly in zoned random-access bays.',
    iataCodes: ['ETV', 'RCS'],
  },
  {
    id: 'cold-chain',
    step: 10,
    title: 'CEIV Pharma Cold Room',
    stage: 'CARGO_HALL',
    status: 'LIVE_IN_SIM',
    owner: 'Cold-Chain Lead',
    summary: 'Active RKN thermal containers plug into monitored +2°C to +8°C powered bays.',
    iataCodes: ['CEIV', 'PIL'],
  },
  {
    id: 'breakdown-customs',
    step: 11,
    title: 'Breakdown & Customs Release',
    stage: 'SECURITY_CUSTOMS',
    status: 'LIVE_IN_SIM',
    owner: 'Customs Broker',
    summary: 'Inbound ULDs are stripped to pallets and released via electronic NFD/customs clearance.',
    iataCodes: ['NFD', 'DLV'],
  },
  {
    id: 'truck-dispatch',
    step: 12,
    title: 'Truck Dispatch to Warehouse',
    stage: 'ORIGIN_AIRSIDE',
    status: 'LIVE_IN_SIM',
    owner: 'Forwarding Yard',
    summary: 'Air-ride reefer semis and box trucks haul cleared cargo directly into Oscorp Warehouses.',
    iataCodes: ['DLV', 'POD'],
  },
];

export type AirMachineIconId =
  | 'freighter'
  | 'mdl'
  | 'ldl'
  | 'dolly'
  | 'pmc'
  | 'ake'
  | 'rkn'
  | 'etv'
  | 'xray'
  | 'forklift'
  | 'truck'
  | 'pushback';

export interface AirMachineGuideEntry {
  id: AirMachineIconId;
  name: string;
  role: string;
  category: 'Aircraft & Ramp' | 'Cargo Hall' | 'ULDs & Landside';
  summary: string;
}

export const AIR_MACHINES_GUIDE: AirMachineGuideEntry[] = [
  { id: 'freighter', name: 'Widebody Freighter', role: 'Linehaul Airlift', category: 'Aircraft & Ramp', summary: 'B747-8F, B777F, B767F, and B737BCF cargo aircraft with main & belly decks.' },
  { id: 'pushback', name: 'Pushback Tug', role: 'Stand Release', category: 'Aircraft & Ramp', summary: 'Towbar tractor that backs parked freighters safely onto the active taxiway.' },
  { id: 'mdl', name: 'Main-Deck High Loader', role: 'Heavy Deck Transfer', category: 'Aircraft & Ramp', summary: 'Elevating scissor platform servicing nose/main cargo doors for PMC pallets.' },
  { id: 'ldl', name: 'Lower-Deck Loader', role: 'Belly Transfer', category: 'Aircraft & Ramp', summary: 'Compact loader built for contoured AKE/LD3 belly containers and RKN units.' },
  { id: 'dolly', name: 'Tow-Tractor & Dollies', role: 'Apron Shuttle', category: 'Aircraft & Ramp', summary: 'Articulated tractor pulling linked roller dollies along painted GSE lanes.' },
  { id: 'pmc', name: 'PMC Main-Deck Pallet', role: 'Unit Load Device', category: 'ULDs & Landside', summary: '96"×125" aluminum aircraft pallet secured with tension nets.' },
  { id: 'ake', name: 'AKE / LD3 Container', role: 'Belly ULD', category: 'ULDs & Landside', summary: 'Beveled lower-deck container tailored to curve along the aircraft fuselage.' },
  { id: 'rkn', name: 'RKN Active Pharma', role: 'Cold-Chain ULD', category: 'ULDs & Landside', summary: 'Battery/compressor-controlled container holding biologics at +2°C to +8°C.' },
  { id: 'etv', name: 'ETV Rail Shuttle', role: 'Automated Hall Crane', category: 'Cargo Hall', summary: 'Rail-guided elevating vehicle delivering direct random access to every ULD bay.' },
  { id: 'xray', name: 'Dual-View X-Ray Tunnel', role: 'Aviation Security', category: 'Cargo Hall', summary: 'Screens outbound pallets for SPX status; flags anomalies for ETD swabbing.' },
  { id: 'forklift', name: 'Electric Hall Forklift', role: 'BUP & Dock Transfer', category: 'Cargo Hall', summary: 'Moves loose AWB pallets between landside docks, X-Ray, and BUP tables.' },
  { id: 'truck', name: 'Air-Ride Forwarder Truck', role: 'Warehouse Connector', category: 'ULDs & Landside', summary: 'Links cleared air cargo directly to Oscorp fulfillment warehouses.' },
];

export interface AirScenarioPlaybook {
  id: AirScenarioId;
  title: string;
  difficulty: string;
  summary: string;
  recommendedActions: string[];
}

export const AIR_SCENARIO_PLAYBOOKS: AirScenarioPlaybook[] = [
  {
    id: 'BASELINE',
    title: 'Baseline Hub Operations',
    difficulty: 'Balanced',
    summary: 'Learn dual-deck turnaround timing, ETV storage zoning, and X-Ray screening flow.',
    recommendedActions: [
      'Keep Bay Allocation on Zone-Segregated so RKN units always land in cold bays.',
      'Use Earliest STD dispatch when two freighters approach simultaneously.',
      'Watch ETD alarms in the left drawer to keep export build-up fed.',
    ],
  },
  {
    id: 'EXPRESS_WAVE',
    title: 'Overnight Express Wave (3×)',
    difficulty: 'High Tempo',
    summary: 'Absorb a peak sort surge with mixed bays and heavy landside truck inflow.',
    recommendedActions: [
      'Run Optimize Cold & ETV immediately to fix misplaced pharma ULDs.',
      'Switch Screening Policy to SPX Fast-Track to unblock vetted exporters.',
      'Enable TDAS Dock Backpressure to keep yard maneuvering clear.',
    ],
  },
  {
    id: 'FOG_PHARMA_DRILL',
    title: 'Fog & Pharma Drill',
    difficulty: 'Chaos',
    summary: 'Recover from fog hold, chiller trip, e-AWB outage, and loader fault with guardrails off.',
    recommendedActions: [
      'Re-enable all 3 resilience guardrails immediately.',
      'Restore the CEIV chiller before active RKN bays cross +8.0°C.',
      'Repair MDL hydraulic fault and flush the e-AWB customs DLQ.',
    ],
  },
];

export type AirGlossaryCategory =
  | 'Aircraft & Ramp'
  | 'ULDs & Cargo'
  | 'Cargo Hall & ETV'
  | 'Security & Customs'
  | 'Metrics & Docs';

export interface AirGlossaryItem {
  term: string;
  category: AirGlossaryCategory;
  definition: string;
}

export const AIR_GLOSSARY_ITEMS: AirGlossaryItem[] = [
  { term: 'AWB / e-AWB', category: 'Metrics & Docs', definition: 'Electronic Air Waybill — the digital contract and manifest for air cargo.' },
  { term: 'ULD', category: 'ULDs & Cargo', definition: 'Unit Load Device (pallet or contoured container) that locks directly into aircraft floor rollers.' },
  { term: 'PMC', category: 'ULDs & Cargo', definition: 'Standard 96"×125" main-deck cargo pallet netted for widebody freighters.' },
  { term: 'AKE (LD3)', category: 'ULDs & Cargo', definition: 'Half-width contoured container shaped for aircraft lower belly holds.' },
  { term: 'RKN', category: 'ULDs & Cargo', definition: 'Active temperature-controlled container used for CEIV Pharma shipments.' },
  { term: 'DGR', category: 'ULDs & Cargo', definition: 'Dangerous Goods Regulations cargo (e.g., lithium batteries) requiring vault segregation.' },
  { term: 'VAL', category: 'ULDs & Cargo', definition: 'High-value cargo (semiconductors, bullion, optics) stored under high security.' },
  { term: 'MDL', category: 'Aircraft & Ramp', definition: 'Main-Deck High Loader servicing elevated nose or side cargo doors.' },
  { term: 'LDL', category: 'Aircraft & Ramp', definition: 'Lower-Deck Loader servicing under-floor belly compartments.' },
  { term: 'GSE', category: 'Aircraft & Ramp', definition: 'Ground Support Equipment including tow-tractors, dollies, loaders, and pushback tugs.' },
  { term: 'STD', category: 'Metrics & Docs', definition: 'Scheduled Time of Departure — rigid ATC slot deadline for freighter pushback.' },
  { term: 'Pushback', category: 'Aircraft & Ramp', definition: 'Backing a nose-in parked aircraft out to the taxiway using a towbar tug.' },
  { term: 'Hold-Short Line', category: 'Aircraft & Ramp', definition: 'Painted yellow boundary preventing pushing aircraft from fouling active taxiway traffic.' },
  { term: 'CTB', category: 'Cargo Hall & ETV', definition: 'Cargo Terminal Building housing automated ULD racks, cold rooms, BUP, and screening.' },
  { term: 'ETV', category: 'Cargo Hall & ETV', definition: 'Elevating Transfer Vehicle — rail-guided shuttle storing/retrieving ULDs with random access.' },
  { term: 'Ball-Mat Deck', category: 'Cargo Hall & ETV', definition: 'Low-friction roller surface allowing heavy ULDs to pivot inside the transfer deck.' },
  { term: 'BUP', category: 'Cargo Hall & ETV', definition: 'Breakdown and Build-Up — stripping inbound ULDs or netting outbound pallets.' },
  { term: 'CEIV Pharma', category: 'ULDs & Cargo', definition: 'IATA certification standard governing +2°C to +8°C pharmaceutical cold chains.' },
  { term: 'SPX', category: 'Security & Customs', definition: 'Secured for Passenger/Cargo — status earned after passing aviation security screening.' },
  { term: 'Known Consignor', category: 'Security & Customs', definition: 'Pre-vetted shipper eligible for SPX fast-track bypass during peak waves.' },
  { term: 'ETD Swab', category: 'Security & Customs', definition: 'Explosive Trace Detection secondary inspection triggered by anomalous X-Ray scans.' },
  { term: 'e-CSD', category: 'Security & Customs', definition: 'Electronic Consignment Security Declaration proving screening chain of custody.' },
  { term: 'RCF', category: 'Metrics & Docs', definition: 'Freight Status Update: Received from Flight — cargo physically checked into CTB.' },
  { term: 'NFD', category: 'Metrics & Docs', definition: 'Freight Status Update: Notification of Delivery — ready for customs/truck pickup.' },
  { term: 'DLV', category: 'Metrics & Docs', definition: 'Freight Status Update: Delivered — cargo handed off to forwarder truck.' },
  { term: 'TDAS', category: 'Security & Customs', definition: 'Truck Dock Appointment System throttling landside arrivals to prevent dock gridlock.' },
  { term: 'DLQ', category: 'Metrics & Docs', definition: 'Dead-Letter Queue holding failed e-AWB / Customs EDI messages for safe retry.' },
  { term: 'Turnaround SLA', category: 'Metrics & Docs', definition: 'Share of flights completing unload, load, and pushback within STD cutoff.' },
  { term: 'UCM', category: 'Metrics & Docs', definition: 'ULD Control Message tracking container custody between airlines and terminals.' },
  { term: 'NOTOC', category: 'Metrics & Docs', definition: 'Notification to Captain listing special, DGR, or temperature-sensitive cargo onboard.' },
];
