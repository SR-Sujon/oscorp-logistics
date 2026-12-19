export type LogisticsLessonId =
  | 'receiving'
  | 'restock'
  | 'slotting'
  | 'picking'
  | 'packing'
  | 'shipping'
  | 'charging';

export interface LogisticsLesson {
  id: LogisticsLessonId;
  stepNumber: number;
  simpleTitle: string;
  industryTerm: string;
  plainSummary: string;
  everydayAnalogy: string;
  whatHappens: string;
  ifIgnored: string;
  missionId: number;
  steps: [string, string, string];
}

export const LOGISTICS_LESSONS: LogisticsLesson[] = [
  {
    id: 'receiving',
    stepNumber: 1,
    simpleTitle: 'Unloading New Stock',
    industryTerm: 'Receiving & Staging',
    plainSummary:
      'A delivery truck arrives with fresh products. Workers unload boxes into a temporary waiting area so the truck can leave quickly.',
    everydayAnalogy:
      'Like unpacking grocery bags onto your kitchen counter before putting everything away in the pantry.',
    whatHappens:
      'You click UNLOAD on an arrived West Yard truck. Receiver machines (EPJ) haul pallets from the dock bay into Temporary Staging.',
    ifIgnored:
      'Fresh inventory stays trapped inside the truck trailer and low shelves eventually run dry.',
    missionId: 2,
    steps: [
      'Delivery truck backs into the West Dock bay with fresh boxes.',
      'Click UNLOAD so the pallet mover carries boxes off the truck.',
      'Boxes wait safely in the Staging Area while the truck pulls out.',
    ],
  },
  {
    id: 'restock',
    stepNumber: 2,
    simpleTitle: 'Refilling Low Shelves',
    industryTerm: 'Putaway & Restock',
    plainSummary:
      'When a storage shelf runs low, a forklift brings fresh boxes from the waiting area so order pickers never reach an empty bin.',
    everydayAnalogy:
      'Like store staff rolling boxes from the back room to refill an empty supermarket shelf before shoppers arrive.',
    whatHappens:
      'Low shelves flash an amber RESTOCK badge on the floorplan. Clicking it dispatches a Reach Forklift from Staging to refill that shelf.',
    ifIgnored:
      'Pickers arrive at empty bins, causing missed picks and stalled customer orders.',
    missionId: 1,
    steps: [
      'A busy shelf drops low on stock and flashes a RESTOCK alert.',
      'Click RESTOCK on the floorplan to send a Forklift to the Waiting Area.',
      'The Forklift carries a fresh pallet down the aisle and refills the shelf.',
    ],
  },
  {
    id: 'slotting',
    stepNumber: 3,
    simpleTitle: 'Smart Shelf Placement',
    industryTerm: 'ABC Slotting · FIFO / FEFO',
    plainSummary:
      'Keep best-selling items closest to the packing tables to cut walking, and always pick older or soon-to-expire items first.',
    everydayAnalogy:
      'Like keeping your everyday coffee mug at the front of the cupboard—and drinking older milk before opening a new carton.',
    whatHappens:
      'Auto-Reslot moves popular items (Class A) near Pack. FIFO grabs the oldest box first; FEFO grabs the soonest-to-expire box first.',
    ifIgnored:
      'Workers waste half their shift walking to the far back corner for popular items.',
    missionId: 1,
    steps: [
      'Before organizing, popular items sit scattered far from the Packing Tables.',
      'Run Auto-Reslot to bring fast-selling items right up front.',
      'Choose Older-First (FIFO) or Expiry-First (FEFO) when grabbing boxes.',
    ],
  },
  {
    id: 'picking',
    stepNumber: 4,
    simpleTitle: 'Collecting Customer Orders',
    industryTerm: 'Order Picking, Batching & Routing',
    plainSummary:
      'People and helper robots travel the aisles to gather items—grouping a few orders in one trip and walking around busy aisles.',
    everydayAnalogy:
      'Like shopping for 3 neighbors in one supermarket trip instead of walking the whole store 3 separate times.',
    whatHappens:
      'Batch mode groups up to 3 orders per trip; Smart Routing steers pickers and AMRs around crowded aisles and spills.',
    ifIgnored:
      'Pickers get stuck in narrow traffic jams or walk huge distances for single items.',
    missionId: 4,
    steps: [
      'Orders arrive and a Picker + Helper Robot head into the aisles.',
      'Batch mode collects multiple orders together on one efficient path.',
      'Smart routing avoids crowded or blocked aisles to save time.',
    ],
  },
  {
    id: 'packing',
    stepNumber: 5,
    simpleTitle: 'Packing & Conveyor Belts',
    industryTerm: 'Packing & Belt Sortation',
    plainSummary:
      'Picked items are boxed up, given a shipping label, and placed on moving belts that guide each parcel toward its delivery lane.',
    everydayAnalogy:
      'Like airport luggage gliding down a moving belt that automatically sorts bags onto the right flight.',
    whatHappens:
      'Workers drop items at Packing Tables. Finished boxes print a label and ride motorized conveyor belts toward Express, Ground, or Freight docks.',
    ifIgnored:
      'A jammed belt or broken label printer backs up the entire packing line within seconds.',
    missionId: 3,
    steps: [
      'Picked items arrive at a Packing Table to be boxed and labeled.',
      'Finished parcels slide onto the moving Outfeed Conveyor Belt.',
      'The Sortation Belt guides each box to its matching Truck Lane.',
    ],
  },
  {
    id: 'shipping',
    stepNumber: 6,
    simpleTitle: 'Loading Trucks on Time',
    industryTerm: 'Outbound Shipping & Cutoffs (SLA)',
    plainSummary:
      'Loading machines stack boxed orders from the belt into waiting delivery trucks. Trucks leave once full—or early if a deadline nears.',
    everydayAnalogy:
      'Like a delivery van filling up before the 5 PM post-office cutoff so packages arrive on the promised day.',
    whatHappens:
      'Green Dock Loaders carry parcels into docked trucks. Click DISPATCH when a truck hits 100% (or amber CUTOFF if ≤15s remains on a deadline).',
    ifIgnored:
      'Orders sit waiting at the dock past their promised delivery time, hurting On-Time SLA %.',
    missionId: 6,
    steps: [
      'Green Dock Loader lifts boxed orders straight off the Conveyor Belt.',
      'The Loader drives onto the dock apron and stacks boxes in the truck.',
      'Truck reaches 100% full (or urgent cutoff)—click DISPATCH to ship.',
    ],
  },
  {
    id: 'charging',
    stepNumber: 7,
    simpleTitle: 'Charging & Fixing Hiccups',
    industryTerm: 'Fleet Charging & Incident Recovery',
    plainSummary:
      'Electric robots and loaders need steady battery rotation, while floor managers click quick fixes when printers, Wi-Fi, or spills happen.',
    everydayAnalogy:
      'Like plugging in cordless power tools between shifts and having a technician fix a jammed store checkout scanner.',
    whatHappens:
      'Robots & machines rotate through duty/charging cycles. When a Printer Error, Wi-Fi drop, or Spill pops up, click the badge to start a 5s–9s repair.',
    ifIgnored:
      'Unfixed printer or network hiccups slow the whole warehouse down and stall deliveries.',
    missionId: 7,
    steps: [
      'Electric Helper Robots & Loaders dock at Charging Bays between waves.',
      'A real-world hiccup pops up (broken printer, Wi-Fi drop, or floor spill).',
      'Click the popup to run a quick 5s–9s repair and keep the floor moving.',
    ],
  },
];
