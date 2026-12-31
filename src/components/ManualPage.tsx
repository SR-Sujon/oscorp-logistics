import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cpu,
  Keyboard,
  Layers,
  Plane,
  Play,
  Printer,
  Search,
  Volume2,
  Warehouse,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  AIR_GLOSSARY_ITEMS,
  AIR_LIFECYCLE_OPERATIONS,
  AIR_MACHINES_GUIDE,
  AIR_SCENARIO_PLAYBOOKS,
  AIR_TOOLTIPS,
  type AirGlossaryCategory,
  type AirMachineIconId,
} from '../data/airHelpContent';
import {
  AIR_LAYOUT_NAMES,
  AIR_MISSION_CATALOG,
} from '../data/airMissionCatalog';
import { AIR_LESSONS } from '../data/airTutorials';
import {
  GLOSSARY_ITEMS,
  SCENARIO_PLAYBOOKS,
  TOOLTIPS,
  WAREHOUSE_LIFECYCLE_OPERATIONS,
  WAREHOUSE_MACHINES_GUIDE,
  type GlossaryCategory,
  type WarehouseMachineIconId,
} from '../data/helpContent';
import { LOGISTICS_LESSONS } from '../data/logisticsTutorials';
import {
  WAREHOUSE_LAYOUT_NAMES,
  WAREHOUSE_MISSION_CATALOG,
} from '../data/missionCatalog';
import {
  PORT_GLOSSARY_ITEMS,
  PORT_LIFECYCLE_OPERATIONS,
  PORT_MACHINES_GUIDE,
  PORT_SCENARIO_PLAYBOOKS,
  PORT_TOOLTIPS,
  type PortGlossaryCategory,
  type PortMachineIconId,
} from '../data/portHelpContent';
import {
  PORT_LAYOUT_NAMES,
  PORT_MISSION_CATALOG,
} from '../data/portMissionCatalog';
import { PORT_LESSONS } from '../data/portTutorials';

export type ManualSectionFocus = 'all' | 'port' | 'air' | 'warehouse';

interface ManualPageProps {
  initialSection?: ManualSectionFocus;
  onGoHome: (category?: 'CONTAINER_PORT' | 'AIR_CARGO' | 'WAREHOUSE') => void;
  onLaunchPortSandbox: () => void;
  onLaunchPortMission: (missionId: number) => void;
  onLaunchAirSandbox: () => void;
  onLaunchAirMission: (missionId: number) => void;
  onLaunchWarehouseSandbox: () => void;
  onLaunchWarehouseMission: (missionId: number) => void;
  onLaunchPractice: () => void;
}

interface ChapterNavItem {
  id: string;
  label: string;
  shortTag: string;
  domain: 'shared' | 'port' | 'air' | 'warehouse';
}

const CHAPTERS: ChapterNavItem[] = [
  { id: 'overview', label: 'Overview & All Modes', shortTag: '00', domain: 'shared' },
  { id: 'port-lifecycle', label: 'Port Full Lifecycle (12 Ops)', shortTag: '1.1', domain: 'port' },
  { id: 'port-basics', label: 'Port Core Concepts (10)', shortTag: '1.2', domain: 'port' },
  { id: 'port-equipment-ops', label: 'Port Fleet, Layouts & Campaign', shortTag: '1.3', domain: 'port' },
  { id: 'air-lifecycle', label: 'Air Cargo Lifecycle (12 Ops)', shortTag: '2.1', domain: 'air' },
  { id: 'air-basics', label: 'Air Core Concepts (8)', shortTag: '2.2', domain: 'air' },
  { id: 'air-equipment-ops', label: 'Air Fleet, Layouts & Campaign', shortTag: '2.3', domain: 'air' },
  { id: 'warehouse-lifecycle', label: 'WMS Full Lifecycle (10 Ops)', shortTag: '3.1', domain: 'warehouse' },
  { id: 'warehouse-basics', label: 'WMS Core Concepts (7)', shortTag: '3.2', domain: 'warehouse' },
  { id: 'warehouse-equipment-ops', label: 'WMS Fleet, Layouts & Campaign', shortTag: '3.3', domain: 'warehouse' },
  { id: 'glossary', label: 'Unified Glossary (75+ Terms)', shortTag: '04', domain: 'shared' },
  { id: 'controls-architecture', label: 'Controls, Audio & Architecture', shortTag: '05', domain: 'shared' },
];

const PORT_LAYOUT_SPECS = [
  { id: 'FEEDER_PORT' as const, berths: '2 / 4 STS', blocks: '4 blocks · 4-tier', fleet: '4 RTGs · 6 ITVs · 3 gates', rail: '—' },
  { id: 'DEEPWATER_HUB' as const, berths: '3 / 6 STS', blocks: '6 blocks · 4-tier', fleet: '6 RTGs · 9 ITVs · 4 gates', rail: '—' },
  { id: 'INTERMODAL_GATEWAY' as const, berths: '2 / 4 STS', blocks: '5 blocks · 4-tier', fleet: '5 RTGs · 7 ITVs · 4 gates', rail: 'Active' },
  { id: 'AUTOMATED_RMG' as const, berths: '3 / 6 STS', blocks: '6 blocks · 5-tier', fleet: '6 RMGs · 9 AGVs · 5 gates', rail: 'Active' },
];

const AIR_LAYOUT_SPECS = [
  { id: 'REGIONAL_EXPRESS' as const, stands: '2 stands · 4 loaders', tugs: '4 dedicated DT tugs', hall: '1 ETV · 24 ULD bays', security: '2 X-Ray · 3 TDAS docks' },
  { id: 'INTL_GATEWAY' as const, stands: '3 widebody · 6 loaders', tugs: '6 dedicated DT tugs', hall: '2 ETVs · 36 ULD bays', security: '3 X-Ray · 4 TDAS docks' },
  { id: 'PHARMA_COLD_HUB' as const, stands: '2 widebody · 4 loaders', tugs: '4 dedicated DT tugs', hall: '2 ETVs · 30 bays (14 Cold)', security: '2 X-Ray · 4 reefer docks' },
  { id: 'MEGA_EXPRESS_HUB' as const, stands: '3 widebody · 6 loaders', tugs: '6 dedicated DT tugs', hall: '2 Fast ETVs · 44 ULD bays', security: '4 X-Ray · 5 TDAS docks' },
];

const WAREHOUSE_LAYOUT_SPECS = [
  { id: 'CLASSIC' as const, bins: '120', docks: '2 In / 4 Pack / 3 Out', fleet: '16 (6P · 4AMR · 2EPJ · 2FL · 2LDR)', note: 'Open linear cross-aisles' },
  { id: 'NARROW_AISLE' as const, bins: '168', docks: '2 In / 4 Pack / 3 Out', fleet: '16 (6P · 4AMR · 2EPJ · 2FL · 2LDR)', note: 'Tight 1-cell vertical corridors' },
  { id: 'SPLIT_WING' as const, bins: '120', docks: '2 In / 4 Pack / 3 Out', fleet: '18 (7P · 5AMR · 2EPJ · 2FL · 2LDR)', note: 'Central wall with 2 bridges' },
  { id: 'CROSS_DOCK' as const, bins: '120', docks: '3 In / 4 Pack / 4 Out', fleet: '19 (7P · 5AMR · 2EPJ · 2FL · 3LDR)', note: 'Wide 6-row Express highway' },
  { id: 'MEGA_HUB' as const, bins: '192', docks: '3 In / 5 Pack / 4 Out', fleet: '21 (8P · 6AMR · 2EPJ · 2FL · 3LDR)', note: '3-tier high-bay mega hub' },
];

function PortMiniSvg({ id }: { id: PortMachineIconId }) {
  return (
    <svg viewBox="0 0 88 44" className="h-10 w-20 shrink-0 rounded-lg border border-slate-200 bg-slate-50" aria-hidden="true">
      {id === 'ship' && (
        <>
          <rect width="88" height="44" fill="#E0F2FE" />
          <path d="M10 14 L68 14 L78 24 L68 34 L10 34 Z" fill="#0F172A" />
          <rect x="14" y="17" width="10" height="14" rx="1" fill="#FFFFFF" />
          <rect x="28" y="17" width="12" height="6" rx="1" fill="#0284C7" />
          <rect x="42" y="17" width="12" height="6" rx="1" fill="#0891B2" />
          <rect x="28" y="25" width="12" height="6" rx="1" fill="#059669" />
          <rect x="42" y="25" width="12" height="6" rx="1" fill="#0D9488" />
        </>
      )}
      {id === 'sts' && (
        <>
          <rect x="0" y="34" width="88" height="10" fill="#CBD5E1" />
          <line x1="12" y1="12" x2="76" y2="12" stroke="#EA580C" strokeWidth="3.5" />
          <polygon points="36,12 52,12 58,34 30,34" fill="none" stroke="#EA580C" strokeWidth="2.5" />
          <rect x="18" y="18" width="16" height="9" rx="1.5" fill="#0284C7" />
        </>
      )}
      {id === 'rtg_rmg' && (
        <>
          <rect x="20" y="22" width="48" height="12" rx="2" fill="#0284C7" />
          <line x1="16" y1="10" x2="72" y2="10" stroke="#D97706" strokeWidth="3" />
          <line x1="16" y1="10" x2="16" y2="36" stroke="#D97706" strokeWidth="3" />
          <line x1="72" y1="10" x2="72" y2="36" stroke="#D97706" strokeWidth="3" />
          <circle cx="16" cy="36" r="3.5" fill="#1E293B" />
          <circle cx="72" cy="36" r="3.5" fill="#1E293B" />
        </>
      )}
      {id === 'itv' && (
        <>
          <rect x="14" y="14" width="38" height="16" rx="2" fill="#0284C7" stroke="#0F172A" strokeWidth="1" />
          <rect x="54" y="13" width="18" height="17" rx="2.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="64" y="16" width="5" height="11" fill="#38BDF8" />
          <circle cx="58" cy="21" r="2.2" fill="#F59E0B" />
        </>
      )}
      {id === 'agv' && (
        <>
          <rect x="18" y="12" width="52" height="20" rx="4" fill="#3730A3" />
          <rect x="20" y="14" width="4" height="4" fill="#FACC15" />
          <rect x="64" y="14" width="4" height="4" fill="#FACC15" />
          <rect x="20" y="26" width="4" height="4" fill="#FACC15" />
          <rect x="64" y="26" width="4" height="4" fill="#FACC15" />
          <polygon points="56,22 44,16 44,28" fill="#E0E7FF" />
        </>
      )}
      {id === 'drayage' && (
        <>
          <rect x="10" y="13" width="44" height="17" rx="2" fill="#0D9488" stroke="#0F172A" strokeWidth="1" />
          <rect x="56" y="14" width="20" height="15" rx="2.5" fill="#0F172A" />
          <rect x="68" y="17" width="5" height="9" fill="#7DD3FC" />
        </>
      )}
      {id === 'rail' && (
        <>
          <line x1="0" y1="30" x2="88" y2="30" stroke="#475569" strokeWidth="1.5" />
          <rect x="8" y="14" width="16" height="12" rx="1.5" fill="#0284C7" />
          <rect x="27" y="14" width="16" height="12" rx="1.5" fill="#0D9488" />
          <rect x="46" y="14" width="16" height="12" rx="1.5" fill="#F59E0B" />
          <rect x="65" y="12" width="16" height="14" rx="2" fill="#1E293B" />
        </>
      )}
      {id === 'dry_teu' && (
        <>
          <rect x="10" y="12" width="28" height="20" rx="2.5" fill="#0284C7" />
          <text x="24" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">T3</text>
          <rect x="44" y="12" width="34" height="20" rx="2.5" fill="#0D9488" />
          <text x="61" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">T2</text>
        </>
      )}
      {id === 'reefer' && (
        <>
          <rect x="16" y="10" width="56" height="24" rx="3" fill="#0891B2" />
          <text x="44" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">-18°C *</text>
        </>
      )}
      {id === 'hazmat' && (
        <>
          <rect x="16" y="10" width="56" height="24" rx="3" fill="#D97706" />
          <text x="44" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF">! HAZMAT</text>
        </>
      )}
      {id === 'straddle' && (
        <>
          <rect x="28" y="22" width="32" height="12" rx="2" fill="#0284C7" />
          <path d="M22 36 L22 10 L66 10 L66 36" fill="none" stroke="#334155" strokeWidth="3.5" />
          <circle cx="22" cy="36" r="3.2" fill="#0F172A" />
          <circle cx="66" cy="36" r="3.2" fill="#0F172A" />
        </>
      )}
      {id === 'reach_stacker' && (
        <>
          <rect x="12" y="23" width="30" height="11" rx="2" fill="#D97706" />
          <line x1="28" y1="24" x2="62" y2="11" stroke="#0F172A" strokeWidth="3.2" />
          <rect x="50" y="12" width="26" height="12" rx="1.5" fill="#0D9488" />
          <circle cx="18" cy="35" r="3.5" fill="#0F172A" />
          <circle cx="38" cy="35" r="3.5" fill="#0F172A" />
        </>
      )}
      {id === 'oog' && (
        <>
          <rect x="12" y="26" width="64" height="7" rx="1.5" fill="#334155" />
          <rect x="18" y="12" width="52" height="14" rx="2" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
          <text x="44" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78350F">WIDE OOG</text>
        </>
      )}
    </svg>
  );
}

function WarehouseMiniSvg({ id }: { id: WarehouseMachineIconId }) {
  return (
    <svg viewBox="0 0 88 44" className="h-10 w-20 shrink-0 rounded-lg border border-slate-200 bg-slate-50" aria-hidden="true">
      {id === 'picker' && (
        <>
          <ellipse cx="42" cy="22" rx="10" ry="13" fill="#2563EB" />
          <rect x="40" y="10" width="4" height="3" fill="#FACC15" />
          <rect x="40" y="31" width="4" height="3" fill="#FACC15" />
          <circle cx="43" cy="22" r="5" fill="#EAB308" />
          <rect x="50" y="17" width="12" height="10" rx="2" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1" />
        </>
      )}
      {id === 'amr' && (
        <>
          <rect x="24" y="10" width="40" height="24" rx="5" fill="#0D9488" />
          <rect x="58" y="14" width="3.5" height="16" rx="1" fill="#67E8F9" />
          <rect x="34" y="16" width="16" height="12" rx="2" fill="#F59E0B" />
        </>
      )}
      {id === 'epj' && (
        <>
          <rect x="16" y="15" width="22" height="14" rx="2.5" fill="#4F46E5" />
          <rect x="11" y="18" width="5" height="8" rx="1" fill="#312E81" />
          <line x1="38" y1="18" x2="68" y2="18" stroke="#475569" strokeWidth="2.5" />
          <line x1="38" y1="26" x2="68" y2="26" stroke="#475569" strokeWidth="2.5" />
          <rect x="44" y="14" width="20" height="16" rx="2" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="1" />
        </>
      )}
      {id === 'forklift' && (
        <>
          <rect x="16" y="12" width="28" height="20" rx="3" fill="#D97706" />
          <rect x="16" y="13" width="5" height="18" fill="#78350F" />
          <rect x="24" y="15" width="14" height="14" fill="none" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="44" y1="17" x2="72" y2="17" stroke="#475569" strokeWidth="2.5" />
          <line x1="44" y1="27" x2="72" y2="27" stroke="#475569" strokeWidth="2.5" />
          <rect x="50" y="14" width="18" height="16" rx="2" fill="#FDE68A" stroke="#D97706" strokeWidth="1" />
        </>
      )}
      {id === 'loader' && (
        <>
          <rect x="16" y="12" width="26" height="20" rx="3" fill="#059669" />
          <rect x="42" y="14" width="4" height="16" fill="#047857" />
          <rect x="49" y="14" width="20" height="16" rx="2" fill="#A7F3D0" stroke="#059669" strokeWidth="1.2" />
        </>
      )}
      {id === 'conveyor' && (
        <>
          <rect x="8" y="15" width="72" height="14" rx="3" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
          {[16, 26, 36, 46, 56, 66, 74].map((x) => (
            <line key={x} x1={x} y1="15" x2={x} y2="29" stroke="#94A3B8" strokeWidth="1.2" />
          ))}
          <rect x="20" y="17" width="12" height="10" rx="1.5" fill="#2563EB" />
          <rect x="52" y="17" width="12" height="10" rx="1.5" fill="#0D9488" />
        </>
      )}
      {id === 'supply_semi' && (
        <>
          <rect x="10" y="13" width="18" height="18" rx="3" fill="#4F46E5" />
          <rect x="12" y="16" width="4" height="12" fill="#0F172A" />
          <rect x="31" y="11" width="45" height="22" rx="2.5" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.5" />
          <rect x="72" y="13" width="3" height="18" fill="#475569" />
          <text x="51" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fill="#312E81">SUP</text>
        </>
      )}
      {id === 'outbound_truck' && (
        <>
          <rect x="10" y="11" width="46" height="22" rx="2.5" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="11" y="13" width="3" height="18" fill="#475569" />
          <rect x="59" y="13" width="18" height="18" rx="3" fill="#2563EB" />
          <rect x="71" y="16" width="4" height="12" fill="#0F172A" />
          <text x="34" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1E3A8A">EXP</text>
        </>
      )}
    </svg>
  );
}

function AirMiniSvg({ id }: { id: AirMachineIconId }) {
  return (
    <svg viewBox="0 0 88 44" className="h-10 w-20 shrink-0 rounded-lg border border-slate-200 bg-slate-50" aria-hidden="true">
      {id === 'freighter' && (
        <>
          <rect width="88" height="44" fill="#1E293B" />
          <path d="M16 22 L68 22" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" />
          <path d="M36 22 L28 6 L34 6 L48 22 L34 38 L28 38 Z" fill="#E2E8F0" />
          <path d="M18 22 L12 13 L16 13 L24 22 L16 31 L12 31 Z" fill="#CBD5E1" />
          <rect x="30" y="20.5" width="28" height="3" rx="1.5" fill="#4F46E5" />
          <circle cx="67" cy="22" r="2.2" fill="#38BDF8" />
        </>
      )}
      {id === 'pushback' && (
        <>
          <rect x="18" y="14" width="34" height="16" rx="3" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
          <rect x="42" y="17" width="7" height="10" rx="1" fill="#38BDF8" />
          <line x1="52" y1="22" x2="72" y2="22" stroke="#475569" strokeWidth="3" />
          <circle cx="72" cy="22" r="3" fill="#1E293B" />
        </>
      )}
      {(id === 'mdl' || id === 'ldl') && (
        <>
          <rect x="14" y="12" width="58" height="20" rx="3" fill={id === 'mdl' ? '#EA580C' : '#D97706'} stroke="#1E293B" strokeWidth="1.2" />
          <rect x="20" y="16" width="34" height="12" rx="1.5" fill="#CBD5E1" />
          <rect x="24" y="18" width="24" height="8" rx="1" fill="#4F46E5" />
          <rect x="58" y="16" width="10" height="12" rx="1" fill="#1E293B" />
          <rect x="61" y="18" width="5" height="8" fill="#38BDF8" />
        </>
      )}
      {id === 'dolly' && (
        <>
          <rect x="10" y="13" width="26" height="18" rx="2.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
          <rect x="13" y="16" width="20" height="12" rx="1.5" fill="#0891B2" />
          <line x1="36" y1="22" x2="46" y2="22" stroke="#334155" strokeWidth="2.5" />
          <rect x="46" y="13" width="28" height="18" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
          <rect x="50" y="16" width="10" height="12" fill="#4F46E5" />
          <rect x="63" y="16" width="8" height="12" rx="1.5" fill="#0EA5E9" />
        </>
      )}
      {id === 'pmc' && (
        <>
          <rect x="14" y="11" width="60" height="22" rx="3" fill="#4F46E5" />
          <text x="44" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">PMC PALLET</text>
        </>
      )}
      {id === 'ake' && (
        <>
          <path d="M18 11 L70 11 L70 33 L28 33 L18 25 Z" fill="#0284C7" />
          <text x="46" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">AKE LD3</text>
        </>
      )}
      {id === 'rkn' && (
        <>
          <rect x="14" y="10" width="60" height="24" rx="3" fill="#0891B2" />
          <text x="44" y="25" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">+4.0°C RKN</text>
        </>
      )}
      {id === 'etv' && (
        <>
          <line x1="6" y1="22" x2="82" y2="22" stroke="#334155" strokeWidth="3.5" />
          <rect x="26" y="10" width="36" height="24" rx="3.5" fill="#4F46E5" stroke="#1E1B4B" strokeWidth="1.2" />
          <rect x="28" y="14" width="3.5" height="16" fill="#FBBF24" />
          <rect x="56.5" y="14" width="3.5" height="16" fill="#FBBF24" />
          <rect x="35" y="15" width="18" height="14" rx="2" fill="#0891B2" />
        </>
      )}
      {id === 'xray' && (
        <>
          <rect x="10" y="18" width="68" height="8" rx="1.5" fill="#CBD5E1" />
          <rect x="22" y="10" width="44" height="24" rx="3" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.5" />
          <rect x="42" y="12" width="4" height="20" fill="#06B6D4" opacity="0.7" />
          <text x="44" y="25" textAnchor="middle" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#3B0764">XR · SPX</text>
        </>
      )}
      {id === 'forklift' && (
        <>
          <rect x="16" y="12" width="28" height="20" rx="4" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
          <rect x="24" y="15" width="14" height="14" rx="2" fill="#1E293B" />
          <line x1="44" y1="17" x2="72" y2="17" stroke="#334155" strokeWidth="2.5" />
          <line x1="44" y1="27" x2="72" y2="27" stroke="#334155" strokeWidth="2.5" />
          <rect x="50" y="14" width="18" height="16" rx="2" fill="#0D9488" />
        </>
      )}
      {id === 'truck' && (
        <>
          <rect x="10" y="12" width="46" height="20" rx="2.5" fill="#FFFFFF" stroke="#334155" strokeWidth="1.2" />
          <rect x="14" y="19" width="38" height="6" fill="#4F46E5" />
          <rect x="58" y="13" width="18" height="18" rx="3" fill="#3730A3" />
          <rect x="69" y="16" width="5" height="12" fill="#38BDF8" />
        </>
      )}
    </svg>
  );
}

function ScopeBadge({ status }: { status: 'LIVE_IN_SIM' | 'REAL_WORLD_OPS' }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold ${
        status === 'LIVE_IN_SIM'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-indigo-200 bg-indigo-50 text-indigo-700'
      }`}
    >
      {status === 'LIVE_IN_SIM' ? 'LIVE IN SIM' : 'REAL-WORLD OPS'}
    </span>
  );
}

export function ManualPage({
  initialSection = 'all',
  onGoHome,
  onLaunchPortSandbox,
  onLaunchPortMission,
  onLaunchAirSandbox,
  onLaunchAirMission,
  onLaunchWarehouseSandbox,
  onLaunchWarehouseMission,
  onLaunchPractice,
}: ManualPageProps) {
  const [domainFilter, setDomainFilter] =
    useState<ManualSectionFocus>(initialSection);
  const [query, setQuery] = useState('');
  const [glossaryDomain, setGlossaryDomain] = useState<'ALL' | 'PORT' | 'AIR' | 'WMS'>(
    'ALL'
  );
  const [glossaryCategory, setGlossaryCategory] = useState<string>('ALL');
  const [activeChapter, setActiveChapter] = useState<string>('overview');

  const q = query.trim().toLowerCase();
  const showPort = domainFilter === 'all' || domainFilter === 'port';
  const showAir = domainFilter === 'all' || domainFilter === 'air';
  const showWh = domainFilter === 'all' || domainFilter === 'warehouse';

  // Jump cleanly to the requested domain section on initial mount
  useEffect(() => {
    if (initialSection === 'port') {
      document.getElementById('port-lifecycle')?.scrollIntoView({ behavior: 'auto' });
    } else if (initialSection === 'air') {
      document.getElementById('air-lifecycle')?.scrollIntoView({ behavior: 'auto' });
    } else if (initialSection === 'warehouse') {
      document.getElementById('warehouse-lifecycle')?.scrollIntoView({ behavior: 'auto' });
    }
  }, [initialSection]);

  // Track visible chapter for active TOC highlight
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { rootMargin: '-12% 0px -65% 0px', threshold: 0.01 }
    );

    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [domainFilter]);

  const matchText = (...parts: Array<string | undefined>) => {
    if (!q) return true;
    return parts.some((p) => p?.toLowerCase().includes(q));
  };

  const portOps = useMemo(
    () =>
      PORT_LIFECYCLE_OPERATIONS.filter((op) =>
        matchText(op.title, op.stage, op.plainSummary, op.ownerRole, op.keyCheck, op.codes.join(' '))
      ),
    [q]
  );
  const portLessons = useMemo(
    () =>
      PORT_LESSONS.filter((l) =>
        matchText(l.simpleTitle, l.industryTerm, l.plainSummary, l.whatHappens, l.ifIgnored, l.everydayAnalogy)
      ),
    [q]
  );
  const portMachines = useMemo(
    () =>
      PORT_MACHINES_GUIDE.filter((m) =>
        matchText(m.plainName, m.acronym, m.category, m.whatItDoes, m.whatItLooksLike, m.tip)
      ),
    [q]
  );

  const airOps = useMemo(
    () =>
      AIR_LIFECYCLE_OPERATIONS.filter((op) =>
        matchText(op.title, op.stage, op.summary, op.owner, op.iataCodes.join(' '))
      ),
    [q]
  );
  const airLessons = useMemo(
    () =>
      AIR_LESSONS.filter((l) =>
        matchText(l.title, l.tagline, l.plainEnglish, l.simTip)
      ),
    [q]
  );
  const airMachines = useMemo(
    () =>
      AIR_MACHINES_GUIDE.filter((m) =>
        matchText(m.name, m.role, m.category, m.summary)
      ),
    [q]
  );

  const whOps = useMemo(
    () =>
      WAREHOUSE_LIFECYCLE_OPERATIONS.filter((op) =>
        matchText(op.title, op.stage, op.plainSummary, op.ownerRole, op.keyCheck, op.codes.join(' '))
      ),
    [q]
  );
  const whLessons = useMemo(
    () =>
      LOGISTICS_LESSONS.filter((l) =>
        matchText(l.simpleTitle, l.industryTerm, l.plainSummary, l.whatHappens, l.ifIgnored, l.everydayAnalogy)
      ),
    [q]
  );
  const whMachines = useMemo(
    () =>
      WAREHOUSE_MACHINES_GUIDE.filter((m) =>
        matchText(m.plainName, m.acronym, m.category, m.whatItDoes, m.whatItLooksLike, m.tip)
      ),
    [q]
  );

  const combinedGlossary = useMemo(() => {
    const portItems = PORT_GLOSSARY_ITEMS.map((g) => ({
      id: `port-${g.term}`,
      domain: 'PORT' as const,
      term: g.term,
      acronym: g.acronym,
      category: g.category as PortGlossaryCategory,
      shortDef: g.shortDef,
      everydayExample: g.everydayExample,
      whyItMatters: g.whyItMatters,
    }));
    const airItems = AIR_GLOSSARY_ITEMS.map((g) => ({
      id: `air-${g.term}`,
      domain: 'AIR' as const,
      term: g.term,
      acronym: undefined as string | undefined,
      category: g.category as AirGlossaryCategory,
      shortDef: g.definition,
      everydayExample: undefined as string | undefined,
      whyItMatters: `Core ${g.category.toLowerCase()} concept in International Air Cargo CMS operations.`,
    }));
    const whItems = GLOSSARY_ITEMS.map((g) => ({
      id: `wms-${g.term}`,
      domain: 'WMS' as const,
      term: g.term,
      acronym: undefined as string | undefined,
      category: g.category as GlossaryCategory,
      shortDef: g.shortDef,
      everydayExample: undefined as string | undefined,
      whyItMatters: g.whyItMatters,
    }));
    return [...portItems, ...airItems, ...whItems];
  }, []);

  const glossaryCategories = useMemo(() => {
    const set = new Set<string>();
    combinedGlossary.forEach((item) => set.add(item.category));
    return ['ALL', ...Array.from(set)];
  }, [combinedGlossary]);

  const filteredGlossary = useMemo(
    () =>
      combinedGlossary.filter((g) => {
        if (glossaryDomain !== 'ALL' && g.domain !== glossaryDomain) return false;
        if (glossaryCategory !== 'ALL' && g.category !== glossaryCategory) return false;
        if (domainFilter === 'port' && g.domain !== 'PORT') return false;
        if (domainFilter === 'air' && g.domain !== 'AIR') return false;
        if (domainFilter === 'warehouse' && g.domain !== 'WMS') return false;
        return matchText(g.term, g.acronym, g.category, g.shortDef, g.everydayExample, g.whyItMatters);
      }),
    [combinedGlossary, glossaryDomain, glossaryCategory, domainFilter, q]
  );

  const visibleChapters = CHAPTERS.filter(
    (c) =>
      c.domain === 'shared' ||
      (c.domain === 'port' && showPort) ||
      (c.domain === 'air' && showAir) ||
      (c.domain === 'warehouse' && showWh)
  );

  const totalMatches =
    (showPort ? portOps.length + portLessons.length + portMachines.length : 0) +
    (showAir ? airOps.length + airLessons.length + airMachines.length : 0) +
    (showWh ? whOps.length + whLessons.length + whMachines.length : 0) +
    filteredGlossary.length;

  const scrollToChapter = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sticky Top Control Bar (hidden in print) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onGoHome(
                  domainFilter === 'warehouse'
                    ? 'WAREHOUSE'
                    : domainFilter === 'air'
                      ? 'AIR_CARGO'
                      : 'CONTAINER_PORT'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <BookOpen className="h-4 w-4" />
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-slate-900">
                  Oscorp Logistics Handbook
                </div>
                <div className="text-[10.5px] text-slate-500">
                  Complete Port TOS, Air Cargo CMS &amp; Warehouse WMS Manual
                </div>
              </div>
            </div>
          </div>

          {/* Domain Scope Toggle */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {(
              [
                { id: 'all', label: 'All Modes' },
                { id: 'port', label: '01 Port TOS' },
                { id: 'air', label: '02 Air CMS' },
                { id: 'warehouse', label: '03 WMS' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDomainFilter(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  domainFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Live Search + Print + Launchers */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search (BAPLIE, ULD, SPX, FEFO)..."
                className="w-44 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs text-slate-800 focus:border-cyan-500 focus:bg-white focus:outline-none sm:w-52"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={onLaunchPortSandbox}
              className="hidden items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700 lg:inline-flex"
            >
              <Anchor className="h-3.5 w-3.5" />
              Port
            </button>
            <button
              type="button"
              onClick={onLaunchAirSandbox}
              className="hidden items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 lg:inline-flex"
            >
              <Plane className="h-3.5 w-3.5" />
              Air
            </button>
            <button
              type="button"
              onClick={onLaunchWarehouseSandbox}
              className="hidden items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 lg:inline-flex"
            >
              <Warehouse className="h-3.5 w-3.5" />
              WMS
            </button>
          </div>
        </div>

        {/* Mobile Chapter Select */}
        <div className="border-t border-slate-100 bg-slate-50 px-4 py-1.5 lg:hidden">
          <select
            aria-label="Jump to chapter"
            value={activeChapter}
            onChange={(e) => scrollToChapter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            {visibleChapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTag} · {c.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8 sm:px-6">
        {/* Sticky Desktop Table of Contents (hidden in print) */}
        <aside className="no-print hidden w-60 shrink-0 lg:block">
          <div className="sticky top-20 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="mb-2 px-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Manual Contents
              </div>
              <nav className="space-y-0.5" aria-label="Manual table of contents">
                {visibleChapters.map((c) => {
                  const isActive = activeChapter === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => scrollToChapter(c.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                        isActive
                          ? c.domain === 'port'
                            ? 'bg-cyan-50 font-bold text-cyan-900'
                            : c.domain === 'air'
                              ? 'bg-indigo-50 font-bold text-indigo-900'
                              : c.domain === 'warehouse'
                                ? 'bg-blue-50 font-bold text-blue-900'
                                : 'bg-slate-100 font-bold text-slate-900'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold text-slate-400">
                        {c.shortTag}
                      </span>
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {q && (
              <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-[11px] font-medium text-cyan-900">
                Showing <strong>{totalMatches}</strong> matching entries for &ldquo;{query}&rdquo;.
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-[11px] text-slate-600 shadow-2xs">
              <div className="font-bold text-slate-800">Badge Legend</div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <ScopeBadge status="LIVE_IN_SIM" />
                  <span>Interactive in simulator</span>
                </div>
                <div className="flex items-center gap-2">
                  <ScopeBadge status="REAL_WORLD_OPS" />
                  <span>Industry context</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Scrollable Handbook Content */}
        <main className="min-w-0 flex-1 space-y-12">
          {/* CHAPTER 0: OVERVIEW */}
          <section id="overview" className="scroll-mt-24 space-y-5">
            <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[10.5px] font-semibold text-slate-700">
                <Layers className="h-3.5 w-3.5 text-cyan-600" />
                OSCORP LOGISTICS · COMPLETE OPERATIONS MANUAL
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                End-to-End Logistics Handbook: Sea Port (TOS), Air Cargo (CMS) &amp; Warehouse (WMS)
              </h1>
              <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600">
                Read this single-page manual from top to bottom to understand how global freight moves across ocean container terminals, international air cargo gateways, and high-velocity fulfillment warehouses to customer doorsteps—no prior logistics background required.
              </p>

              {/* Sea · Air · Doorstep Supply Chain Flow */}
              <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-[11px] font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-2.5 py-1 text-white">
                  <Anchor className="h-3.5 w-3.5" />
                  01 Maritime Port (TOS)
                </span>
                <span className="text-slate-400">+</span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-white">
                  <Plane className="h-3.5 w-3.5" />
                  02 Air Cargo Hub (CMS)
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                  Drayage / Air-Ride / Rail
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1 text-white">
                  <Warehouse className="h-3.5 w-3.5" />
                  03 Warehouse (WMS)
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
                  Customer Doorstep
                </span>
              </div>

              {/* At-a-Glance Counts */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    label: 'Lifecycle Ops (3 Domains)',
                    value: `${PORT_LIFECYCLE_OPERATIONS.length + AIR_LIFECYCLE_OPERATIONS.length + WAREHOUSE_LIFECYCLE_OPERATIONS.length}`,
                  },
                  {
                    label: 'Step-by-Step Concepts',
                    value: `${PORT_LESSONS.length + AIR_LESSONS.length + LOGISTICS_LESSONS.length}`,
                  },
                  {
                    label: 'Machines & Cargo Cards',
                    value: `${PORT_MACHINES_GUIDE.length + AIR_MACHINES_GUIDE.length + WAREHOUSE_MACHINES_GUIDE.length}`,
                  },
                  { label: 'Glossary Terms', value: `${combinedGlossary.length}` },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
                    <div className="font-mono text-xl font-bold text-slate-900">{stat.value}</div>
                    <div className="text-[11px] text-slate-500">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Complete Simulator Modes Table */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Domain &amp; Mode</th>
                      <th className="py-2 pr-3 font-semibold">Route</th>
                      <th className="py-2 font-semibold">What You Do</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-cyan-800">01 Port Campaign (P01–P06)</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">/port?mission=1..6</td>
                      <td className="py-2">Timed maritime shifts (110s–240s) with manual berthing, yard grooming, dual-cycling &amp; storm faults.</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-cyan-800">01 Port Sandbox &amp; A vs B</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">/port?mode=sandbox|compare</td>
                      <td className="py-2">Free play (Autopilot/Manual) across 4 layouts with harbor audio &amp; VTS VHF radio, or seeded Twin A vs. B benchmarks.</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-indigo-700">02 Air Cargo Campaign (A01–A06)</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">/air?mission=1..6</td>
                      <td className="py-2">Timed widebody hub shifts (110s–240s) covering cold-room optimization, SPX fast-track, ETD holds &amp; fog storms.</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-indigo-700">02 Air Sandbox &amp; A vs B</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">/air?mode=sandbox|compare</td>
                      <td className="py-2">Free play across 4 L-shaped dual-hall layouts with 3-lane airfield, ATC/Pilot VHF radio, or deterministic A vs. B benchmarks.</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-blue-700">03 WMS Campaign (M01–M10)</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">/play?mission=1..10</td>
                      <td className="py-2">Timed fulfillment shifts (90s–300s) covering ABC reslotting, FEFO, jams, outages &amp; 3× flash surges.</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold text-blue-700">03 WMS Practice, Sandbox &amp; A vs B</td>
                      <td className="py-2 pr-3 font-mono text-[11px]">/play?mode=practice|sandbox|compare</td>
                      <td className="py-2">Untimed 10-step guided tour (M0), open sandbox across 5 floorplans, or seeded Twin A vs. B compare.</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="no-print mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onLaunchPortSandbox}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
                >
                  <Anchor className="h-3.5 w-3.5" /> Open Port Sandbox
                </button>
                <button
                  type="button"
                  onClick={onLaunchAirSandbox}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plane className="h-3.5 w-3.5" /> Open Air Cargo Sandbox
                </button>
                <button
                  type="button"
                  onClick={onLaunchWarehouseSandbox}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Warehouse className="h-3.5 w-3.5" /> Open Warehouse Sandbox
                </button>
                <button
                  type="button"
                  onClick={onLaunchPractice}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Play className="h-3.5 w-3.5" /> Try Guided Practice (M0)
                </button>
              </div>
            </div>
          </section>

          {/* PART 1: CONTAINER PORT TERMINAL (TOS) */}
          {showPort && (
            <>
              <section id="port-lifecycle" className="scroll-mt-24 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-200 pb-2">
                  <div>
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-cyan-700">
                      Part 1 · Chapter 1.1
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Container Port Terminal (TOS) — Full 12-Operation Lifecycle
                    </h2>
                  </div>
                  <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-cyan-800">
                    {portOps.length} / {PORT_LIFECYCLE_OPERATIONS.length} shown
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {portOps.map((op) => (
                    <article
                      key={op.id}
                      className="print-card flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-500">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-cyan-700 text-[9.5px] text-white">
                              {String(op.stepOrder).padStart(2, '0')}
                            </span>
                            {op.stage}
                          </span>
                          <ScopeBadge status={op.simStatus} />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{op.title}</h3>
                        <div className="flex flex-wrap gap-1">
                          {op.codes.map((c) => (
                            <span key={c} className="rounded bg-cyan-50 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-cyan-800">
                              {c}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">{op.plainSummary}</p>
                        <p className="text-[11px] text-amber-800">
                          <strong>Everyday:</strong> {op.everydayAnalogy}
                        </p>
                      </div>
                      <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                        <strong className="text-slate-800">Role:</strong> {op.ownerRole} ·{' '}
                        <strong className="text-cyan-800">Key Check:</strong> {op.keyCheck}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section id="port-basics" className="scroll-mt-24 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-200 pb-2">
                  <div>
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-cyan-700">
                      Part 1 · Chapter 1.2
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Port Core Concepts — 10 Step-by-Step Guides
                    </h2>
                  </div>
                </div>

                <div className="space-y-3">
                  {portLessons.map((l) => (
                    <article
                      key={l.id}
                      className="print-card rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10.5px] font-bold text-cyan-700">
                              STEP {String(l.stepNumber).padStart(2, '0')}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {l.industryTerm}
                            </span>
                            <ScopeBadge status={l.simScope ?? 'LIVE_IN_SIM'} />
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-slate-900">
                            {l.simpleTitle}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLaunchPortMission(l.missionId)}
                          className="no-print inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 hover:bg-cyan-100"
                        >
                          <Play className="h-3 w-3" /> Try in P{l.missionId}
                        </button>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">{l.plainSummary}</p>
                      <ol className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {l.steps.map((s, idx) => (
                          <li key={s} className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-700">
                            <span className="mr-1 font-mono font-bold text-cyan-700">{idx + 1}.</span>
                            {s}
                          </li>
                        ))}
                      </ol>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3">
                        <div className="rounded-lg bg-slate-50 p-2 text-slate-600">
                          <strong className="text-slate-800">What happens:</strong> {l.whatHappens}
                        </div>
                        <div className="rounded-lg bg-rose-50/70 p-2 text-rose-800">
                          <strong>If ignored:</strong> {l.ifIgnored}
                        </div>
                        <div className="rounded-lg bg-amber-50/70 p-2 text-amber-900">
                          <strong>Everyday analogy:</strong> {l.everydayAnalogy}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section id="port-equipment-ops" className="scroll-mt-24 space-y-5">
                <div className="border-b border-cyan-200 pb-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-cyan-700">
                    Part 1 · Chapter 1.3
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Port Fleet, Terminal Layouts, Strategies, Playbooks &amp; Campaign
                  </h2>
                </div>

                {/* 13 Port Machines & Cargo */}
                <div>
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                    Machines &amp; Container Types ({portMachines.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {portMachines.map((m) => (
                      <div key={m.id} className="print-card flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
                        <PortMiniSvg id={m.id} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{m.plainName}</span>
                            <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-800">{m.acronym}</span>
                            <ScopeBadge status={m.simStatus ?? 'LIVE_IN_SIM'} />
                          </div>
                          <p className="text-[11px] leading-snug text-slate-600">{m.whatItDoes}</p>
                          <p className="text-[10.5px] text-cyan-800"><strong>Tip:</strong> {m.tip}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4 Terminal Layouts */}
                <div className="print-card overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">4 Terminal Layouts (56×36 Multi-Lane Grid)</h3>
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                        <th className="py-1.5 pr-3">Layout</th>
                        <th className="py-1.5 pr-3">Berths / Cranes</th>
                        <th className="py-1.5 pr-3">Yard Blocks</th>
                        <th className="py-1.5 pr-3">Fleet &amp; Gates</th>
                        <th className="py-1.5">Rail Spur</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {PORT_LAYOUT_SPECS.map((spec) => (
                        <tr key={spec.id}>
                          <td className="py-2 pr-3 font-semibold text-slate-900">{PORT_LAYOUT_NAMES[spec.id]}</td>
                          <td className="py-2 pr-3 font-mono text-[11px]">{spec.berths}</td>
                          <td className="py-2 pr-3">{spec.blocks}</td>
                          <td className="py-2 pr-3">{spec.fleet}</td>
                          <td className="py-2">{spec.rail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* TOS Strategies & Guardrails */}
                <div className="print-card grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs md:grid-cols-2">
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-800">Stacking &amp; Crane Policies</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {[...Object.values(PORT_TOOLTIPS.stacking), ...Object.values(PORT_TOOLTIPS.cranes)].map((t) => (
                        <li key={t.title}>
                          <strong className="text-slate-900">{t.title}:</strong> {t.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-800">Pooling &amp; Self-Healing Guardrails</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {[...Object.values(PORT_TOOLTIPS.pooling), ...Object.values(PORT_TOOLTIPS.guardrails)].map((t) => (
                        <li key={t.title}>
                          <strong className="text-slate-900">{t.title}:</strong> {t.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 3 Port Playbooks */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {PORT_SCENARIO_PLAYBOOKS.map((pb) => (
                    <div key={pb.scenarioId} className="print-card rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                      <span className="font-mono text-[9.5px] font-bold text-cyan-700">{pb.scenarioId}</span>
                      <h4 className="text-xs font-bold text-slate-900">{pb.title}</h4>
                      <p className="mt-1 text-[11px] text-slate-500">{pb.subtitle}</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-[10.5px] text-slate-700">
                        {pb.steps.map((s) => (
                          <li key={s.title}><strong>{s.title}:</strong> {s.detail}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* 6 Port Missions */}
                <div className="print-card overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">6-Mission Port Campaign (P01–P06)</h3>
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                        <th className="py-1.5 pr-3">Code</th>
                        <th className="py-1.5 pr-3">Mission</th>
                        <th className="py-1.5 pr-3">Tier / Shift</th>
                        <th className="py-1.5 pr-3">Layout</th>
                        <th className="py-1.5">Focus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {PORT_MISSION_CATALOG.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2 pr-3 font-mono text-[11px] font-bold text-cyan-800">{m.code}</td>
                          <td className="py-2 pr-3 font-semibold text-slate-900">{m.title}</td>
                          <td className="py-2 pr-3">{m.difficulty} · {m.durationSec}s</td>
                          <td className="py-2 pr-3">{PORT_LAYOUT_NAMES[m.layoutId]}</td>
                          <td className="py-2 text-[11px]">{m.subtitle}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* PART 2: INTERNATIONAL AIR CARGO TERMINAL (CMS) */}
          {showAir && (
            <>
              <section id="air-lifecycle" className="scroll-mt-24 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 pb-2">
                  <div>
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700">
                      Part 2 · Chapter 2.1
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      International Air Cargo Terminal (CMS) — Full 12-Operation Lifecycle
                    </h2>
                  </div>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-indigo-800">
                    {airOps.length} / {AIR_LIFECYCLE_OPERATIONS.length} shown
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {airOps.map((op) => (
                    <article
                      key={op.id}
                      className="print-card flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-500">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-700 text-[9.5px] text-white">
                              {String(op.step).padStart(2, '0')}
                            </span>
                            {op.stage.replace('_', ' ')}
                          </span>
                          <ScopeBadge status={op.status} />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{op.title}</h3>
                        <div className="flex flex-wrap gap-1">
                          {op.iataCodes.map((c) => (
                            <span key={c} className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-indigo-800">
                              {c}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">{op.summary}</p>
                      </div>
                      <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                        <strong className="text-slate-800">Owner:</strong> {op.owner}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section id="air-basics" className="scroll-mt-24 space-y-4">
                <div className="border-b border-indigo-200 pb-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700">
                    Part 2 · Chapter 2.2
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Air Cargo Core Concepts — 8 Step-by-Step Guides
                  </h2>
                </div>

                <div className="space-y-3">
                  {airLessons.map((l) => (
                    <article
                      key={l.id}
                      className="print-card rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10.5px] font-bold text-indigo-700">
                              LESSON {String(l.order).padStart(2, '0')}
                            </span>
                            <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                              {l.tagline}
                            </span>
                            <ScopeBadge status="LIVE_IN_SIM" />
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-slate-900">{l.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLaunchAirMission(Math.min(l.order, AIR_MISSION_CATALOG.length))}
                          className="no-print inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Play className="h-3 w-3" /> Try in A{Math.min(l.order, AIR_MISSION_CATALOG.length)}
                        </button>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">{l.plainEnglish}</p>
                      <div className="mt-2.5 rounded-lg bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-900">
                        <strong>Control Tower Tip:</strong> {l.simTip}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section id="air-equipment-ops" className="scroll-mt-24 space-y-5">
                <div className="border-b border-indigo-200 pb-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700">
                    Part 2 · Chapter 2.3
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Air Fleet, 80×78 L-Shaped Layouts, Strategies, Playbooks &amp; Campaign
                  </h2>
                </div>

                {/* 12 Air Cargo Machines & ULDs */}
                <div>
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                    Aircraft, Ramp Equipment, Hall Automation &amp; ULDs ({airMachines.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {airMachines.map((m) => (
                      <div key={m.id} className="print-card flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
                        <AirMiniSvg id={m.id} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{m.name}</span>
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-800">{m.role}</span>
                            <ScopeBadge status="LIVE_IN_SIM" />
                          </div>
                          <p className="text-[11px] leading-snug text-slate-600">{m.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4 Air Cargo Layouts */}
                <div className="print-card overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                    4 L-Shaped Dual-Hall Air Cargo Layouts (80×78 Grid · 3-Lane Airfield + 5-Lane GSE)
                  </h3>
                  <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                        <th className="py-1.5 pr-3">Layout</th>
                        <th className="py-1.5 pr-3">Stands &amp; Loaders</th>
                        <th className="py-1.5 pr-3">Dedicated GSE Fleet</th>
                        <th className="py-1.5 pr-3">Hall A ETV &amp; Racks</th>
                        <th className="py-1.5">Security &amp; TDAS Docks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {AIR_LAYOUT_SPECS.map((spec) => (
                        <tr key={spec.id}>
                          <td className="py-2 pr-3 font-semibold text-slate-900">{AIR_LAYOUT_NAMES[spec.id]}</td>
                          <td className="py-2 pr-3 font-mono text-[11px]">{spec.stands}</td>
                          <td className="py-2 pr-3">{spec.tugs}</td>
                          <td className="py-2 pr-3">{spec.hall}</td>
                          <td className="py-2">{spec.security}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* CMS Controls & KPIs */}
                <div className="print-card grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs md:grid-cols-2">
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-800">CMS Dispatch &amp; Security Controls</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {Object.values(AIR_TOOLTIPS.controls).map((t) => (
                        <li key={t.title}>
                          <strong className="text-slate-900">{t.title}:</strong> {t.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-800">Air Cargo KPIs &amp; Airfield Architecture</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {Object.values(AIR_TOOLTIPS.kpis).map((t) => (
                        <li key={t.title}>
                          <strong className="text-slate-900">{t.title}:</strong> {t.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 3 Air Scenario Playbooks */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {AIR_SCENARIO_PLAYBOOKS.map((pb) => (
                    <div key={pb.id} className="print-card rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                      <span className="font-mono text-[9.5px] font-bold text-indigo-700">{pb.id} · {pb.difficulty}</span>
                      <h4 className="text-xs font-bold text-slate-900">{pb.title}</h4>
                      <p className="mt-1 text-[11px] text-slate-500">{pb.summary}</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-[10.5px] text-slate-700">
                        {pb.recommendedActions.map((act) => (
                          <li key={act}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* 6 Air Cargo Missions */}
                <div className="print-card overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">6-Mission Air Cargo Campaign (A01–A06)</h3>
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                        <th className="py-1.5 pr-3">Code</th>
                        <th className="py-1.5 pr-3">Mission</th>
                        <th className="py-1.5 pr-3">Tier / Shift</th>
                        <th className="py-1.5 pr-3">Layout</th>
                        <th className="py-1.5">Focus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {AIR_MISSION_CATALOG.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2 pr-3 font-mono text-[11px] font-bold text-indigo-700">{m.code}</td>
                          <td className="py-2 pr-3 font-semibold text-slate-900">{m.title}</td>
                          <td className="py-2 pr-3">{m.difficulty} · {m.durationSec}s</td>
                          <td className="py-2 pr-3">{AIR_LAYOUT_NAMES[m.layoutId]}</td>
                          <td className="py-2 text-[11px]">{m.subtitle}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* PART 3: WAREHOUSE FULFILLMENT (WMS) */}
          {showWh && (
            <>
              <section id="warehouse-lifecycle" className="scroll-mt-24 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-2">
                  <div>
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-blue-700">
                      Part 3 · Chapter 3.1
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Warehouse Fulfillment (WMS) — Full 10-Operation Lifecycle
                    </h2>
                  </div>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-blue-800">
                    {whOps.length} / {WAREHOUSE_LIFECYCLE_OPERATIONS.length} shown
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {whOps.map((op) => (
                    <article
                      key={op.id}
                      className="print-card flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-500">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-700 text-[9.5px] text-white">
                              {String(op.stepOrder).padStart(2, '0')}
                            </span>
                            {op.stage}
                          </span>
                          <ScopeBadge status={op.simStatus} />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{op.title}</h3>
                        <div className="flex flex-wrap gap-1">
                          {op.codes.map((c) => (
                            <span key={c} className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-blue-800">
                              {c}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">{op.plainSummary}</p>
                        <p className="text-[11px] text-amber-800">
                          <strong>Everyday:</strong> {op.everydayAnalogy}
                        </p>
                      </div>
                      <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                        <strong className="text-slate-800">Role:</strong> {op.ownerRole} ·{' '}
                        <strong className="text-blue-700">Key Check:</strong> {op.keyCheck}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section id="warehouse-basics" className="scroll-mt-24 space-y-4">
                <div className="border-b border-blue-200 pb-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-blue-700">
                    Part 3 · Chapter 3.2
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Warehouse Core Concepts — 7 Step-by-Step Guides
                  </h2>
                </div>

                <div className="space-y-3">
                  {whLessons.map((l) => (
                    <article
                      key={l.id}
                      className="print-card rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10.5px] font-bold text-blue-700">
                              STEP {String(l.stepNumber).padStart(2, '0')}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {l.industryTerm}
                            </span>
                            <ScopeBadge status="LIVE_IN_SIM" />
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-slate-900">
                            {l.simpleTitle}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLaunchWarehouseMission(l.missionId)}
                          className="no-print inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <Play className="h-3 w-3" /> Try in M{l.missionId}
                        </button>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">{l.plainSummary}</p>
                      <ol className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {l.steps.map((s, idx) => (
                          <li key={s} className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-700">
                            <span className="mr-1 font-mono font-bold text-blue-700">{idx + 1}.</span>
                            {s}
                          </li>
                        ))}
                      </ol>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3">
                        <div className="rounded-lg bg-slate-50 p-2 text-slate-600">
                          <strong className="text-slate-800">What happens:</strong> {l.whatHappens}
                        </div>
                        <div className="rounded-lg bg-rose-50/70 p-2 text-rose-800">
                          <strong>If ignored:</strong> {l.ifIgnored}
                        </div>
                        <div className="rounded-lg bg-amber-50/70 p-2 text-amber-900">
                          <strong>Everyday analogy:</strong> {l.everydayAnalogy}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section id="warehouse-equipment-ops" className="scroll-mt-24 space-y-5">
                <div className="border-b border-blue-200 pb-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-blue-700">
                    Part 3 · Chapter 3.3
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Warehouse Fleet, Floorplan Layouts, Strategies, Playbooks &amp; Campaign
                  </h2>
                </div>

                {/* 8 Warehouse Machines */}
                <div>
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                    Fleet &amp; Floor Equipment ({whMachines.length})
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {whMachines.map((m) => (
                      <div key={m.id} className="print-card flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
                        <WarehouseMiniSvg id={m.id} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">{m.plainName}</span>
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-blue-800">{m.acronym}</span>
                            <ScopeBadge status={m.simStatus} />
                          </div>
                          <p className="text-[11px] leading-snug text-slate-600">{m.whatItDoes}</p>
                          <p className="text-[10.5px] text-blue-700"><strong>Tip:</strong> {m.tip}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5 Warehouse Layouts */}
                <div className="print-card overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">5 Warehouse Layouts (48×28 Grid)</h3>
                  <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                        <th className="py-1.5 pr-3">Layout</th>
                        <th className="py-1.5 pr-3">Bins</th>
                        <th className="py-1.5 pr-3">Docks &amp; Pack</th>
                        <th className="py-1.5 pr-3">Fleet</th>
                        <th className="py-1.5">Challenge</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {WAREHOUSE_LAYOUT_SPECS.map((spec) => (
                        <tr key={spec.id}>
                          <td className="py-2 pr-3 font-semibold text-slate-900">{WAREHOUSE_LAYOUT_NAMES[spec.id]}</td>
                          <td className="py-2 pr-3 font-mono text-[11px]">{spec.bins}</td>
                          <td className="py-2 pr-3">{spec.docks}</td>
                          <td className="py-2 pr-3 text-[11px]">{spec.fleet}</td>
                          <td className="py-2">{spec.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* WMS Ops & Chaos Guardrails */}
                <div className="print-card grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs md:grid-cols-2">
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-800">Core WMS Controls</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {[TOOLTIPS.ops.pickingStrategy, TOOLTIPS.ops.allocationStrategy, TOOLTIPS.ops.routingAlgorithm, TOOLTIPS.ops.abcOptimizer].map((t) => (
                        <li key={t.title}>
                          <strong className="text-slate-900">{t.title}:</strong> {t.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-800">Chaos Faults &amp; KPIs</h4>
                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      {[TOOLTIPS.kpis.uph, TOOLTIPS.kpis.cycleTime, TOOLTIPS.kpis.sla, TOOLTIPS.kpis.travel].map((t) => (
                        <li key={t.title}>
                          <strong className="text-slate-900">{t.title}:</strong> {t.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 3 Warehouse Playbooks */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {SCENARIO_PLAYBOOKS.map((pb) => (
                    <div key={pb.scenarioId} className="print-card rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                      <span className="font-mono text-[9.5px] font-bold text-blue-700">{pb.scenarioId}</span>
                      <h4 className="text-xs font-bold text-slate-900">{pb.title}</h4>
                      <p className="mt-1 text-[11px] text-slate-500">{pb.subtitle}</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-[10.5px] text-slate-700">
                        {pb.steps.map((s) => (
                          <li key={s.title}><strong>{s.title}:</strong> {s.detail}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* 10 Warehouse Missions */}
                <div className="print-card overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <h3 className="mb-2.5 text-sm font-bold text-slate-900">10-Mission Warehouse Campaign (M01–M10)</h3>
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                        <th className="py-1.5 pr-3">ID</th>
                        <th className="py-1.5 pr-3">Mission</th>
                        <th className="py-1.5 pr-3">Tier / Shift</th>
                        <th className="py-1.5 pr-3">Layout</th>
                        <th className="py-1.5">Focus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {WAREHOUSE_MISSION_CATALOG.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2 pr-3 font-mono text-[11px] font-bold text-blue-700">M{String(m.id).padStart(2, '0')}</td>
                          <td className="py-2 pr-3 font-semibold text-slate-900">{m.title}</td>
                          <td className="py-2 pr-3">{m.difficulty} · {m.durationSec}s</td>
                          <td className="py-2 pr-3">{WAREHOUSE_LAYOUT_NAMES[m.layoutId]}</td>
                          <td className="py-2 text-[11px]">{m.subtitle}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* CHAPTER 4: UNIFIED SEARCHABLE GLOSSARY */}
          <section id="glossary" className="scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-2">
              <div>
                <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Chapter 04
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Unified Logistics Glossary ({filteredGlossary.length} / {combinedGlossary.length})
                </h2>
              </div>
              <div className="no-print flex flex-wrap items-center gap-1.5">
                {(['ALL', 'PORT', 'AIR', 'WMS'] as const).map((dom) => (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => setGlossaryDomain(dom)}
                    className={`rounded-md px-2 py-1 text-[10.5px] font-semibold ${
                      glossaryDomain === dom
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {dom === 'ALL'
                      ? 'All'
                      : dom === 'PORT'
                        ? 'Port TOS'
                        : dom === 'AIR'
                          ? 'Air CMS'
                          : 'Warehouse WMS'}
                  </button>
                ))}
              </div>
            </div>

            <div className="no-print flex flex-wrap gap-1">
              {glossaryCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGlossaryCategory(cat)}
                  className={`rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                    glossaryCategory === cat
                      ? 'bg-cyan-600 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {filteredGlossary.map((g) => (
                <div key={g.id} className="print-card rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900">
                      {g.term}
                      {g.acronym && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-slate-700">
                          {g.acronym}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1">
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[8.5px] font-bold ${
                          g.domain === 'PORT'
                            ? 'bg-cyan-50 text-cyan-800'
                            : g.domain === 'AIR'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {g.domain}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600">
                        {g.category}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700">{g.shortDef}</p>
                  {g.everydayExample && (
                    <p className="mt-1 text-[10.5px] text-amber-800">
                      <strong>Everyday:</strong> {g.everydayExample}
                    </p>
                  )}
                  <p className="mt-1 text-[10.5px] text-slate-500">
                    <strong>Why it matters:</strong> {g.whyItMatters}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* CHAPTER 5: CONTROLS, AUDIO & ARCHITECTURE */}
          <section id="controls-architecture" className="scroll-mt-24 space-y-4 pb-8">
            <div className="border-b border-slate-300 pb-2">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Chapter 05
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Controls, Live Audio / VHF Radio &amp; Production Systems Architecture
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="print-card rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Keyboard className="h-4 w-4 text-cyan-600" />
                  Canvas &amp; Keyboard Shortcuts (All 3 Domains)
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-700">
                  <div><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">Drag</kbd> Pan floorplan / terminal / airfield</div>
                  <div><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">Click</kbd> Inspect vehicles, bays &amp; trigger badges</div>
                  <div><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">Space</kbd> Pause / Play simulation</div>
                  <div><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">1 / 2 / 5</kbd> Simulation speed 1× / 2× / 5×</div>
                  <div><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">[ / ] / T</kbd> Toggle Left / Right / Top HUD</div>
                  <div><kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">R</kbd> Reset zoom &amp; fit canvas view</div>
                </div>
              </div>

              <div className="print-card rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Volume2 className="h-4 w-4 text-emerald-600" />
                  Procedural Audio &amp; Synced VHF Radio
                </div>
                <ul className="space-y-1.5 text-[11px] text-slate-700">
                  <li><strong>Port Harbor Audio:</strong> Ocean waves hitting the quay, distant seagulls, ship horns on every arrival/departure, STS crane clunks &amp; rail horns.</li>
                  <li><strong>Port VTS Radio:</strong> Ship Captains request docking/undocking and wait for Port Control Tower approval before moving.</li>
                  <li><strong>Air Cargo Audio:</strong> Tarmac wind, APU hum, 09L tire chirp &amp; reverse thrust, 09R takeoff spool-up roar, and natural-voice ATC/Pilot clearances.</li>
                </ul>
              </div>

              <div className="print-card rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Cpu className="h-4 w-4 text-indigo-600" />
                  Production Enterprise Mapping
                </div>
                <ul className="space-y-1.5 text-[11px] text-slate-700">
                  <li><strong>TOS / CMS / WMS Engines</strong> → Java Spring Boot orchestration &amp; wave schedulers</li>
                  <li><strong>YardStack, ULD Bays &amp; RackBin</strong> → PostgreSQL (<code>SELECT FOR UPDATE SKIP LOCKED</code>) &amp; LIFO / random-access planners</li>
                  <li><strong>Event Stream &amp; DLQ</strong> → Apache Kafka domain events + idempotent Dead-Letter Topics</li>
                  <li><strong>TAS / TDAS / Wave Backpressure</strong> → Kubernetes HPA &amp; token-bucket rate limiting</li>
                </ul>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
