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
  AirMissionDefinition,
  AirMissionResult,
  AirObjectiveStatus,
} from '../../engine/air/missions';

interface AirMissionHudBarProps {
  mission: AirMissionDefinition;
  simSeconds: number;
  objectives: AirObjectiveStatus[];
  latestAlert: string | null;
}

export function AirMissionHudBar({
  mission,
  simSeconds,
  objectives,
  latestAlert,
}: AirMissionHudBarProps) {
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
        : 'border-indigo-200 bg-indigo-50 text-indigo-800';

  return (
    <aside className="flex max-h-full w-60 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            <Target className="h-3.5 w-3.5 text-indigo-600" />
            Objectives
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
            <span className="shrink-0 rounded bg-indigo-700 px-1.5 py-0.2 font-mono text-[9.5px] font-bold text-white">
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
                  : 'bg-indigo-600'
            }`}
            style={{ width: `${elapsedPct}%` }}
          />
        </div>
      </div>

      {latestAlert && (
        <div className="flex items-start gap-1.5 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-medium text-amber-900">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
          <span>{latestAlert}</span>
        </div>
      )}

      <div className="space-y-1.5 p-2.5">
        {objectives.map((o) => (
          <div
            key={o.id}
            className={`flex items-start gap-2 rounded-lg border px-2 py-1.5 text-[10.5px] ${
              o.passed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-slate-100 bg-slate-50 text-slate-700'
            }`}
          >
            {o.passed ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            )}
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{o.label}</div>
              <div className="font-mono text-[9.5px] opacity-80">
                {o.current} / {o.targetText}
              </div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

interface AirMissionDebriefModalProps {
  result: AirMissionResult | null;
  hasNextMission: boolean;
  onRetry: () => void;
  onNextMission: () => void;
  onGoHome: () => void;
}

export function AirMissionDebriefModal({
  result,
  hasNextMission,
  onRetry,
  onNextMission,
  onGoHome,
}: AirMissionDebriefModalProps) {
  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {result.passed ? (
              <Trophy className="h-6 w-6 text-amber-500" />
            ) : (
              <XCircle className="h-6 w-6 text-rose-500" />
            )}
            <div>
              <div className="font-mono text-[10px] font-bold text-indigo-700">
                {result.code} DEBRIEF
              </div>
              <h2 className="text-lg font-bold text-slate-900">{result.title}</h2>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl font-extrabold text-slate-900">
              {result.rank}
            </div>
            <div className="flex justify-end gap-0.5">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`h-3.5 w-3.5 ${
                    n <= result.stars
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          {result.objectives.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs"
            >
              <span className="font-medium text-slate-700">{o.label}</span>
              <span
                className={`font-mono font-bold ${
                  o.passed ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {o.current} ({o.targetText})
              </span>
            </div>
          ))}
        </div>

        <p className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900">
          <strong>Key Takeaway:</strong> {result.lessonLearned}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Home
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
          {result.passed && hasNextMission && (
            <button
              type="button"
              onClick={onNextMission}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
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
