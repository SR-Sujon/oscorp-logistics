import {
  BookOpen,
  Bot,
  Compass,
  ExternalLink,
  Flame,
  MapPin,
  Play,
  Search,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  GLOSSARY_ITEMS,
  SCENARIO_PLAYBOOKS,
  type GlossaryCategory,
} from '../data/helpContent';
import type { ScenarioId } from '../engine/types';
import { LogisticsTutorialsPanel } from './LogisticsTutorialsPanel';

type GuideTab = 'TUTORIALS' | 'PLAYBOOKS' | 'GLOSSARY' | 'CONTROLS';

interface OperationalGuideModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchScenario: (id: ScenarioId) => void;
  onLaunchMission?: (missionId: number) => void;
  onOpenManual?: () => void;
}

export function OperationalGuideModal({
  open,
  onClose,
  onLaunchScenario,
  onLaunchMission,
  onOpenManual,
}: OperationalGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('TUTORIALS');
  const [glossaryCategory, setGlossaryCategory] = useState<
    'ALL' | GlossaryCategory
  >('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const filteredGlossary = GLOSSARY_ITEMS.filter((item) => {
    if (glossaryCategory !== 'ALL' && item.category !== glossaryCategory) {
      return false;
    }
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.term.toLowerCase().includes(q) ||
      item.shortDef.toLowerCase().includes(q) ||
      item.whyItMatters.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ops-guide-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="ops-guide-title"
                className="text-base font-semibold text-slate-900"
              >
                Warehouse Operations Guide & Scenario Playbooks
              </h2>
              <p className="text-xs text-slate-500">
                Plain-English walkthroughs for visitors, logistics operators,
                and engineers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenManual && (
              <button
                type="button"
                onClick={onOpenManual}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
              >
                Full Web Manual
                <ExternalLink className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-6 py-2">
          {(
            [
              { id: 'TUTORIALS', label: 'Visual Basics (New to Logistics)' },
              { id: 'PLAYBOOKS', label: 'Scenario Playbooks' },
              { id: 'GLOSSARY', label: 'WMS & Chaos Glossary' },
              { id: 'CONTROLS', label: 'Floorplan & Controls' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 text-xs text-slate-600">
          {tab === 'TUTORIALS' && (
            <LogisticsTutorialsPanel
              onLaunchMission={
                onLaunchMission
                  ? (missionId) => {
                      onClose();
                      onLaunchMission(missionId);
                    }
                  : undefined
              }
            />
          )}

          {tab === 'PLAYBOOKS' && (
            <div className="space-y-4">
              {SCENARIO_PLAYBOOKS.map((pb) => {
                const badgeClass =
                  pb.severity === 'chaos'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : pb.severity === 'surge'
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-blue-200 bg-blue-50 text-blue-700';

                return (
                  <div
                    key={pb.scenarioId}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                          >
                            {pb.severity === 'surge' && (
                              <Flame className="h-3 w-3" />
                            )}
                            {pb.severity === 'chaos' && (
                              <ShieldAlert className="h-3 w-3" />
                            )}
                            {pb.scenarioId}
                          </span>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {pb.title}
                          </h3>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {pb.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onLaunchScenario(pb.scenarioId);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-blue-700"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Launch Scenario
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
                      {/* What Starts Active */}
                      <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                          What Starts Active
                        </div>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-slate-600">
                          {pb.whatStartsActive.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Step-by-Step How to Handle */}
                      <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 lg:col-span-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                          How to Handle & What to Try
                        </div>
                        <div className="mt-1.5 space-y-1.5">
                          {pb.steps.map((s) => (
                            <div key={s.title} className="text-[11px]">
                              <span className="font-semibold text-slate-800">
                                {s.title}:{' '}
                              </span>
                              <span className="text-slate-600">{s.detail}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2.5 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] text-emerald-900">
                          <strong>Expected Outcome:</strong>{' '}
                          {pb.expectedOutcome}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'GLOSSARY' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {(
                    ['ALL', 'KPIs', 'WMS', 'Chaos & Resilience'] as const
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGlossaryCategory(cat)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        glossaryCategory === cat
                          ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat === 'ALL' ? 'All Terms' : cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter glossary terms..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredGlossary.map((item) => (
                  <div
                    key={item.term}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-900">
                        {item.term}
                      </h4>
                      <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700">
                      {item.shortDef}
                    </p>
                    <p className="mt-1.5 rounded bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
                      <strong className="text-slate-800">Why it matters:</strong>{' '}
                      {item.whyItMatters}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'CONTROLS' && (
            <div className="space-y-4">
              {/* Floorplan Zones */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-800">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  Warehouse Floorplan Zones (48 × 28 Grid · 5 Layouts · 2m per cell)
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="font-semibold text-slate-900">
                      West Truck Yard & Inbound (INB-1..3)
                    </div>
                    <p className="mt-0.5 text-[11px]">
                      Animated Supply Semis dock on the West Yard and unload
                      replenishment pallets into low-stock bins.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="font-semibold text-slate-900">
                      Storage Racks (120–192 Bins)
                    </div>
                    <p className="mt-0.5 text-[11px]">
                      5 topologies (Classic, Narrow Aisle, Split-Wing, Cross-Dock,
                      Mega Hub) holding 24 lot-tracked SKUs across Zones C / B / A.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <div className="font-semibold text-slate-900">
                      Pack Stations & East Dispatch Yard
                    </div>
                    <p className="mt-0.5 text-[11px]">
                      4–5 Pack Stations load Express vans, Ground trucks, and
                      Freight semis on the East Yard.
                    </p>
                  </div>
                </div>
              </div>

              {/* Fleet & Worker States */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                    Mixed Fulfillment Fleet (10–14 Units)
                  </div>
                  <div className="mt-2.5 space-y-2 text-[11px]">
                    <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50 p-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white">
                        <User className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="font-semibold text-slate-900">
                          Human Pickers (6–8 units)
                        </div>
                        <div className="text-slate-600">
                          Blue circles · 6.8 m/s travel · 1.2s pick confirmation
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50 p-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-600 text-white">
                        <Bot className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="font-semibold text-slate-900">
                          Autonomous Robots (4–6 AMRs)
                        </div>
                        <div className="text-slate-600">
                          Teal squares · 9.6 m/s travel · 0.9s pick confirmation
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-800">
                    <Compass className="h-4 w-4 text-blue-600" />
                    Interactive Canvas Controls
                  </div>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-[11px]">
                    <li>
                      <strong>Zoom & Pan:</strong> Drag anywhere to pan, or use
                      the bottom-center Zoom (+/-) and Fit buttons.
                    </li>
                    <li>
                      <strong>Click-to-Inspect:</strong> Click any rack bin or
                      worker to open live lot inventory or pick-queue details.
                    </li>
                    <li>
                      <strong>Block Aisle Mode:</strong> Toggle the rose{' '}
                      <em>Block Aisle</em> pill on the map, then click any aisle
                      cell to drop or clear a hazard.
                    </li>
                    <li>
                      <strong>Worker States:</strong> <code>TO PICK</code>{' '}
                      (blue), <code>PICKING</code> (amber pulse),{' '}
                      <code>TO PACK</code> (amber tote dot),{' '}
                      <code>BLOCKED</code> (rose stall).
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
