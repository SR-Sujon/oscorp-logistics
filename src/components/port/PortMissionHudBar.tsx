import { ArrowRight, CheckCircle2, RotateCcw, Star, Trophy, XCircle } from 'lucide-react';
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
  onFinishEarly: () => void;
}

export function PortMissionHudBar({
  mission,
  simSeconds,
  objectives,
  latestAlert,
  onFinishEarly,
}: PortMissionHudBarProps) {
  const remaining = Math.max(0, Math.ceil(mission.durationSec - simSeconds));
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const doneCount = objectives.filter((o) => o.passed).length;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-100 bg-cyan-50/60 px-3 py-1.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-cyan-700 px-2 py-0.5 font-mono text-[10.5px] font-bold text-white">
          {mission.code} · {mission.title}
        </span>
        <span className="font-mono text-[11px] font-bold text-cyan-900 tabular-nums">
          {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')} left
        </span>
        <span className="text-[11px] text-slate-600">
          Objectives: <strong>{doneCount}/{objectives.length}</strong>
        </span>
        <div className="hidden flex-wrap items-center gap-1.5 md:flex">
          {objectives.map((obj) => (
            <span
              key={obj.id}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                obj.passed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {obj.passed && <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
              {obj.label}: <strong className="font-mono">{obj.targetText}</strong>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {latestAlert && (
          <span className="max-w-xs truncate rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-rose-700">
            {latestAlert}
          </span>
        )}
        <button
          type="button"
          onClick={onFinishEarly}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-50"
        >
          End Shift
        </button>
      </div>
    </div>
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
