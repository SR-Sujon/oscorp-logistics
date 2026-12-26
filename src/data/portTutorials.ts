export type PortLessonId =
  | 'berthing'
  | 'sts_cranes'
  | 'haulage'
  | 'stacking'
  | 'dual_cycling'
  | 'reefer_customs'
  | 'gate_rail'
  | 'stowage_lashing'
  | 'transshipment_depot'
  | 'eir_demurrage';

export interface PortLesson {
  id: PortLessonId;
  stepNumber: number;
  simpleTitle: string;
  industryTerm: string;
  simScope?: 'LIVE_IN_SIM' | 'REAL_WORLD_OPS';
  plainSummary: string;
  everydayAnalogy: string;
  whatHappens: string;
  ifIgnored: string;
  missionId: number;
  steps: [string, string, string];
}

export const PORT_LESSONS: PortLesson[] = [
  {
    id: 'berthing',
    stepNumber: 1,
    simpleTitle: 'Parking Giant Ships Safely',
    industryTerm: 'Fairway Traffic & Berthing',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'Huge container ships travel along an outer one-way sea lane, wait their turn without bumping neighbors, and slide down into a dedicated parking pocket beside the dock wall.',
    everydayAnalogy:
      'Like driving down a one-way street and pulling cleanly into an open parking bay so cars behind you can keep moving.',
    whatHappens:
      'Ships cruise east along the Outer Fairway, ease vertically down into their Berth Pocket, and tie mooring lines to steel bollards. In Campaign Mode, click BERTH VESSEL when a ship holds off your dock.',
    ifIgnored:
      'Empty berths sit idle while ships wait offshore past their promised cutoff time, lowering Berth SLA %.',
    missionId: 1,
    steps: [
      'A cargo ship sails east along the one-way Outer Fairway.',
      'When lined up with an open Berth Pocket, it eases down cleanly beside the dock.',
      'Mooring lines lock the ship in place so cranes can start unloading.',
    ],
  },
  {
    id: 'sts_cranes',
    stepNumber: 2,
    simpleTitle: 'Lifting Steel Boxes Off the Ship',
    industryTerm: 'STS Quay Cranes (Ship-to-Shore)',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'Tall orange dockside cranes roll along steel rails right next to the ship, latch onto heavy 20-foot or 40-foot containers, and lower them onto waiting yard trucks.',
    everydayAnalogy:
      'Like an oversized arcade claw machine lifting steel shipping boxes off a boat and setting them onto a flatbed cart.',
    whatHappens:
      'Each berth has 2 STS cranes that move back and forth over ship bays. Every lifted box counts toward GMPH (Gross Moves Per Hour) and TEU volume.',
    ifIgnored:
      'If an STS crane breaks down or slows in high wind without repair, unloading crawls and vessels miss departure cutoffs.',
    missionId: 1,
    steps: [
      'The orange STS crane positions its spreader claw over a ship container.',
      'It hoists the steel box high above the deck and glides back over the dock wall.',
      'The box lowers onto the waiting transfer lane and heads into the storage yard.',
    ],
  },
  {
    id: 'haulage',
    stepNumber: 3,
    simpleTitle: 'Driving Boxes Along Painted Roads',
    industryTerm: 'Yard Tractors · ITV & AGV',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'Shuttle vehicles carry freshly unloaded containers from the ship apron strictly along paved horizontal lanes and vertical cross-avenues—never cutting across stacked boxes.',
    everydayAnalogy:
      'Like airport luggage tugs following painted tarmac roads between airplanes and the baggage sorting building.',
    whatHappens:
      'ITVs (white-cab human-driven tractors) and AGVs (indigo driverless robots in Automated RMG hubs) drive to the crane, turn 90° down clear avenues, and drop boxes beside target yard stacks.',
    ifIgnored:
      'Dedicated berth tractors can sit idle on one side while another busy berth starves for shuttles—switching to Pooled Dispatch balances the fleet.',
    missionId: 3,
    steps: [
      'An ITV or driverless AGV arrives on the Quay Apron to receive a container.',
      'It turns cleanly down a painted Vertical Avenue between yard blocks.',
      'It pulls alongside the assigned storage block so a yard gantry can stack it.',
    ],
  },
  {
    id: 'stacking',
    stepNumber: 4,
    simpleTitle: 'Stacking High Without Burying Urgent Boxes',
    industryTerm: 'RTG / RMG Gantries & Rehandles',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'Because dockside land is limited, containers stack 4 to 5 boxes high. Putting a soon-to-leave box on the bottom forces cranes to lift top boxes out of the way later.',
    everydayAnalogy:
      'Like stacking 4 heavy suitcases in a closet—if you need the bottom bag first, you waste energy unloading the top 3.',
    whatHappens:
      'RTG (rubber-tired) or RMG (rail-mounted) gantry cranes straddle each yard block. Switching to Departure-Aware stacking and clicking Groom Stacks keeps urgent boxes on top.',
    ifIgnored:
      'Rehandle Rate % spikes as cranes waste extra moves shuffling boxes back and forth instead of serving ships and trucks.',
    missionId: 2,
    steps: [
      'Bad order: an urgent red box is buried beneath two boxes leaving later.',
      'The gantry must waste 2 extra lifts (REHANDLE +2) just to dig it out.',
      'Good order: Departure-Aware stacking & Grooming keep urgent boxes on top (0 wasted lifts).',
    ],
  },
  {
    id: 'dual_cycling',
    stepNumber: 5,
    simpleTitle: 'Working Both Ways in One Swing',
    industryTerm: 'Dual-Cycling & Pooled Dispatch',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'Normally, a crane carries one box off the ship and swings back empty. Dual-Cycling loads an outgoing export box on the return trip instead of wasting half the cycle.',
    everydayAnalogy:
      'Like carrying a bag of trash outside and grabbing the mail on your way back inside—twice the chores in one walk.',
    whatHappens:
      'Enable Dual-Cycling in the TOS Control Deck alongside Pooled ITVs/AGVs so cranes pair import discharges with export loads seamlessly.',
    ifIgnored:
      'Cranes spend up to half their travel moving empty air over the water, cutting peak throughput on busy 3-berth mega hubs.',
    missionId: 3,
    steps: [
      'The STS crane drops an arriving blue Import container onto the quay.',
      'Instead of returning empty, it grabs a green Export box from a pooled tractor.',
      'Both moves finish in one combined swing (+2 moves / 1 cycle).',
    ],
  },
  {
    id: 'reefer_customs',
    stepNumber: 6,
    simpleTitle: 'Frozen Cargo, Hazmat & Customs Checks',
    industryTerm: 'Reefers, Hazmat & Customs EDI DLQ',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'Refrigerated boxes ("Reefers") carry food or medicine and need wall power to stay frozen (-18°C). Dangerous goods ("Hazmat") stay segregated, and Customs computers approve every box.',
    everydayAnalogy:
      'Like plugging a freezer van into shore power at a rest stop—and showing border-control passports before leaving the airport.',
    whatHappens:
      'When Reefer power trips, temperatures rise toward an alarm until you click RESTORE PWR. When Customs EDI drops offline, messages wait safely in a retry queue (DLQ) until restored.',
    ifIgnored:
      'Frozen cargo spoils above -14°C and blocked customs messages trap trucks at the gate, hurting cold-chain SLA and Turn Time.',
    missionId: 4,
    steps: [
      'Reefers stay frozen (-18°C) on powered racks while EDI clears customs live.',
      'If power trips or EDI goes offline, alarms fire and messages queue in the DLQ.',
      'Restore Power / EDI + enable Idempotent Retry to cool cargo and clear every box.',
    ],
  },
  {
    id: 'gate_rail',
    stepNumber: 7,
    simpleTitle: 'Leaving by Truck or Freight Train',
    industryTerm: 'Gatehouse OCR, Drayage, Rail & TAS',
    simScope: 'LIVE_IN_SIM',
    plainSummary:
      'At the back edge of the port, highway semi-trucks scan through camera gate booths (OCR) to drop exports or pick up imports—while freight trains carry bulk boxes inland by rail.',
    everydayAnalogy:
      'Like highway toll booths with timed entry reservations so rush-hour traffic never turns the parking lot into total gridlock.',
    whatHappens:
      'Drayage trucks drive in, turn into G1–G5 OCR gates, swap containers, and exit. In Intermodal & Automated RMG hubs, trains load export containers along the Rail Spur.',
    ifIgnored:
      'During a 3× drayage surge with TAS Backpressure OFF, Truck Turn Time skyrockets and gate lanes back up.',
    missionId: 5,
    steps: [
      'Highway semi-trucks turn from the road into camera-scanned OCR gate booths.',
      'Cleared import boxes load onto trucks while trains fill up on the Rail Spur.',
      'With TAS Backpressure ON, timed gate slots keep traffic flowing smoothly.',
    ],
  },
  {
    id: 'stowage_lashing',
    stepNumber: 8,
    simpleTitle: 'Balancing Ship Weight & Locking Boxes',
    industryTerm: 'Stowage Plan, VGM, Twistlocks & Lashing',
    simScope: 'REAL_WORLD_OPS',
    plainSummary:
      'Before loading starts, every box’s verified weight (VGM) is checked and mapped onto a 3D ship plan (BAPLIE) so heavy boxes ride on the bottom and lighter ones on top—then steel twistlocks and diagonal rods lock the stack tight for open ocean storms.',
    everydayAnalogy:
      'Like packing heavy textbooks at the bottom of a backpack, light snacks on top, and strapping the chest buckle so nothing shifts while running.',
    whatHappens:
      'Stowage planners balance port-to-starboard weight and port rotation order so the next port’s cargo sits on top. Lashing crews unlock twistlocks before STS cranes lift, then re-lash every loaded deck tier before departure.',
    ifIgnored:
      'Unverified weights or inverted heavy-on-top stacks risk vessel instability, collapsed container towers in rough seas, and legal SOLAS load blocks.',
    missionId: 2,
    steps: [
      'Shippers submit VGM weight and TOS builds the Bay-Row-Tier BAPLIE map.',
      'Heavy 28t boxes seat at the bottom tier; lighter 12t boxes stack safely above.',
      'Stevedores lock corner twistlocks and tighten diagonal steel lashing rods.',
    ],
  },
  {
    id: 'transshipment_depot',
    stepNumber: 9,
    simpleTitle: 'Ship-to-Ship Hub Transfers & Empty Boxes',
    industryTerm: 'Transshipment & Empty Container Depots',
    simScope: 'REAL_WORLD_OPS',
    plainSummary:
      'At major hub ports, many containers never leave through the highway gate—they hop off a giant "mother" ship into a buffer zone and wait for a smaller regional "feeder" ship. Meanwhile, empty boxes flow to dedicated depots for cleaning, repair, and reuse.',
    everydayAnalogy:
      'Like changing planes at a connecting hub airport—your suitcase moves directly between flights without ever going to baggage claim.',
    whatHappens:
      'Transshipment (T/S) containers are tagged with a connecting vessel cutoff in the yard buffer. Empty containers get inspected, washed, patched (M&R), and graded before going back out for export stuffing or repositioning.',
    ifIgnored:
      'Missed feeder connections trigger costly cargo rollovers, and uninspected empty boxes cause export delays when damaged units reach factory docks.',
    missionId: 3,
    steps: [
      'A giant Mother Ship unloads purple T/S boxes into a central buffer stack.',
      'Meanwhile, the Empty Depot inspects, cleans, and repairs returning empties.',
      'A regional Feeder Ship loads the T/S boxes directly—zero highway gate trips.',
    ],
  },
  {
    id: 'eir_demurrage',
    stepNumber: 10,
    simpleTitle: 'Gate Damage Checks, X-Rays & Overtime Fees',
    industryTerm: 'EIR, Customs VACIS Scan & Demurrage vs. Detention',
    simScope: 'REAL_WORLD_OPS',
    plainSummary:
      'Every container leaving or entering by truck gets a legal condition receipt (EIR) and may roll through a giant Customs X-ray arch. Two ticking clocks protect terminal fluidity: Demurrage penalizes sitting too long inside the port, while Detention penalizes returning an empty box late.',
    everydayAnalogy:
      'Like inspecting a rental car for dents at pickup, passing airport security screening, and paying late fees if you return the car past your free hours.',
    whatHappens:
      'Gate OCR & inspectors verify container IDs, seal integrity, and damage remarks to print the EIR (triggering CODECO EDI messages). Customs can divert flagged boxes to VACIS X-ray scans before final release.',
    ifIgnored:
      'Missing damage photos cause costly liability disputes, and forgetting free-time clocks turns into thousands of dollars in Demurrage & Detention penalties.',
    missionId: 5,
    steps: [
      'A flagged truck rolls through the Customs VACIS X-ray inspection portal.',
      'Gatehouse OCR & EIR receipt log seal status and pre-existing damage marks.',
      'Free-time clocks split: Demurrage (inside port) vs. Detention (outside port).',
    ],
  },
];
