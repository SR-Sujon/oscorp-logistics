import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TOUR_STEPS, type TourPlacement } from '../data/helpContent';

interface OnboardingTourProps {
  open: boolean;
  onClose: () => void;
  onEnsureTargetVisible?: (target: string) => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

const CARD_WIDTH = 352;
const CARD_EST_HEIGHT = 270;
const SPOTLIGHT_PAD = 6;
const VIEWPORT_PAD = 12;

function computeCardPosition(
  rect: TargetRect | null,
  preferred: TourPlacement
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxLeft = Math.max(VIEWPORT_PAD, vw - Math.min(CARD_WIDTH, vw - 24) - VIEWPORT_PAD);
  const maxTop = Math.max(VIEWPORT_PAD, vh - CARD_EST_HEIGHT - VIEWPORT_PAD);

  if (!rect) {
    return {
      top: Math.max(VIEWPORT_PAD, (vh - CARD_EST_HEIGHT) / 2),
      left: Math.max(VIEWPORT_PAD, (vw - CARD_WIDTH) / 2),
    };
  }

  let top = rect.bottom + 14;
  let left = rect.left;

  const tryPlace = (placement: TourPlacement): boolean => {
    if (placement === 'bottom' && rect.bottom + 14 + CARD_EST_HEIGHT <= vh) {
      top = rect.bottom + 14;
      left = rect.left + rect.width / 2 - CARD_WIDTH / 2;
      return true;
    }
    if (placement === 'top' && rect.top - 14 - CARD_EST_HEIGHT >= VIEWPORT_PAD) {
      top = rect.top - 14 - CARD_EST_HEIGHT;
      left = rect.left + rect.width / 2 - CARD_WIDTH / 2;
      return true;
    }
    if (placement === 'right' && rect.right + 14 + CARD_WIDTH <= vw) {
      left = rect.right + 14;
      top = rect.top + 16;
      return true;
    }
    if (placement === 'left' && rect.left - 14 - CARD_WIDTH >= VIEWPORT_PAD) {
      left = rect.left - 14 - CARD_WIDTH;
      top = rect.top + 16;
      return true;
    }
    return false;
  };

  if (!tryPlace(preferred)) {
    const fallbacks: TourPlacement[] = ['bottom', 'top', 'left', 'right'];
    let placed = false;
    for (const fb of fallbacks) {
      if (tryPlace(fb)) {
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Anchor neatly in bottom-center if target fills screen
      top = vh - CARD_EST_HEIGHT - VIEWPORT_PAD;
      left = (vw - CARD_WIDTH) / 2;
    }
  }

  return {
    top: Math.max(VIEWPORT_PAD, Math.min(top, maxTop)),
    left: Math.max(VIEWPORT_PAD, Math.min(left, maxLeft)),
  };
}

export function OnboardingTour({
  open,
  onClose,
  onEnsureTargetVisible,
}: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

  const measureTarget = useCallback(() => {
    if (!open || !step) return;
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTargetRect({
      top: Math.max(0, r.top - SPOTLIGHT_PAD),
      left: Math.max(0, r.left - SPOTLIGHT_PAD),
      width: r.width + SPOTLIGHT_PAD * 2,
      height: r.height + SPOTLIGHT_PAD * 2,
      right: r.right + SPOTLIGHT_PAD,
      bottom: r.bottom + SPOTLIGHT_PAD,
    });
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    if (onEnsureTargetVisible && step) {
      onEnsureTargetVisible(step.target);
    }
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    const timer = window.setTimeout(measureTarget, 80);
    const drawerTimer = window.setTimeout(measureTarget, 340);
    measureTarget();

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(drawerTimer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, step, measureTarget, onEnsureTargetVisible]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        if (stepIndex < TOUR_STEPS.length - 1) {
          setStepIndex((i) => i + 1);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, stepIndex, onClose]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const cardPos = computeCardPosition(targetRect, step.preferredPlacement);

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-tour-title"
    >
      {/* 4-quadrant translucent backdrop leaving the highlighted element crystal clear */}
      {targetRect ? (
        <>
          <div
            onClick={onClose}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              height: targetRect.top,
            }}
            className="bg-slate-900/25 backdrop-blur-[1px]"
          />
          <div
            onClick={onClose}
            style={{
              position: 'fixed',
              top: targetRect.bottom,
              left: 0,
              right: 0,
              bottom: 0,
            }}
            className="bg-slate-900/25 backdrop-blur-[1px]"
          />
          <div
            onClick={onClose}
            style={{
              position: 'fixed',
              top: targetRect.top,
              left: 0,
              width: targetRect.left,
              height: targetRect.height,
            }}
            className="bg-slate-900/25 backdrop-blur-[1px]"
          />
          <div
            onClick={onClose}
            style={{
              position: 'fixed',
              top: targetRect.top,
              left: targetRect.right,
              right: 0,
              height: targetRect.height,
            }}
            className="bg-slate-900/25 backdrop-blur-[1px]"
          />

          {/* Crisp blue spotlight ring */}
          <div
            style={{
              position: 'fixed',
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
            className="pointer-events-none rounded-xl border-2 border-blue-500 shadow-[0_0_0_4px_rgba(37,99,235,0.18)] transition-all duration-200"
          />
        </>
      ) : (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
        />
      )}

      {/* Floating Tour Card */}
      <div
        style={{
          position: 'fixed',
          top: cardPos.top,
          left: cardPos.left,
          width: 'min(352px, calc(100vw - 24px))',
        }}
        className="z-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl ring-1 ring-slate-900/5 transition-all duration-200"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
            {step.badge}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {stepIndex + 1} / {TOUR_STEPS.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              Skip Tour
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <h3
          id="onboarding-tour-title"
          className="mt-2.5 text-sm font-semibold text-slate-900"
        >
          {step.title}
        </h3>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {step.description}
        </p>

        <div className="mt-3 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/70 p-2.5 text-[11px] leading-relaxed text-blue-900">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
          <span>{step.tip}</span>
        </div>

        {/* Step progress dots + navigation */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-5 bg-blue-600'
                    : 'w-1.5 bg-slate-200 hover:bg-slate-300'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Start Exploring
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs hover:bg-blue-700"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
