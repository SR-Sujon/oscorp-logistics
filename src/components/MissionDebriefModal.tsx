import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Home,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import { getMissionById, MISSIONS, type MissionResult } from '../engine/missions';

interface MissionDebriefModalProps {
  result: MissionResult | null;
  onReplay: () => void;
  onNextMission: (nextId: number) => void;
  onGoHome: () => void;
}

export function MissionDebriefModal({
  result,
  onReplay,
  onNextMission,
  onGoHome,
}: MissionDebriefModalProps) {
  if (!result) return null;

  const mission = getMissionById(result.missionId);
  const hasNext = result.missionId < MISSIONS.length;

  const rankBadgeClass =
    result.rank === 'S'
      ? 'border-amber-300 bg-amber-50 text-amber-700'
      : result.rank === 'A'
        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
        : result.rank === 'B'
          ? 'border-blue-300 bg-blue-50 text-blue-700'
          : result.rank === 'C'
            ? 'border-slate-300 bg-slate-100 text-slate-700'
            : 'border-rose-300 bg-rose-50 text-rose-700';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-debrief-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${
            result.passed
              ? 'border-emerald-200 bg-emerald-50/50'
              : 'border-rose-200 bg-rose-50/50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${
                result.passed ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              {result.passed ? (
                <Award className="h-5 w-5" />
              ) : (
                <XCircle className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Mission {mission.id} of {MISSIONS.length} · {mission.title}
              </div>
              <h2
                id="mission-debrief-title"
                className="text-lg font-semibold text-slate-900"
              >
                {result.passed
                  ? 'Shift Completed Successfully'
                  : 'Shift Objectives Not Met'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="flex items-center justify-end gap-0.5">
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
              <div className="mt-0.5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                {result.score} pts
              </div>
            </div>

            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-xl font-bold ${rankBadgeClass}`}
            >
              {result.rank}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6 text-xs">
          {/* Objectives Checklist */}
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Shift Objectives
            </div>
            <div className="space-y-1.5">
              {result.objectives.map((obj) => (
                <div
                  key={obj.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                    obj.met
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50/50 text-rose-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    {obj.met ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600" />
                    )}
                    {obj.label}
                  </span>
                  <span className="font-mono text-[11px] font-semibold">
                    {obj.progressText}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* KPI Summary Grid */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {result.summary.ordersShipped}
              </div>
              <div className="text-[10px] text-slate-500">Shipped</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {result.summary.slaPct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-500">SLA %</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {result.summary.uph}
              </div>
              <div className="text-[10px] text-slate-500">UPH</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {result.summary.avgTravelM.toFixed(1)}m
              </div>
              <div className="text-[10px] text-slate-500">Avg Travel</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                {result.summary.inboundTrucks}
              </div>
              <div className="text-[10px] text-slate-500">Supply Recv</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
              <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {result.summary.outboundTrucks}
              </div>
              <div className="text-[10px] text-slate-500">Trucks Sent</div>
            </div>
          </div>

          {/* Real-World Engineering Takeaway */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-blue-950">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
              <BookOpen className="h-4 w-4 text-blue-600" />
              Real-World Logistics & Engineering Takeaway
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-blue-900">
              {result.realWorldTakeaway}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Home className="h-3.5 w-3.5" />
              Mission Map
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay Shift
              </button>

              {result.passed && hasNext && (
                <button
                  type="button"
                  onClick={() => onNextMission(result.missionId + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-2xs hover:bg-blue-700"
                >
                  Next: Mission {result.missionId + 1}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
