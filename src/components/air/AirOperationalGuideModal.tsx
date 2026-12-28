import { BookOpen, ExternalLink, Search, X } from 'lucide-react';
import { useState } from 'react';
import {
  AIR_GLOSSARY_ITEMS,
  AIR_LIFECYCLE_OPERATIONS,
  AIR_MACHINES_GUIDE,
  AIR_SCENARIO_PLAYBOOKS,
} from '../../data/airHelpContent';
import type { AirScenarioId } from '../../engine/air/types';
import { AirTutorialsPanel } from './AirTutorialsPanel';

type AirGuideTab = 'TUTORIALS' | 'LIFECYCLE' | 'MACHINES' | 'PLAYBOOKS' | 'GLOSSARY';

interface AirOperationalGuideModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchScenario: (id: AirScenarioId) => void;
  onOpenManual?: () => void;
}

export function AirOperationalGuideModal({
  open,
  onClose,
  onLaunchScenario,
  onOpenManual,
}: AirOperationalGuideModalProps) {
  const [tab, setTab] = useState<AirGuideTab>('TUTORIALS');
  const [query, setQuery] = useState('');

  if (!open) return null;

  const filteredGlossary = AIR_GLOSSARY_ITEMS.filter(
    (g) =>
      g.term.toLowerCase().includes(query.toLowerCase()) ||
      g.definition.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Air Cargo Terminal Operations Guide
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onOpenManual && (
              <button
                type="button"
                onClick={onOpenManual}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Full Manual
                <ExternalLink className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex gap-1 border-b border-slate-200 bg-slate-50 px-5 py-2 text-xs font-semibold">
          {(
            [
              ['TUTORIALS', 'Basics (8)'],
              ['LIFECYCLE', 'Lifecycle (12 Ops)'],
              ['MACHINES', 'Machines & ULDs'],
              ['PLAYBOOKS', 'Playbooks'],
              ['GLOSSARY', 'Glossary (30)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                tab === id
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'TUTORIALS' && <AirTutorialsPanel />}

          {tab === 'LIFECYCLE' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {AIR_LIFECYCLE_OPERATIONS.map((op) => (
                <div
                  key={op.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold text-indigo-700">
                      STEP {String(op.step).padStart(2, '0')} · {op.owner}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold ${
                        op.status === 'LIVE_IN_SIM'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {op.status === 'LIVE_IN_SIM' ? 'LIVE IN SIM' : 'REAL-WORLD'}
                    </span>
                  </div>
                  <h4 className="mt-1 text-xs font-bold text-slate-900">{op.title}</h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {op.summary}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {op.iataCodes.map((c) => (
                      <span
                        key={c}
                        className="rounded bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-slate-600 ring-1 ring-slate-200"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'MACHINES' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {AIR_MACHINES_GUIDE.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="font-mono text-[9.5px] font-bold text-indigo-600">
                    {m.category}
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-slate-900">{m.name}</div>
                  <div className="text-[10.5px] font-medium text-slate-500">{m.role}</div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    {m.summary}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'PLAYBOOKS' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {AIR_SCENARIO_PLAYBOOKS.map((pb) => (
                <div
                  key={pb.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <span className="w-fit rounded-full bg-indigo-100 px-2 py-0.5 font-mono text-[9.5px] font-bold text-indigo-800">
                    {pb.difficulty}
                  </span>
                  <h4 className="mt-2 text-sm font-bold text-slate-900">{pb.title}</h4>
                  <p className="mt-1 text-xs text-slate-600">{pb.summary}</p>
                  <ul className="mt-3 flex-1 space-y-1.5 text-[11px] text-slate-700">
                    {pb.recommendedActions.map((act) => (
                      <li key={act}>• {act}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchScenario(pb.id);
                      onClose();
                    }}
                    className="mt-4 w-full rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Launch Scenario
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'GLOSSARY' && (
            <div className="space-y-3">
              <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search aviation cargo terms..."
                  className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-9 text-xs outline-none focus:border-indigo-400"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filteredGlossary.map((item) => (
                  <div
                    key={item.term}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {item.term}
                      </span>
                      <span className="font-mono text-[9px] text-indigo-600">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {item.definition}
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
