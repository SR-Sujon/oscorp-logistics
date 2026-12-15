import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  Lightbulb,
  PackagePlus,
  PlayCircle,
  Timer,
  Truck,
  Wrench,
} from 'lucide-react';
import { LAYOUT_META } from '../engine/layout';
import type { MissionDefinition, ObjectiveStatus } from '../engine/missions';
import type { ManualActionPrompt } from '../engine/types';

interface MissionHudBarProps {
  mission: MissionDefinition;
  remainingSec: number;
  objectives: ObjectiveStatus[];
  latestAlert: string | null;
  manualPrompts: ManualActionPrompt[];
  putawayBufferUnits: number;
  manualRestocksCompleted: number;
  onFinishEarly: () => void;
  onOpenDemo?: () => void;
  compact?: boolean;
}

function formatCountdown(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function promptStyle(severity: ManualActionPrompt['severity']): string {
  switch (severity) {
    case 'rose':
      return 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100';
    case 'indigo':
      return 'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100';
    case 'emerald':
      return 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100';
    default:
      return 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100';
  }
}

export function MissionHudBar({
  mission,
  remainingSec,
  objectives,
  latestAlert,
  manualPrompts,
  putawayBufferUnits,
  manualRestocksCompleted,
  onFinishEarly,
  onOpenDemo,
  compact = false,
}: MissionHudBarProps) {
  const allMet = objectives.every((o) => o.met);
  const urgent = remainingSec <= 15 && !allMet;

  const diffBadge =
    mission.difficulty === 'Boss' || mission.difficulty === 'Very Hard'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : mission.difficulty === 'Hard'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-blue-200 bg-blue-50 text-blue-700';

  if (compact) {
    return (
      <section aria-label="Mission Objectives" className="px-0.5 py-0.2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full border px-2 py-0.2 font-mono text-[10px] font-semibold ${diffBadge}`}
            >
              M{mission.id}/10 · {mission.difficulty}
            </span>
            <h2 className="text-xs font-semibold text-slate-900">
              {mission.title}
            </h2>
            <span className="hidden rounded bg-slate-100 px-1.5 py-0.2 font-mono text-[9px] font-medium text-slate-600 sm:inline-flex">
              {LAYOUT_META[mission.layoutId].name}
            </span>
            {latestAlert && (
              <span
                title={latestAlert}
                className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-1.5 py-0.2 text-[10px] font-medium text-rose-700"
              >
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span className="max-w-xl truncate">{latestAlert}</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
                putawayBufferUnits <= 24
                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              Buf <strong>{putawayBufferUnits}u</strong>
            </span>

            <span
              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
                manualRestocksCompleted >= mission.rules.maxManualRestocksPerShift
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
              title="Maximum manual bin restocks allowed by this mission's rules"
            >
              Restock{' '}
              <strong>
                {manualRestocksCompleted}/
                {mission.rules.maxManualRestocksPerShift}
              </strong>
            </span>

            <div
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                urgent
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              <Timer className="h-3 w-3" />
              <span>{formatCountdown(remainingSec)}</span>
            </div>

            {onOpenDemo && (
              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 transition-colors hover:bg-blue-100"
              >
                <PlayCircle className="h-3 w-3" />
                Demo
              </button>
            )}

            <button
              type="button"
              onClick={onFinishEarly}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                allMet
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Flag className="h-3 w-3" />
              {allMet ? 'Complete Shift' : 'End Shift'}
            </button>
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {objectives.map((obj) => (
              <div
                key={obj.id}
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                  obj.met
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {obj.met ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="h-3 w-3 shrink-0 text-slate-400" />
                )}
                <span>{obj.label}</span>
                <span className="font-mono text-[9px] opacity-80">
                  ({obj.progressText})
                </span>
              </div>
            ))}
          </div>

          <div className="hidden items-center gap-1 text-[10px] text-slate-500 2xl:inline-flex">
            <Lightbulb className="h-3 w-3 shrink-0 text-amber-600" />
            <span className="max-w-md truncate">{mission.recommendedHint}</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Mission Objectives"
      className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${diffBadge}`}
          >
            Mission {mission.id}/10 · {mission.difficulty}
          </span>
          <h2 className="text-sm font-semibold text-slate-900">
            {mission.title}
          </h2>
          <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 sm:inline-flex">
            {LAYOUT_META[mission.layoutId].name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${
              putawayBufferUnits <= 24
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            Putaway Buffer: <strong>{putawayBufferUnits}u</strong>
          </span>

          <span
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${
              manualRestocksCompleted >= mission.rules.maxManualRestocksPerShift
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
            title="Maximum manual bin restocks allowed by this mission's rules"
          >
            Restocks:{' '}
            <strong>
              {manualRestocksCompleted}/{mission.rules.maxManualRestocksPerShift}
            </strong>
          </span>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
              urgent
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-slate-50 text-slate-800'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>{formatCountdown(remainingSec)}</span>
          </div>

          {onOpenDemo && (
            <button
              type="button"
              onClick={onOpenDemo}
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Ops Demo
            </button>
          )}

          <button
            type="button"
            onClick={onFinishEarly}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
              allMet
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {allMet ? 'Complete Shift' : 'End Shift'}
          </button>
        </div>
      </div>

      {/* Live Objective Checklist Pills */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {objectives.map((obj) => (
          <div
            key={obj.id}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              obj.met
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            {obj.met ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            )}
            <span>{obj.label}</span>
            <span className="font-mono text-[10px] opacity-80">
              ({obj.progressText})
            </span>
          </div>
        ))}
      </div>

      {/* Read-Only Active Floor Alerts (operators must click actual on-map popups) */}
      {!compact && manualPrompts.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Active Floor Alerts ({manualPrompts.length}):
            </span>
            {manualPrompts.map((p) => (
              <span
                key={p.id}
                className={`inline-flex select-none items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${promptStyle(p.severity)}`}
              >
                {p.resolving ? (
                  <Clock className="h-3 w-3 shrink-0" />
                ) : (
                  <>
                    {p.kind === 'RESTOCK_BIN' && (
                      <PackagePlus className="h-3 w-3 shrink-0" />
                    )}
                    {(p.kind === 'UNLOAD_TRUCK' ||
                      p.kind === 'DISPATCH_TRUCK') && (
                      <Truck className="h-3 w-3 shrink-0" />
                    )}
                    {(p.kind === 'CLEAR_PACK_JAM' ||
                      p.kind === 'CLEAR_HAZARD' ||
                      p.kind === 'RESOLVE_INCIDENT') && (
                      <Wrench className="h-3 w-3 shrink-0" />
                    )}
                  </>
                )}
                <span>{p.label}</span>
              </span>
            ))}
          </div>
          <span className="font-mono text-[10px] font-medium text-slate-400">
            Click pulsing popups on floorplan
          </span>
        </div>
      )}

      {/* Hint / Latest Scripted Event Banner */}
      <div className={`${compact ? 'mt-1.5' : 'mt-2'} flex flex-wrap items-center justify-between gap-2 text-[11px]`}>
        <div className="inline-flex items-center gap-1.5 text-slate-600">
          <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{mission.recommendedHint}</span>
        </div>

        {latestAlert && (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-medium text-rose-700">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{latestAlert}</span>
          </div>
        )}
      </div>
    </section>
  );
}
