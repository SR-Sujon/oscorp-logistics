import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Home,
  LayoutDashboard,
  MousePointerClick,
  Play,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import { PRACTICE_STEPS } from '../engine/practice';

interface PracticeCoachBarProps {
  stepIndex: number;
  hasInspectedEntity?: boolean;
  onNextStep?: () => void;
  onPrevStep?: () => void;
  onSkipToMission1: () => void;
}

export function PracticeCoachBar({
  stepIndex,
  onPrevStep,
  onSkipToMission1,
}: PracticeCoachBarProps) {
  const total = PRACTICE_STEPS.length;
  const clamped = Math.min(stepIndex, total - 1);
  const current = PRACTICE_STEPS[clamped];
  const progressPct = Math.round((Math.min(stepIndex, total) / total) * 100);
  const isHudTour = current.phase === 'HUD_TOUR';

  return (
    <section
      aria-label="Guided Practice Coach"
      className="flex flex-wrap items-center justify-between gap-2 px-0.5 py-0.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
          <GraduationCap className="h-3 w-3" />
          M0 · Guided Practice
        </span>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
            isHudTour
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-blue-200 bg-blue-50 text-blue-700'
          }`}
        >
          {isHudTour ? (
            <>
              <LayoutDashboard className="h-2.5 w-2.5" />
              Part 1: Learn the HUD
            </>
          ) : (
            <>
              <MousePointerClick className="h-2.5 w-2.5" />
              Part 2: Hands-On Shift
            </>
          )}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] font-semibold text-slate-600 tabular-nums">
            Step {Math.min(stepIndex + 1, total)} / {total}
          </span>
          <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 sm:block">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="hidden text-[11px] font-medium text-slate-600 md:inline">
            · {current.title}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {stepIndex > 0 && onPrevStep && (
          <button
            type="button"
            onClick={onPrevStep}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft className="h-3 w-3" />
            Back
          </button>
        )}
        <button
          type="button"
          onClick={onSkipToMission1}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <SkipForward className="h-3 w-3" />
          Skip to Mission 1
        </button>
      </div>
    </section>
  );
}

interface PracticeCompleteModalProps {
  open: boolean;
  onStartMission1: () => void;
  onReplayPractice: () => void;
  onGoHome: () => void;
}

export function PracticeCompleteModal({
  open,
  onStartMission1,
  onReplayPractice,
  onGoHome,
}: PracticeCompleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-complete-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="border-b border-emerald-200 bg-emerald-50/70 px-6 py-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <Trophy className="h-6 w-6" />
          </div>
          <div className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Guided Practice Complete · {PRACTICE_STEPS.length}/
            {PRACTICE_STEPS.length} Steps
          </div>
          <h2
            id="practice-complete-title"
            className="mt-1 text-xl font-bold text-slate-900"
          >
            You Are Ready for Shift 1!
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            You explored every Control Tower panel (<strong>Top KPIs</strong>,{' '}
            <strong>Left Monitor</strong>, <strong>Right Controls</strong>, and{' '}
            <strong>Inspector</strong>) and practiced{' '}
            <strong>Auto-Reslot</strong>, <strong>Batch Picking</strong>,{' '}
            <strong>UNLOAD</strong>, <strong>RESTOCK</strong>,{' '}
            <strong>FIX PRINTER</strong>, and <strong>DISPATCH</strong>.
          </p>
        </div>

        <div className="space-y-2.5 p-5">
          <button
            type="button"
            onClick={onStartMission1}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
          >
            <Play className="h-4 w-4" />
            Start Mission 1 · Morning Opening
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplayPractice}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Practice
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Home className="h-3.5 w-3.5" />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
