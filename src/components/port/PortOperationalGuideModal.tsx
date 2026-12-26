import {
  BookOpen,
  ExternalLink,
  Flame,
  Keyboard,
  Play,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  PORT_GLOSSARY_ITEMS,
  PORT_LIFECYCLE_OPERATIONS,
  PORT_MACHINES_GUIDE,
  PORT_SCENARIO_PLAYBOOKS,
  type PortGlossaryCategory,
  type PortLifecycleStage,
  type PortMachineIconId,
} from '../../data/portHelpContent';
import type { PortLessonId } from '../../data/portTutorials';
import type { PortScenarioId } from '../../engine/port/types';
import { PortTutorialsPanel } from './PortTutorialsPanel';

type PortGuideTab =
  | 'TUTORIALS'
  | 'LIFECYCLE'
  | 'MACHINES'
  | 'PLAYBOOKS'
  | 'GLOSSARY';

interface PortOperationalGuideModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchScenario: (id: PortScenarioId) => void;
  onLaunchMission?: (missionId: number) => void;
  onLaunchSandbox?: () => void;
  onOpenManual?: () => void;
}

function MachineMiniSvg({ id }: { id: PortMachineIconId }) {
  return (
    <svg
      viewBox="0 0 88 44"
      className="h-11 w-22 shrink-0 rounded-lg border border-slate-200 bg-slate-50"
      aria-hidden="true"
    >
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
          <text x="44" y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#FFFFFF">-18°C *</text>
        </>
      )}
      {id === 'hazmat' && (
        <>
          <rect x="16" y="10" width="56" height="24" rx="3" fill="#D97706" />
          <text x="44" y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">! HAZMAT</text>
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

export function PortOperationalGuideModal({
  open,
  onClose,
  onLaunchScenario,
  onLaunchMission,
  onLaunchSandbox,
  onOpenManual,
}: PortOperationalGuideModalProps) {
  const [tab, setTab] = useState<PortGuideTab>('TUTORIALS');
  const [activeLessonId, setActiveLessonId] =
    useState<PortLessonId>('berthing');
  const [lifecycleStage, setLifecycleStage] = useState<
    'ALL' | PortLifecycleStage
  >('ALL');
  const [lifecycleScope, setLifecycleScope] = useState<
    'ALL' | 'LIVE_IN_SIM' | 'REAL_WORLD_OPS'
  >('ALL');
  const [glossaryCategory, setGlossaryCategory] = useState<
    'ALL' | PortGlossaryCategory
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

  const filteredGlossary = PORT_GLOSSARY_ITEMS.filter((item) => {
    if (glossaryCategory !== 'ALL' && item.category !== glossaryCategory) {
      return false;
    }
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.term.toLowerCase().includes(q) ||
      (item.acronym ?? '').toLowerCase().includes(q) ||
      item.shortDef.toLowerCase().includes(q) ||
      item.everydayExample.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="port-ops-guide-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-600 text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="port-ops-guide-title"
                className="text-base font-semibold text-slate-900"
              >
                Container Port Operations Guide &amp; Scenario Playbooks
              </h2>
              <p className="text-xs text-slate-500">
                Plain-English animated walkthroughs, machine field guide &amp;
                glossary—no maritime background needed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenManual && (
              <button
                type="button"
                onClick={onOpenManual}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-800 hover:bg-cyan-100"
              >
                Full Web Manual
                <ExternalLink className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close port guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-6 py-2">
          {(
            [
              { id: 'TUTORIALS', label: 'Visual Basics (10 Lessons)' },
              { id: 'LIFECYCLE', label: 'Full Port Lifecycle (12 Ops)' },
              { id: 'MACHINES', label: 'Meet the Machines & Cargo' },
              { id: 'PLAYBOOKS', label: 'Scenario Playbooks' },
              { id: 'GLOSSARY', label: 'Port Glossary & Controls' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-white text-cyan-800 shadow-2xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50/40 p-6 text-xs text-slate-600">
          {tab === 'TUTORIALS' && (
            <PortTutorialsPanel
              initialLessonId={activeLessonId}
              onLaunchMission={
                onLaunchMission
                  ? (mId) => {
                      onClose();
                      onLaunchMission(mId);
                    }
                  : undefined
              }
              onLaunchSandbox={
                onLaunchSandbox
                  ? () => {
                      onClose();
                      onLaunchSandbox();
                    }
                  : undefined
              }
            />
          )}

          {tab === 'LIFECYCLE' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                  {(
                    [
                      'ALL',
                      'Waterside & Berth',
                      'Quay & Stowage',
                      'Yard & Special Cargo',
                      'Gate, Customs & Commercial',
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLifecycleStage(st)}
                      className={`rounded-md px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                        lifecycleStage === st
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                  {(
                    [
                      { id: 'ALL', label: 'All (12)' },
                      { id: 'LIVE_IN_SIM', label: 'Live in Sim' },
                      { id: 'REAL_WORLD_OPS', label: 'Real-World Ops' },
                    ] as const
                  ).map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setLifecycleScope(sc.id)}
                      className={`rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                        lifecycleScope === sc.id
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {PORT_LIFECYCLE_OPERATIONS.filter(
                  (op) =>
                    (lifecycleStage === 'ALL' || op.stage === lifecycleStage) &&
                    (lifecycleScope === 'ALL' || op.simStatus === lifecycleScope)
                ).map((op) => (
                  <div
                    key={op.id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-slate-500">
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-900 text-[9.5px] text-white">
                            {String(op.stepOrder).padStart(2, '0')}
                          </span>
                          {op.stage}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold ${
                            op.simStatus === 'LIVE_IN_SIM'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {op.simStatus === 'LIVE_IN_SIM'
                            ? 'LIVE IN SIM'
                            : 'REAL-WORLD OPS'}
                        </span>
                      </div>

                      <h3 className="text-xs font-bold text-slate-900">
                        {op.title}
                      </h3>

                      <div className="flex flex-wrap gap-1">
                        {op.codes.map((code) => (
                          <span
                            key={code}
                            className="rounded bg-cyan-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-800"
                          >
                            {code}
                          </span>
                        ))}
                      </div>

                      <p className="text-[11px] leading-relaxed text-slate-700">
                        {op.plainSummary}
                      </p>
                      <p className="text-[10.5px] text-amber-800">
                        <strong>Everyday:</strong> {op.everydayAnalogy}
                      </p>
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-2">
                      <div className="text-[10.5px] text-slate-600">
                        <strong className="text-slate-800">Role:</strong>{' '}
                        {op.ownerRole} ·{' '}
                        <strong className="text-cyan-800">Check:</strong>{' '}
                        {op.keyCheck}
                      </div>
                      {op.relatedLessonId && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveLessonId(op.relatedLessonId!);
                            setTab('TUTORIALS');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[10.5px] font-semibold text-cyan-800 transition-colors hover:bg-cyan-100"
                        >
                          <Play className="h-3 w-3" />
                          Watch Animated Lesson
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'MACHINES' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {PORT_MACHINES_GUIDE.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-start gap-3">
                    <MachineMiniSvg id={m.id} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-xs font-bold text-slate-900">
                          {m.plainName}
                        </h3>
                        <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-cyan-800">
                          {m.acronym}
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.2 font-mono text-[8.5px] font-bold ${
                            m.simStatus === 'REAL_WORLD_OPS'
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {m.simStatus === 'REAL_WORLD_OPS'
                            ? 'REAL-WORLD OPS'
                            : 'LIVE IN SIM'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-600">
                        <strong>Spot it:</strong> {m.whatItLooksLike}
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-700">
                    {m.whatItDoes}
                  </p>
                  <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10.5px] text-slate-600">
                    <strong className="text-cyan-800">Tip:</strong> {m.tip}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'PLAYBOOKS' && (
            <div className="space-y-4">
              {PORT_SCENARIO_PLAYBOOKS.map((pb) => {
                const badgeClass =
                  pb.severity === 'chaos'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : pb.severity === 'surge'
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-cyan-200 bg-cyan-50 text-cyan-800';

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
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-cyan-700"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Launch Scenario
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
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

                      <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 lg:col-span-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                          How to Handle &amp; What to Try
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
              {/* Controls Cheatsheet */}
              <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3.5">
                <div className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-900">
                  <Keyboard className="h-3.5 w-3.5" />
                  Map &amp; Keyboard Shortcuts
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] text-cyan-950">
                  <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-cyan-200">Drag</kbd> Pan map</span>
                  <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-cyan-200">Click</kbd> Inspect stack/ship/crane or action pills</span>
                  <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-cyan-200">Space</kbd> Pause / Play</span>
                  <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-cyan-200">1 / 2 / 3</kbd> Speed 1× / 2× / 5×</span>
                  <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-cyan-200">[ / ] / T</kbd> Toggle Left / Right / Top HUD</span>
                  <span><kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-cyan-200">R</kbd> Reset zoom</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                  {(
                    [
                      'ALL',
                      'Machines',
                      'KPIs',
                      'TOS Strategies',
                      'Chaos & Resilience',
                      'Docs & Commercial',
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGlossaryCategory(cat)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        glossaryCategory === cat
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <label className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search terms (e.g. TEU, STS, DLQ)..."
                    className="w-60 rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {filteredGlossary.map((item) => (
                  <div
                    key={item.term}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900">
                        {item.term}
                        {item.acronym && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-slate-700">
                            {item.acronym}
                          </span>
                        )}
                      </span>
                      <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-[9.5px] font-semibold text-cyan-800">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700">
                      {item.shortDef}
                    </p>
                    <p className="mt-1 text-[10.5px] text-amber-800">
                      <strong>Everyday:</strong> {item.everydayExample}
                    </p>
                    <p className="mt-1 text-[10.5px] text-slate-500">
                      <strong>Why it matters:</strong> {item.whyItMatters}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
