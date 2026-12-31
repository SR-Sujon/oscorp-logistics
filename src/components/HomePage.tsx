import {
  Anchor,
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Database,
  ExternalLink,
  GitCompareArrows,
  GraduationCap,
  Layers,
  Lock,
  Plane,
  Play,
  Repeat2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  TrainFront,
  Truck,
  Unlock,
  Warehouse,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { AirLessonId } from '../data/airTutorials';
import type { LogisticsLessonId } from '../data/logisticsTutorials';
import type { PortLessonId } from '../data/portTutorials';
import {
  getNextRecommendedMissionId,
  isMissionUnlocked,
  verifyUnlockCode,
  type CampaignProgress,
} from '../engine/campaignProgress';
import {
  AIR_LAYOUT_NAMES,
  AIR_MISSION_CATALOG,
} from '../data/airMissionCatalog';
import {
  WAREHOUSE_LAYOUT_NAMES,
  WAREHOUSE_MISSION_CATALOG,
} from '../data/missionCatalog';
import {
  PORT_LAYOUT_NAMES,
  PORT_MISSION_CATALOG,
} from '../data/portMissionCatalog';
import { useInView } from '../utils/useInView';
import { HeroAirCargoPreview } from './air/HeroAirCargoPreview';
import { HeroLogisticsPreview } from './HeroLogisticsPreview';
import { HeroPortPreview } from './port/HeroPortPreview';

const AirTutorialsModal = lazy(() =>
  import('./air/AirTutorialsModal').then((m) => ({
    default: m.AirTutorialsModal,
  }))
);

const LogisticsTutorialsModal = lazy(() =>
  import('./LogisticsTutorialsModal').then((m) => ({
    default: m.LogisticsTutorialsModal,
  }))
);
const PortTutorialsModal = lazy(() =>
  import('./port/PortTutorialsModal').then((m) => ({
    default: m.PortTutorialsModal,
  }))
);

export type LogisticsCategory = 'WAREHOUSE' | 'CONTAINER_PORT' | 'AIR_CARGO';

interface HomePageProps {
  activeCategory: LogisticsCategory;
  onChangeCategory: (category: LogisticsCategory) => void;
  progress: CampaignProgress;
  portProgress: CampaignProgress;
  airProgress: CampaignProgress;
  onToggleUnlockAll: () => void;
  onResetProgress: () => void;
  onToggleUnlockAllPort: () => void;
  onResetPortProgress: () => void;
  onToggleUnlockAllAir: () => void;
  onResetAirProgress: () => void;
  onLaunchMission: (missionId: number) => void;
  onLaunchPractice: () => void;
  onLaunchSandbox: () => void;
  onLaunchCompare: () => void;
  onLaunchPortMission: (missionId: number) => void;
  onLaunchPortSandbox: () => void;
  onLaunchPortCompare: () => void;
  onLaunchAirMission: (missionId: number) => void;
  onLaunchAirSandbox: () => void;
  onLaunchAirCompare: () => void;
  onOpenManual: (section?: 'all' | 'port' | 'air' | 'warehouse') => void;
}

export function HomePage({
  activeCategory,
  onChangeCategory,
  progress,
  portProgress,
  airProgress,
  onToggleUnlockAll,
  onResetProgress,
  onToggleUnlockAllPort,
  onResetPortProgress,
  onToggleUnlockAllAir,
  onResetAirProgress,
  onLaunchMission,
  onLaunchPractice,
  onLaunchSandbox,
  onLaunchCompare,
  onLaunchPortMission,
  onLaunchPortSandbox,
  onLaunchPortCompare,
  onLaunchAirMission,
  onLaunchAirSandbox,
  onLaunchAirCompare,
  onOpenManual,
}: HomePageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [unlockPromptOpen, setUnlockPromptOpen] = useState(false);
  const [unlockCodeInput, setUnlockCodeInput] = useState('');
  const [unlockError, setUnlockError] = useState(false);
  const [processView, setProcessView] = useState<'OPERATIONS' | 'TECHNICAL'>(
    'OPERATIONS'
  );
  const [tutorialLessonId, setTutorialLessonId] =
    useState<LogisticsLessonId | null>(null);
  const [portTutorialLessonId, setPortTutorialLessonId] =
    useState<PortLessonId | null>(null);
  const [airTutorialLessonId, setAirTutorialLessonId] =
    useState<AirLessonId | null>(null);
  const [sandboxMenuOpen, setSandboxMenuOpen] = useState(false);
  const sandboxMenuRef = useRef<HTMLDivElement>(null);
  const { ref: flowLineRef, inView: flowLineInView } = useInView('100px');

  useEffect(() => {
    if (!sandboxMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        sandboxMenuRef.current &&
        !sandboxMenuRef.current.contains(e.target as Node)
      ) {
        setSandboxMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSandboxMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sandboxMenuOpen]);

  const isPort = activeCategory === 'CONTAINER_PORT';
  const isAir = activeCategory === 'AIR_CARGO';
  const completedWhCount = Object.keys(progress.completed).length;
  const completedPortCount = Object.keys(portProgress.completed).length;
  const completedAirCount = Object.keys(airProgress.completed).length;
  const nextMissionId = getNextRecommendedMissionId(
    progress,
    WAREHOUSE_MISSION_CATALOG.length
  );
  const nextPortMissionId = getNextRecommendedMissionId(
    portProgress,
    PORT_MISSION_CATALOG.length
  );
  const nextAirMissionId = getNextRecommendedMissionId(
    airProgress,
    AIR_MISSION_CATALOG.length
  );
  const totalWhStars = Object.values(progress.completed).reduce(
    (sum, rec) => sum + rec.stars,
    0
  );
  const totalPortStars = Object.values(portProgress.completed).reduce(
    (sum, rec) => sum + rec.stars,
    0
  );
  const totalAirStars = Object.values(airProgress.completed).reduce(
    (sum, rec) => sum + rec.stars,
    0
  );

  const currentProgress = isPort ? portProgress : isAir ? airProgress : progress;
  const currentCompleted = isPort
    ? completedPortCount
    : isAir
      ? completedAirCount
      : completedWhCount;
  const onCurrentReset = isPort
    ? onResetPortProgress
    : isAir
      ? onResetAirProgress
      : onResetProgress;
  const onCurrentToggleUnlock = isPort
    ? onToggleUnlockAllPort
    : isAir
      ? onToggleUnlockAllAir
      : onToggleUnlockAll;

  const exploreDomain = (cat: LogisticsCategory) => {
    onChangeCategory(cat);
    document
      .getElementById('domain-details')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-900">
                Oscorp Logistics
              </div>
              <div className="text-[11px] text-slate-500">
                Sea · Air · Doorstep Logistics Digital Twin
              </div>
            </div>
          </div>

          <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 md:flex">
            <button
              type="button"
              onClick={() => exploreDomain('CONTAINER_PORT')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                isPort
                  ? 'bg-white text-cyan-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Anchor className="h-3.5 w-3.5" />
              Port (TOS)
            </button>
            <button
              type="button"
              onClick={() => exploreDomain('AIR_CARGO')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                isAir
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Plane className="h-3.5 w-3.5" />
              Air Cargo (CMS)
            </button>
            <button
              type="button"
              onClick={() => exploreDomain('WAREHOUSE')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                !isPort && !isAir
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Warehouse className="h-3.5 w-3.5" />
              Warehouse (WMS)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenManual('all')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-slate-600" />
              <span className="hidden sm:inline">Manual</span>
            </button>

            <div className="relative" ref={sandboxMenuRef}>
              <div
                className={`inline-flex items-stretch overflow-hidden rounded-lg text-white shadow-2xs ${
                  isPort
                    ? 'bg-cyan-600'
                    : isAir
                      ? 'bg-indigo-600'
                      : 'bg-blue-600'
                }`}
              >
                <button
                  type="button"
                  onClick={
                    isPort
                      ? onLaunchPortSandbox
                      : isAir
                        ? onLaunchAirSandbox
                        : onLaunchSandbox
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                    isPort
                      ? 'hover:bg-cyan-700'
                      : isAir
                        ? 'hover:bg-indigo-700'
                        : 'hover:bg-blue-700'
                  }`}
                >
                  {isPort ? (
                    <Anchor className="h-3.5 w-3.5" />
                  ) : isAir ? (
                    <Plane className="h-3.5 w-3.5" />
                  ) : (
                    <Warehouse className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isPort
                      ? 'Port Sandbox'
                      : isAir
                        ? 'Air Cargo Sandbox'
                        : 'Warehouse Sandbox'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Choose sandbox or comparison mode"
                  aria-expanded={sandboxMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setSandboxMenuOpen((open) => !open)}
                  className={`inline-flex items-center border-l border-white/25 px-2 py-1.5 transition-colors ${
                    isPort
                      ? 'hover:bg-cyan-700'
                      : isAir
                        ? 'hover:bg-indigo-700'
                        : 'hover:bg-blue-700'
                  }`}
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      sandboxMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {sandboxMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    Launch Sandbox or Compare
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1 rounded-lg p-1 hover:bg-slate-50">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSandboxMenuOpen(false);
                          onLaunchPortSandbox();
                        }}
                        className="flex flex-1 items-center gap-2.5 px-1.5 py-1 text-left"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-cyan-50 text-cyan-700">
                          <Anchor className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          <span className="block text-xs font-semibold text-slate-900">
                            Container Port (TOS)
                          </span>
                          <span className="block text-[10.5px] text-slate-500">
                            Ships, STS cranes, 3D stacks &amp; rail
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSandboxMenuOpen(false);
                          onLaunchPortCompare();
                        }}
                        className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-600 hover:border-cyan-300 hover:text-cyan-700"
                      >
                        A vs B
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1 rounded-lg p-1 hover:bg-slate-50">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSandboxMenuOpen(false);
                          onLaunchAirSandbox();
                        }}
                        className="flex flex-1 items-center gap-2.5 px-1.5 py-1 text-left"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-700">
                          <Plane className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          <span className="block text-xs font-semibold text-slate-900">
                            Air Cargo (CMS)
                          </span>
                          <span className="block text-[10.5px] text-slate-500">
                            3-lane airfield, ETV ULDs &amp; ATC audio
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSandboxMenuOpen(false);
                          onLaunchAirCompare();
                        }}
                        className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                      >
                        A vs B
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1 rounded-lg p-1 hover:bg-slate-50">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSandboxMenuOpen(false);
                          onLaunchSandbox();
                        }}
                        className="flex flex-1 items-center gap-2.5 px-1.5 py-1 text-left"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                          <Warehouse className="h-3.5 w-3.5" />
                        </span>
                        <span>
                          <span className="block text-xs font-semibold text-slate-900">
                            Warehouse (WMS)
                          </span>
                          <span className="block text-[10.5px] text-slate-500">
                            Picking waves, conveyors &amp; trucks
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSandboxMenuOpen(false);
                          onLaunchCompare();
                        }}
                        className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-700"
                      >
                        A vs B
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6">
        {/* LAYER 1: Combined Unified Welcome Hero showing BOTH Domains immediately */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-cyan-600" />
              Multi-Domain Logistics Digital Twin · 100% Client-Side 60fps
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 text-balance sm:text-4xl">
              Master End-to-End Logistics—
              <br className="hidden sm:inline" />
              From Ocean &amp; Air Hubs to Fulfillment Warehouses.
            </h1>

            <p className="mt-3 text-sm font-medium text-slate-700 text-balance sm:text-base">
              Ever wondered what happens between a cargo ship or freighter
              arriving and a package reaching your door?
            </p>

            <p className="mx-auto mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 text-pretty sm:text-[15px]">
              <strong>Oscorp Logistics</strong> turns that hidden world into a
              live 60fps simulation right in your browser: coordinate ships &amp;
              cranes at a{' '}
              <strong className="text-cyan-800">
                Container Port (TOS)
              </strong>
              , turn widebody freighters &amp; cold-chain ULDs at an{' '}
              <strong className="text-indigo-700">
                Air Cargo Terminal (CMS)
              </strong>
              , then power order fulfillment inside a{' '}
              <strong className="text-blue-700">Warehouse (WMS)</strong>.
            </p>

            {/* Connected Supply Chain Strip */}
            <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 font-mono text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5 text-cyan-800">
                <Anchor className="h-3.5 w-3.5" />
                01 Ocean Port (TOS)
              </span>
              <span className="text-slate-400">+</span>
              <span className="inline-flex items-center gap-1.5 text-indigo-700">
                <Plane className="h-3.5 w-3.5" />
                02 Air Cargo (CMS)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="inline-flex items-center gap-1.5 text-blue-700">
                <Warehouse className="h-3.5 w-3.5" />
                03 Warehouse (WMS)
              </span>
            </div>
          </div>

          {/* Unified Serial Full-Width Multimodal Showcase Cards (01 Port -> 02 Air -> 03 Warehouse) */}
          <div className="mt-8 space-y-5">
            {/* 01 · Container Port Terminal (TOS) — Full-Width Wide View */}
            <div
              className={`grid grid-cols-1 items-center gap-5 rounded-2xl border p-4 transition-all lg:grid-cols-[1.15fr_1fr] ${
                isPort
                  ? 'border-cyan-500 bg-cyan-50/25 shadow-sm ring-1 ring-cyan-200'
                  : 'border-slate-200 bg-slate-50/40 hover:border-cyan-400'
              }`}
            >
              <HeroPortPreview
                nextMissionId={nextPortMissionId}
                onPlay={() => onLaunchPortMission(nextPortMissionId)}
              />

              <div className="flex h-full flex-col justify-between gap-4 py-1">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-xs">
                        <Anchor className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-cyan-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-800">
                            01
                          </span>
                          <h2 className="text-base font-bold text-slate-900">
                            Container Port Terminal (TOS)
                          </h2>
                        </div>
                        <p className="text-xs text-slate-600">
                          56×36 maritime terminal · 4 layouts · STS/RTG cranes ·
                          ITVs &amp; intermodal rail
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-cyan-800">
                      {completedPortCount}/6 Shifts
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    Command an ocean container gateway from berth pockets to
                    OCR gatehouses: berth feeder and deepwater ships along a
                    collision-free two-lane fairway, orchestrate dual-cycling
                    STS quay cranes, eliminate 3D LIFO stack rehandles, and
                    dispatch drayage trucks and freight trains inland.
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
                      <span>STS Dual-Cycling &amp; Pooled ITVs</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
                      <span>3D LIFO Stacking &amp; Yard Grooming</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
                      <span>Reefer -18°C, Hazmat &amp; Customs EDI</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
                      <span>Intermodal Rail RMG &amp; OCR Gates</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-cyan-700">
                        4 Topologies
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Feeder → Auto RMG
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-emerald-700">
                        10 Lessons
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Animated Port Guide
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-rose-700">
                        5 Chaos Faults
                      </div>
                      <div className="text-[10px] text-slate-500">
                        3 Self-Healing Rules
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exploreDomain('CONTAINER_PORT')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-cyan-700"
                  >
                    Explore Port Modes
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onLaunchPortSandbox}
                    className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Sandbox
                  </button>
                  <button
                    type="button"
                    onClick={onLaunchPortCompare}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    A vs B
                  </button>
                </div>
              </div>
            </div>

            {/* Serial Multimodal Connector 01 -> 02 */}
            <div className="flex items-center justify-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[10.5px] font-semibold text-slate-500">
                <Plane className="h-3 w-3 text-indigo-600" />
                High-Velocity Express &amp; Pharma Air Freight Gateway
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* 02 · Air Cargo Terminal (CMS) — Full-Width Wide View */}
            <div
              className={`grid grid-cols-1 items-center gap-5 rounded-2xl border p-4 transition-all lg:grid-cols-[1.15fr_1fr] ${
                isAir
                  ? 'border-indigo-500 bg-indigo-50/25 shadow-sm ring-1 ring-indigo-200'
                  : 'border-slate-200 bg-slate-50/40 hover:border-indigo-400'
              }`}
            >
              <HeroAirCargoPreview
                nextMissionId={nextAirMissionId}
                onPlay={() => onLaunchAirMission(nextAirMissionId)}
              />

              <div className="flex h-full flex-col justify-between gap-4 py-1">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                        <Plane className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-800">
                            02
                          </span>
                          <h2 className="text-base font-bold text-slate-900">
                            Air Cargo Terminal (CMS)
                          </h2>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.2 font-mono text-[9px] font-bold text-emerald-700">
                            NEW
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          60×48 international air hub · 4 layouts · ETV hall ·
                          X-Ray SPX &amp; CEIV Pharma
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-indigo-800">
                      {completedAirCount}/6 Shifts
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    Manage time-critical widebody freighter turnarounds against
                    rigid STD slot windows: unload main-deck PMC pallets and
                    lower-deck AKE containers via MDL/LDL loaders, shuttle ULDs
                    across a 4-lane GSE highway into automated ETV racks and
                    CEIV cold rooms, clear X-Ray SPX &amp; e-AWB customs, and
                    dispatch forwarder trucks to fulfillment.
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span>Dual-Deck MDL/LDL &amp; 4-Lane GSE</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span>Random-Access ETV &amp; BUP Lanes</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span>Dual-View X-Ray SPX &amp; ETD Holds</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                      <span>CEIV Pharma +4°C &amp; TDAS Docks</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-indigo-700">
                        4 Topologies
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Regional → Mega Hub
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-cyan-700">
                        8 Lessons
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Air Cargo Guide
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-rose-700">
                        5 Chaos Faults
                      </div>
                      <div className="text-[10px] text-slate-500">
                        3 Self-Healing Rules
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exploreDomain('AIR_CARGO')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700"
                  >
                    Explore Air Modes
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onLaunchAirSandbox}
                    className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Sandbox
                  </button>
                  <button
                    type="button"
                    onClick={onLaunchAirCompare}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    A vs B
                  </button>
                </div>
              </div>
            </div>

            {/* Serial Multimodal Connector 02 -> 03 */}
            <div className="flex items-center justify-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[10.5px] font-semibold text-slate-500">
                <ArrowDown className="h-3 w-3 text-cyan-600" />
                Cleared Ocean &amp; Air Freight Dispatched by Truck to Fulfillment
                <ArrowDown className="h-3 w-3 text-indigo-600" />
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* 03 · Warehouse Fulfillment (WMS) — Full-Width Wide View */}
            <div
              className={`grid grid-cols-1 items-center gap-5 rounded-2xl border p-4 transition-all lg:grid-cols-[1.15fr_1fr] ${
                !isPort && !isAir
                  ? 'border-blue-400 bg-blue-50/25 shadow-sm ring-1 ring-blue-200'
                  : 'border-slate-200 bg-slate-50/40 hover:border-blue-300'
              }`}
            >
              <HeroLogisticsPreview
                nextMissionId={nextMissionId}
                onPlay={() => onLaunchMission(nextMissionId)}
              />

              <div className="flex h-full flex-col justify-between gap-4 py-1">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                        <Warehouse className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-blue-700">
                            03
                          </span>
                          <h2 className="text-base font-bold text-slate-900">
                            Warehouse Fulfillment (WMS)
                          </h2>
                        </div>
                        <p className="text-xs text-slate-600">
                          48×28 floorplan · 5 layouts · ABC slotting · conveyors
                          &amp; delivery trucks
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-blue-700">
                      {completedWhCount}/10 Shifts
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    Receive ocean drayage and air-ride forwarder trucks at
                    inbound docks, stage and put away lot-tracked inventory via
                    EPJs and reach forklifts, run ABC velocity reslotting, and
                    orchestrate human pickers, AMRs, and motorized sortation
                    conveyors to beat Express and Ground carrier cutoffs.
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>Single, Batch, Wave &amp; Zone Picking</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>FIFO / FEFO Lot &amp; ABC Auto-Reslot</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>Congestion A* &amp; Motorized Belts</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>Ghost Stock DLQ &amp; Wave Backpressure</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-blue-700">
                        5 Topologies
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Classic → Mega Hub
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-emerald-700">
                        M0 Practice
                      </div>
                      <div className="text-[10px] text-slate-500">
                        10-Step Guided Tour
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                      <div className="font-mono text-xs font-bold text-rose-700">
                        5 Chaos Faults
                      </div>
                      <div className="text-[10px] text-slate-500">
                        3 Self-Healing Rules
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exploreDomain('WAREHOUSE')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-blue-700"
                  >
                    Explore Warehouse Modes
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onLaunchSandbox}
                    className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Sandbox
                  </button>
                  <button
                    type="button"
                    onClick={onLaunchCompare}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" />
                    A vs B
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LAYER 2: Interactive Domain Deep-Dive Section */}
        <div id="domain-details" className="scroll-mt-20 space-y-10">
          {/* Domain Detail Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
            <div className="inline-flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeCategory('CONTAINER_PORT')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                  isPort
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-cyan-50 hover:text-cyan-800'
                }`}
              >
                <Anchor className="h-4 w-4" />
                Container Port Terminal (TOS)
                <span className="rounded-full bg-white/20 px-1.5 py-0.2 font-mono text-[10px]">
                  6 Shifts
                </span>
              </button>
              <button
                type="button"
                onClick={() => onChangeCategory('AIR_CARGO')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                  isAir
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-800'
                }`}
              >
                <Plane className="h-4 w-4" />
                Air Cargo Terminal (CMS)
                <span className="rounded-full bg-white/20 px-1.5 py-0.2 font-mono text-[10px]">
                  6 Shifts
                </span>
              </button>
              <button
                type="button"
                onClick={() => onChangeCategory('WAREHOUSE')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                  !isPort && !isAir
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Warehouse className="h-4 w-4" />
                Warehouse Fulfillment (WMS)
                <span className="rounded-full bg-white/20 px-1.5 py-0.2 font-mono text-[10px]">
                  10 Shifts
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  isPort
                    ? setPortTutorialLessonId('berthing')
                    : isAir
                      ? setAirTutorialLessonId('taxi-stand')
                      : setTutorialLessonId('receiving')
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  isPort
                    ? 'border-cyan-200 bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
                    : isAir
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                      : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                {isPort
                  ? 'Port Basics (10)'
                  : isAir
                    ? 'Air Basics (8)'
                    : 'Warehouse Basics (7)'}
              </button>
              <button
                type="button"
                onClick={() =>
                  isPort
                    ? onLaunchPortMission(nextPortMissionId)
                    : isAir
                      ? onLaunchAirMission(nextAirMissionId)
                      : onLaunchMission(nextMissionId)
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white ${
                  isPort
                    ? 'bg-cyan-600 hover:bg-cyan-700'
                    : isAir
                      ? 'bg-indigo-600 hover:bg-indigo-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                {currentCompleted > 0
                  ? `Continue ${isPort ? `P${nextPortMissionId}` : isAir ? `A${nextAirMissionId}` : `M${nextMissionId}`}`
                  : `Start ${isPort ? 'P1' : isAir ? 'A1' : 'M1'}`}
              </button>
            </div>
          </div>

          {/* End-to-End Flow */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  {isPort
                    ? 'How Container Port Operations Flow End-to-End'
                    : isAir
                      ? 'How Air Cargo Terminal Operations Flow End-to-End'
                      : 'How Fulfillment Operations Flow End-to-End'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isPort
                    ? 'Click any stage below to learn how vessels, cranes, yard stacks, gatehouses & rail connect.'
                    : isAir
                      ? 'Click any stage below to learn how freighters, loaders, ETV racks, X-Ray SPX & forwarder trucks connect.'
                      : 'New to logistics? Click any step below to watch a plain-English animated tutorial of how the warehouse works.'}
                </p>
              </div>
            </div>

            <div ref={flowLineRef} className={`relative ${flowLineInView ? '' : 'svg-anim-paused'}`}>
              <svg
                className="pointer-events-none absolute top-1/2 left-0 hidden h-6 w-full -translate-y-1/2 lg:block"
                viewBox="0 0 1000 24"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <line
                  x1="40"
                  y1="12"
                  x2="960"
                  y2="12"
                  stroke={isPort ? '#67E8F9' : isAir ? '#A5B4FC' : '#93C5FD'}
                  strokeWidth="2.5"
                  strokeDasharray="8 8"
                  className="anim-dash"
                />
              </svg>

              <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {isPort
                  ? [
                      {
                        lessonId: 'berthing' as PortLessonId,
                        step: '01 · QUAYSIDE',
                        title: 'Vessels & STS Cranes',
                        desc: 'Berth ocean ships along the pocket and discharge imports down to the apron.',
                        icon: Anchor,
                        accent: 'text-cyan-700 bg-cyan-50 border-cyan-200',
                      },
                      {
                        lessonId: 'stacking' as PortLessonId,
                        step: '02 · STACKING',
                        title: '3D Yard & Rehandles',
                        desc: 'Stack 4–5 high by departure cutoff so urgent boxes stay accessible on top.',
                        icon: Layers,
                        accent: 'text-blue-700 bg-blue-50 border-blue-200',
                      },
                      {
                        lessonId: 'dual_cycling' as PortLessonId,
                        step: '03 · HAULAGE',
                        title: 'Dual-Cycling & ITVs',
                        desc: 'Pair import unloads with export loads and route ITVs along clear avenues.',
                        icon: Repeat2,
                        accent: 'text-teal-700 bg-teal-50 border-teal-200',
                      },
                      {
                        lessonId: 'gate_rail' as PortLessonId,
                        step: '04 · GATE & RAIL',
                        title: 'Drayage & Intermodal',
                        desc: 'Clear OCR gate trucks through Customs EDI and load outbound rail trains.',
                        icon: TrainFront,
                        accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
                      },
                      {
                        lessonId: 'reefer_customs' as PortLessonId,
                        step: '05 · RESILIENCE',
                        title: 'Storms, Reefers & EDI',
                        desc: 'Protect cold-chain temps, repair STS faults & recover Customs DLQ messages.',
                        icon: ShieldCheck,
                        accent: 'text-rose-700 bg-rose-50 border-rose-200',
                      },
                    ].map((card) => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.step}
                          type="button"
                          onClick={() => setPortTutorialLessonId(card.lessonId)}
                          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-sm"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] font-semibold text-slate-400">
                                {card.step}
                              </span>
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.accent}`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                            </div>
                            <h3 className="mt-2.5 text-xs font-semibold text-slate-900">
                              {card.title}
                            </h3>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                              {card.desc}
                            </p>
                          </div>
                          <div className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-700 group-hover:underline">
                            <span>Open visual lesson</span>
                            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </button>
                      );
                    })
                  : isAir
                    ? [
                        {
                          lessonId: 'taxi-stand' as AirLessonId,
                          step: '01 · AIRSIDE',
                          title: 'Taxiway & Apron Stands',
                          desc: 'Guide widebody freighters along one-way taxiways and park nose-in without wingtip conflicts.',
                          icon: Plane,
                          accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
                        },
                        {
                          lessonId: 'dual-loaders' as AirLessonId,
                          step: '02 · RAMP',
                          title: 'MDL/LDL & Dolly Trains',
                          desc: 'Unload main-deck PMC pallets and belly AKE cans concurrently via GSE tow-tractors.',
                          icon: Repeat2,
                          accent: 'text-amber-700 bg-amber-50 border-amber-200',
                        },
                        {
                          lessonId: 'etv-hall' as AirLessonId,
                          step: '03 · CARGO HALL',
                          title: 'ETV Racks & CEIV Cold',
                          desc: 'Store ULDs with direct random access and keep active RKN pharma units at +2°C to +8°C.',
                          icon: Layers,
                          accent: 'text-cyan-700 bg-cyan-50 border-cyan-200',
                        },
                        {
                          lessonId: 'xray-spx' as AirLessonId,
                          step: '04 · SECURITY',
                          title: 'X-Ray SPX & e-AWB',
                          desc: 'Screen outbound pallets for SPX status, clear ETD alarms & release imports via customs EDI.',
                          icon: ShieldCheck,
                          accent: 'text-violet-700 bg-violet-50 border-violet-200',
                        },
                        {
                          lessonId: 'tdas-warehouse' as AirLessonId,
                          step: '05 · LANDSIDE',
                          title: 'TDAS Docks → Warehouse',
                          desc: 'Schedule forwarder box trucks & reefer semis to haul cleared pallets to Oscorp Warehouses.',
                          icon: Truck,
                          accent: 'text-blue-700 bg-blue-50 border-blue-200',
                        },
                      ].map((card) => {
                        const Icon = card.icon;
                        return (
                          <button
                            key={card.step}
                            type="button"
                            onClick={() => setAirTutorialLessonId(card.lessonId)}
                            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-sm"
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[10px] font-semibold text-slate-400">
                                  {card.step}
                                </span>
                                <span
                                  className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.accent}`}
                                >
                                  <Icon className="h-3.5 w-3.5" />
                                </span>
                              </div>
                              <h3 className="mt-2.5 text-xs font-semibold text-slate-900">
                                {card.title}
                              </h3>
                              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                                {card.desc}
                              </p>
                            </div>
                            <div className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 group-hover:underline">
                              <span>Open visual lesson</span>
                              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                            </div>
                          </button>
                        );
                      })
                    : [
                      {
                        lessonId: 'receiving' as LogisticsLessonId,
                        step: '01 · RECEIVING',
                        title: 'Inbound Supply Trucks',
                        desc: 'Delivery trucks unload boxes into a temporary waiting area before shelves are refilled.',
                        icon: Truck,
                        accent: 'text-indigo-600 bg-indigo-50 border-indigo-200',
                      },
                      {
                        lessonId: 'slotting' as LogisticsLessonId,
                        step: '02 · SLOTTING',
                        title: 'Smart Shelf Placement',
                        desc: 'Keep fast-selling items near packing tables and grab older stock first.',
                        icon: Layers,
                        accent: 'text-blue-600 bg-blue-50 border-blue-200',
                      },
                      {
                        lessonId: 'picking' as LogisticsLessonId,
                        step: '03 · PICK & ROUTE',
                        title: 'Collecting Orders',
                        desc: 'Pickers and helper robots batch orders together and walk around busy aisles.',
                        icon: Sliders,
                        accent: 'text-teal-600 bg-teal-50 border-teal-200',
                      },
                      {
                        lessonId: 'shipping' as LogisticsLessonId,
                        step: '04 · DISPATCH',
                        title: 'Pack, Belts & Trucks',
                        desc: 'Boxes ride conveyor belts to Dock Loaders that fill outbound delivery trucks.',
                        icon: CheckCircle2,
                        accent: 'text-emerald-600 bg-emerald-50 border-emerald-200',
                      },
                      {
                        lessonId: 'charging' as LogisticsLessonId,
                        step: '05 · RECOVERY',
                        title: 'Charging & Quick Fixes',
                        desc: 'Robots rotate through charging bays while you solve printer, Wi-Fi & spill hiccups.',
                        icon: ShieldCheck,
                        accent: 'text-rose-600 bg-rose-50 border-rose-200',
                      },
                    ].map((card) => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.step}
                          type="button"
                          onClick={() => setTutorialLessonId(card.lessonId)}
                          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-sm"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] font-semibold text-slate-400">
                                {card.step}
                              </span>
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.accent}`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                            </div>
                            <h3 className="mt-2.5 text-xs font-semibold text-slate-900">
                              {card.title}
                            </h3>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                              {card.desc}
                            </p>
                          </div>
                          <div className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 group-hover:underline">
                            <span>Watch animated guide</span>
                            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </button>
                      );
                    })}
              </div>
            </div>
          </section>

          {/* Campaign Map */}
          <section id="campaign-missions" className="scroll-mt-20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  {isPort
                    ? '6-Mission Container Port Campaign'
                    : isAir
                      ? '6-Mission Air Cargo Campaign'
                      : '10-Mission Fulfillment Campaign'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isPort ? (
                    <>
                      Progress from a {PORT_MISSION_CATALOG[0].durationSec}s feeder call
                      to a {PORT_MISSION_CATALOG[PORT_MISSION_CATALOG.length - 1].durationSec}s
                      Automated RMG typhoon storm · Completed:{' '}
                      <strong className="font-mono text-slate-800">
                        {completedPortCount}/6
                      </strong>{' '}
                      · Stars:{' '}
                      <strong className="font-mono text-amber-600">
                        {totalPortStars}/18
                      </strong>
                    </>
                  ) : isAir ? (
                    <>
                      Progress from a {AIR_MISSION_CATALOG[0].durationSec}s regional freighter turn
                      to a {AIR_MISSION_CATALOG[AIR_MISSION_CATALOG.length - 1].durationSec}s
                      Mega Express peak storm · Completed:{' '}
                      <strong className="font-mono text-slate-800">
                        {completedAirCount}/6
                      </strong>{' '}
                      · Stars:{' '}
                      <strong className="font-mono text-amber-600">
                        {totalAirStars}/18
                      </strong>
                    </>
                  ) : (
                    <>
                      Progress from a {WAREHOUSE_MISSION_CATALOG[0].durationSec}s opening shift to
                      a {WAREHOUSE_MISSION_CATALOG[WAREHOUSE_MISSION_CATALOG.length - 1].durationSec}s Mega Hub
                      chaos incident · Completed:{' '}
                      <strong className="font-mono text-slate-800">
                        {completedWhCount}/10
                      </strong>{' '}
                      · Stars:{' '}
                      <strong className="font-mono text-amber-600">
                        {totalWhStars}/30
                      </strong>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {confirmReset ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs">
                    <span className="font-medium text-rose-800">
                      Reset all to {isPort ? 'P1' : isAir ? 'A1' : 'M1'}?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onCurrentReset();
                        setConfirmReset(false);
                      }}
                      className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={currentCompleted === 0 && !currentProgress.unlockAll}
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Progress
                  </button>
                )}

                {currentProgress.unlockAll ? (
                  <button
                    type="button"
                    onClick={onCurrentToggleUnlock}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    All Unlocked
                  </button>
                ) : unlockPromptOpen ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (verifyUnlockCode(unlockCodeInput)) {
                        onCurrentToggleUnlock();
                        setUnlockPromptOpen(false);
                        setUnlockCodeInput('');
                        setUnlockError(false);
                      } else {
                        setUnlockError(true);
                      }
                    }}
                    className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs shadow-2xs"
                  >
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="password"
                      value={unlockCodeInput}
                      onChange={(e) => {
                        setUnlockCodeInput(e.target.value);
                        if (unlockError) setUnlockError(false);
                      }}
                      placeholder="Passcode"
                      autoFocus
                      aria-label="Master unlock passcode"
                      className={`w-24 rounded border px-2 py-0.5 font-mono text-xs focus:outline-none ${
                        unlockError
                          ? 'border-rose-400 bg-rose-50 text-rose-800'
                          : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-blue-500'
                      }`}
                    />
                    <button
                      type="submit"
                      className="rounded bg-blue-600 px-2 py-0.5 font-semibold text-white hover:bg-blue-700"
                    >
                      Unlock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockPromptOpen(false);
                        setUnlockCodeInput('');
                        setUnlockError(false);
                      }}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    {unlockError && (
                      <span className="font-medium text-rose-600">
                        Invalid code
                      </span>
                    )}
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockPromptOpen(true);
                      setUnlockError(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Unlock All
                  </button>
                )}
              </div>
            </div>

            {!isPort && !isAir && (
              <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50/80 via-white to-blue-50/60 p-4 shadow-2xs md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold tracking-wide text-emerald-700">
                        M0 · GUIDED PRACTICE
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        10 Steps · No Timer
                      </span>
                    </div>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
                      Tour every Control Tower HUD panel in plain English, then
                      practice a full warehouse shift step by step.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onLaunchPractice}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 md:self-center"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Guided Practice
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {isAir ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {AIR_MISSION_CATALOG.map((m) => {
                  const unlocked = isMissionUnlocked(airProgress, m.id);
                  const record = airProgress.completed[m.id];
                  const diffPill =
                    m.difficulty === 'Boss' || m.difficulty === 'Very Hard'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : m.difficulty === 'Hard'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-indigo-50 text-indigo-800 border-indigo-200';

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 shadow-2xs transition-all ${
                        unlocked
                          ? 'border-slate-200 bg-white hover:border-indigo-400 hover:shadow-sm'
                          : 'border-slate-200 bg-slate-100/70 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-slate-400">
                            {m.code}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${diffPill}`}
                          >
                            {m.difficulty}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-slate-900">
                          {m.title}
                        </h3>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">
                          {m.subtitle}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {m.durationSec}s
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {AIR_LAYOUT_NAMES[m.layoutId]}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        {record ? (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                              {record.bestRank}
                            </span>
                            <div className="flex items-center">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3 w-3 ${
                                    n <= record.stars
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10.5px] font-medium text-slate-400">
                            {unlocked ? 'Ready' : 'Locked'}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onLaunchAirMission(m.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          <Play className="h-3 w-3" />
                          {record ? 'Replay' : 'Play'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : isPort ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PORT_MISSION_CATALOG.map((m) => {
                  const unlocked = isMissionUnlocked(portProgress, m.id);
                  const record = portProgress.completed[m.id];
                  const diffPill =
                    m.difficulty === 'Boss' || m.difficulty === 'Very Hard'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : m.difficulty === 'Hard'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-cyan-50 text-cyan-800 border-cyan-200';

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 shadow-2xs transition-all ${
                        unlocked
                          ? 'border-slate-200 bg-white hover:border-cyan-400 hover:shadow-sm'
                          : 'border-slate-200 bg-slate-100/70 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-slate-400">
                            {m.code}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${diffPill}`}
                          >
                            {m.difficulty}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-slate-900">
                          {m.title}
                        </h3>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">
                          {m.subtitle}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {m.durationSec}s
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {PORT_LAYOUT_NAMES[m.layoutId]}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        {record ? (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                              {record.bestRank}
                            </span>
                            <div className="flex items-center">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3 w-3 ${
                                    n <= record.stars
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-slate-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {unlocked ? 'Not played' : 'Locked'}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onLaunchPortMission(m.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            unlocked
                              ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                              : 'cursor-not-allowed bg-slate-200 text-slate-500'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <Play className="h-3 w-3" /> Play
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" /> P{m.id - 1}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {WAREHOUSE_MISSION_CATALOG.map((m) => {
                  const unlocked = isMissionUnlocked(progress, m.id);
                  const record = progress.completed[m.id];
                  const diffPill =
                    m.difficulty === 'Boss' || m.difficulty === 'Very Hard'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : m.difficulty === 'Hard'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200';

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 shadow-2xs transition-all ${
                        unlocked
                          ? 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm'
                          : 'border-slate-200 bg-slate-100/70 opacity-75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-slate-400">
                            M{String(m.id).padStart(2, '0')}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${diffPill}`}
                          >
                            {m.difficulty}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-slate-900">
                          {m.title}
                        </h3>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">
                          {m.subtitle}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {m.durationSec}s
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {WAREHOUSE_LAYOUT_NAMES[m.layoutId]}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        {record ? (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                              {record.bestRank}
                            </span>
                            <div className="flex items-center">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3 w-3 ${
                                    n <= record.stars
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-slate-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {unlocked ? 'Not played' : 'Locked'}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onLaunchMission(m.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            unlocked
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'cursor-not-allowed bg-slate-200 text-slate-500'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <Play className="h-3 w-3" /> Play
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" /> M{m.id - 1}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Cross-link banner to the other domain */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/70 px-4 py-2.5 text-xs text-slate-600">
              <span>
                {isPort
                  ? 'Want to run inland order picking, ABC slotting, conveyors & AMRs?'
                  : 'Want to manage ocean container vessels, 3D stacks, STS cranes & rail?'}
              </span>
              <button
                type="button"
                onClick={() =>
                  exploreDomain(isPort ? 'WAREHOUSE' : 'CONTAINER_PORT')
                }
                className={`inline-flex items-center gap-1 font-semibold hover:underline ${
                  isPort ? 'text-blue-700' : 'text-cyan-800'
                }`}
              >
                {isPort
                  ? 'Also explore Warehouse Campaign (10 Shifts) →'
                  : 'Also explore Container Port Campaign (6 Shifts) →'}
              </button>
            </div>
          </section>

          {/* Behind the Operations */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider ${
                    isPort ? 'text-cyan-700' : 'text-blue-600'
                  }`}
                >
                  <Cpu className="h-3.5 w-3.5" />
                  Behind the Operations
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {isPort
                    ? processView === 'OPERATIONS'
                      ? 'How Real Container Terminals Turn Mega-Vessels Fast'
                      : 'Mapping Terminal Operating Systems (TOS) to Distributed Systems'
                    : processView === 'OPERATIONS'
                      ? 'How Real Warehouses Stay Fast & Reliable'
                      : 'From Simulation Mechanics to Production Enterprise WMS'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
                  role="tablist"
                  aria-label="Process detail level"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={processView === 'OPERATIONS'}
                    onClick={() => setProcessView('OPERATIONS')}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      processView === 'OPERATIONS'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Operations Impact
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={processView === 'TECHNICAL'}
                    onClick={() => setProcessView('TECHNICAL')}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      processView === 'TECHNICAL'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Technical View
                  </button>
                </div>

                <a
                  href="https://sujoncyb.gumroad.com/l/the-solution-architects-handbook"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                  Learn More About My Book
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {isPort ? (
              processView === 'OPERATIONS' ? (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Layers className="h-4 w-4 text-cyan-600" />
                      Zero-Rehandle Yard Discipline
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Stacking containers 4–5 tiers high saves dockside land—but
                      only Departure-Aware slotting and off-peak grooming keep
                      urgent containers accessible on top.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Repeat2 className="h-4 w-4 text-teal-600" />
                      Dual-Cycling Quay Efficiency
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Pairing import discharges with export loads turns empty
                      crane swings into productive moves, lifting GMPH and
                      meeting tight carrier berth windows.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      Cold-Chain &amp; Gate Resilience
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Reefer racks, hazmat segregation, Truck Appointment
                      Systems, and Customs EDI retry queues keep maritime
                      freight flowing even during storms and outages.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Database className="h-4 w-4 text-cyan-600" />
                      LIFO Stack Invariant &amp; Heuristics
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Each yard stack models a bounded LIFO array with O(k)
                      relocation cost. Departure-Aware placement minimizes
                      inverted deadline pairs without global MILP solving.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      TAS Rate-Limiting &amp; EDI DLQ
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Truck Appointment System backpressure mirrors token-bucket
                      ingress throttling, while Customs EDI timeouts route
                      through idempotent dead-letter retries (Kafka DLT).
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Layers className="h-4 w-4 text-indigo-600" />
                      Deterministic Fairway &amp; Yard Physics
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Two-lane maritime fairway separation prevents hull
                      overlap, and orthogonal road routing keeps ITVs/AGVs
                      strictly inside paved aprons and cross-avenues.
                    </p>
                  </div>
                </div>
              )
            ) : processView === 'OPERATIONS' ? (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Database className="h-4 w-4 text-blue-600" />
                    Accurate Stock &amp; Zero Spoilage
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Every unit is reserved cleanly as pickers move through the
                    floor, so two workers never chase the same last box and
                    older or soon-to-expire goods ship first.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Resilient Under Surges &amp; Disruptions
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Built on principles from{' '}
                    <em>Architecting for Scale &amp; Chaos</em>—when aisles
                    block, scanners lag, or flash sales triple order volume,
                    operations adapt instead of stalling.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Layers className="h-4 w-4 text-teal-600" />
                    Live Control-Tower Visibility
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Track every worker, autonomous robot, rack shelf, and
                    delivery truck updating smoothly in real time right inside
                    your browser—with zero setup required.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Database className="h-4 w-4 text-blue-600" />
                    Transactional Lot Integrity
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Simulated <code>FIFO</code> &amp; <code>FEFO</code> bin
                    selection mirrors production <strong>Java Spring Boot</strong>{' '}
                    + <strong>PostgreSQL</strong> row-level reservation (
                    <code>SELECT FOR UPDATE SKIP LOCKED</code>).
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Scale &amp; Chaos Patterns
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    <strong>Wave Backpressure</strong>,{' '}
                    <strong>Idempotent Retry + DLQ</strong>, and{' '}
                    <strong>Dynamic Rerouting</strong> come directly from{' '}
                    <em>Architecting for Scale &amp; Chaos</em>.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Layers className="h-4 w-4 text-teal-600" />
                    Zero-Latency 60fps Engine
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    A framework-agnostic 30Hz TypeScript discrete-event engine
                    drives a 60fps HiDPI HTML5 Canvas while React HUD snapshots
                    throttle cleanly.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 pb-4 text-xs text-slate-500">
          <span>
            Oscorp Logistics · Ocean-to-Doorstep Logistics Simulator &amp;
            Digital Twin
          </span>
          <span className="text-slate-400">
            © {new Date().getFullYear()} Created by{' '}
            <a
              href="https://sr-sujon.com"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-blue-600 hover:decoration-blue-400"
            >
              Saidur Rahman Sujon
            </a>
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            v1.7.0
          </span>
        </footer>
      </main>

      {tutorialLessonId !== null && (
        <Suspense fallback={null}>
          <LogisticsTutorialsModal
            open={tutorialLessonId !== null}
            initialLessonId={tutorialLessonId ?? 'receiving'}
            onClose={() => setTutorialLessonId(null)}
            onLaunchPractice={() => {
              setTutorialLessonId(null);
              onLaunchPractice();
            }}
            onLaunchMission={(missionNum) => {
              setTutorialLessonId(null);
              onLaunchMission(missionNum);
            }}
          />
        </Suspense>
      )}

      {portTutorialLessonId !== null && (
        <Suspense fallback={null}>
          <PortTutorialsModal
            open={portTutorialLessonId !== null}
            initialLessonId={portTutorialLessonId ?? 'berthing'}
            onClose={() => setPortTutorialLessonId(null)}
            onLaunchMission={(missionNum) => {
              setPortTutorialLessonId(null);
              onLaunchPortMission(missionNum);
            }}
            onLaunchSandbox={() => {
              setPortTutorialLessonId(null);
              onLaunchPortSandbox();
            }}
          />
        </Suspense>
      )}
      {airTutorialLessonId !== null && (
        <Suspense fallback={null}>
          <AirTutorialsModal
            open={airTutorialLessonId !== null}
            initialLessonId={airTutorialLessonId ?? 'taxi-stand'}
            onClose={() => setAirTutorialLessonId(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
