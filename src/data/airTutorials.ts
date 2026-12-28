export type AirLessonId =
  | 'taxi-stand'
  | 'dual-loaders'
  | 'uld-types'
  | 'etv-hall'
  | 'bup-lanes'
  | 'xray-spx'
  | 'pharma-customs'
  | 'tdas-warehouse';

export interface AirTutorialLesson {
  id: AirLessonId;
  order: number;
  title: string;
  tagline: string;
  plainEnglish: string;
  simTip: string;
  accentColor: string;
}

export const AIR_LESSONS: AirTutorialLesson[] = [
  {
    id: 'taxi-stand',
    order: 1,
    title: 'Taxiing & Nose-In Stand Parking',
    tagline: 'One-way taxiways stop wingtip collisions cold',
    plainEnglish:
      'Freighters roll eastbound on the outer taxiway, turn onto a free apron stand, and hold behind the yellow line on pushback until oncoming traffic clears.',
    simTip: 'Use Earliest STD dispatch when multiple widebodies queue.',
    accentColor: '#4F46E5',
  },
  {
    id: 'dual-loaders',
    order: 2,
    title: 'Main-Deck vs. Lower-Deck Loaders',
    tagline: 'Two decks unload at once to beat the clock',
    plainEnglish:
      'A tall Main-Deck Loader (MDL) lifts heavy PMC pallets out of the upper cargo door while a compact Lower-Deck Loader (LDL) pulls AKE belly cans concurrently.',
    simTip: 'If an MDL faults hydraulically, click it on the map to dispatch maintenance.',
    accentColor: '#D97706',
  },
  {
    id: 'uld-types',
    order: 3,
    title: 'ULD Shapes & Special Cargo',
    tagline: 'PMC, AKE, RKN Pharma, DGR & VAL',
    plainEnglish:
      'Air cargo packs into lightweight aluminum pallets and beveled containers shaped for the fuselage—with battery-cooled RKN units for vaccines and locked vaults for DGR.',
    simTip: 'Click any rack bay to inspect its AWB number, weight, and live temperature.',
    accentColor: '#0284C7',
  },
  {
    id: 'etv-hall',
    order: 4,
    title: 'Automated ETV Storage Hall',
    tagline: 'Direct random access — zero LIFO burying',
    plainEnglish:
      'Unlike ocean ports that stack boxes 4–5 high, air hubs glide ULDs down a steel rail using an Elevating Transfer Vehicle (ETV) straight into addressable bays.',
    simTip: 'Keep Bay Allocation on Zone-Segregated to prevent pharma mix-ups.',
    accentColor: '#4F46E5',
  },
  {
    id: 'bup-lanes',
    order: 5,
    title: 'Breakdown & Build-Up (BUP)',
    tagline: 'Turning aircraft ULDs into truckable pallets',
    plainEnglish:
      'Inbound ULDs are stripped into loose AWB pallets for forwarder trucks. Outbound pallets get contoured, netted, and built back into flight-ready ULDs.',
    simTip: 'Watch Breakdown stations stay fed so trucks never wait empty.',
    accentColor: '#0D9488',
  },
  {
    id: 'xray-spx',
    order: 6,
    title: 'Dual-View X-Ray & SPX Security',
    tagline: 'Every export pallet must be cleared before flight',
    plainEnglish:
      'Outbound freight passes through X-Ray tunnels to earn SPX (Secured Cargo) status. Anomalies trigger a secondary ETD swab hold.',
    simTip: 'Turn on SPX Fast-Track during peak surges to bypass vetted shippers.',
    accentColor: '#7C3AED',
  },
  {
    id: 'pharma-customs',
    order: 7,
    title: 'CEIV Pharma Cold Chain & e-AWB Customs',
    tagline: 'Protecting +2°C to +8°C & electronic release',
    plainEnglish:
      'Active RKN units require powered cold bays. During chiller trips or customs EDI outages, cold-chain alarms climb and clearances queue safely in the DLQ.',
    simTip: 'Enable Idempotent e-AWB Retry so cleared customs messages auto-replay.',
    accentColor: '#0891B2',
  },
  {
    id: 'tdas-warehouse',
    order: 8,
    title: 'Landside TDAS Docks → Warehouse WMS',
    tagline: 'Where Air Cargo meets last-mile fulfillment',
    plainEnglish:
      'Box trucks and air-ride reefer semis book TDAS dock slots, back flush to cargo hall seals, and carry customs-cleared pallets straight to Oscorp Warehouses.',
    simTip: 'Turn on TDAS Backpressure during 3× surges to avoid yard gridlock.',
    accentColor: '#2563EB',
  },
];
