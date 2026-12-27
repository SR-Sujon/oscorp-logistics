import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  RotateCcw,
  Star,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import type {
  PortMissionDefinition,
  PortMissionResult,
  PortObjectiveStatus,
} from '../../engine/port/missions';

interface PortMissionHudBarProps {
  mission: PortMissionDefinition;
  simSeconds: number;
  objectives: PortObjectiveStatus[];
  latestAlert: string | null;
}

export function PortMissionHudBar({
  mission,
  simSeconds,
  objectives,
  latestAlert,
}: PortMissionHudBarProps) {
  const remaining = Math.max(0, Math.ceil(mission.durationSec - simSeconds));
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const doneCount = objectives.filter((o) => o.passed).length;
  const elapsedPct = Math.max(
    0,
    Math.min(100, (simSeconds / Math.max(1, mission.durationSec)) * 100)
  );
  const timerTone =
    remaining <= 15
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : remaining <= 30
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-cyan-200 bg-cyan-50 text-cyan-800';

  return (
    <aside className="flex max-h-full w-60 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
      {/* Header: Mission Objectives Title, Shift Timer & Mission Subtitle */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            <Target className="h-3.5 w-3.5 text-cyan-600" />
            Mission Objectives
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${timerTone}`}
          >
            <Clock className="h-3 w-3" />
            {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 rounded bg-cyan-700 px-1.5 py-0.2 font-mono text-[9.5px] font-bold text-white">
              {mission.code}
            </span>
            <h3 className="truncate text-[11.5px] font-bold text-slate-900">
              {mission.title}
            </h3>
          </div>
          <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-500">
            {doneCount}/{objectives.length}
          </span>
        </div>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full transition-all duration-300 ${
              remaining <= 15
                ? 'bg-rose-500'
                : remaining <= 30
                  ? 'bg-amber-500'
                  : 'bg-cyan-600'
            }`}
            style={{ width: `${elapsedPct}%` }}
          />
        </div>
      </div>

      {/* Scrollable Vertical Objectives Checklist */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {latestAlert && (
          <div className="flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10.5px] leading-snug font-semibold text-rose-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <span>{latestAlert}</span>
          </div>
        )}

        {objectives.map((obj) => (
          <div
            key={obj.id}
            className={`flex items-start justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
              obj.passed
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
                : 'border-slate-200 bg-slate-50/70 text-slate-700'
            }`}
          >
            <div className="flex min-w-0 items-start gap-1.5">
              {obj.passed ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              <span className="leading-tight font-medium">{obj.label}</span>
            </div>
            <div className="shrink-0 text-right font-mono text-[10px]">
              <div
                className={`font-bold ${
                  obj.passed ? 'text-emerald-700' : 'text-slate-900'
                }`}
              >
                {obj.current}
              </div>
              <div className="text-[9.5px] text-slate-500">{obj.targetText}</div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

interface PortMissionDebriefModalProps {
  result: PortMissionResult;
  hasNextMission: boolean;
  onRetry: () => void;
  onNext: () => void;
  onGoHome: () => void;
}

export function PortMissionDebriefModal({
  result,
  hasNextMission,
  onRetry,
  onNext,
  onGoHome,
}: PortMissionDebriefModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-mono text-xs font-bold text-cyan-700">
              {result.code} DEBRIEF
            </span>
            <h2 className="text-xl font-bold text-slate-900">{result.title}</h2>
          </div>
          <div
            className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl border font-mono text-2xl font-black ${
              result.passed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {result.rank}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 text-sm">
          {result.passed ? (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <Trophy className="h-4 w-4" /> Shift Passed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
              <XCircle className="h-4 w-4" /> Shift Failed
            </span>
          )}
          <span className="font-mono text-slate-600">Score: {result.score}/100</span>
          <div className="flex items-center">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`h-4 w-4 ${
                  n <= result.stars
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {result.objectives.map((obj) => (
            <div
              key={obj.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <span className="font-medium text-slate-800">{obj.label}</span>
              <span
                className={`font-mono font-bold ${
                  obj.passed ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {obj.current} ({obj.targetText}) {obj.passed ? '✓' : '✗'}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-xs leading-relaxed text-cyan-900">
          <strong>Key Takeaway:</strong> {result.lessonLearned}
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Home
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Shift
          </button>
          {result.passed && hasNextMission && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
            >
              Next Mission
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
