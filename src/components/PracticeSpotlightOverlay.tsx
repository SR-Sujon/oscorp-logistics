import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  MousePointerClick,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PRACTICE_STEPS } from '../engine/practice';

interface PracticeSpotlightOverlayProps {
  open: boolean;
  stepIndex: number;
  hasInspectedEntity: boolean;
  leftHudOpen: boolean;
  rightHudOpen: boolean;
  topHudBottom: number;
  onNextStep: () => void;
  onPrevStep: () => void;
  onSkipToMission1: () => void;
}

interface CutoutRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

type PopoverPlacement = 'bottom' | 'right' | 'left' | 'bottom-center';

const CARD_WIDTH = 340;
const CARD_EST_HEIGHT = 235;
const VIEWPORT_PAD = 14;
const DOM_PAD = 6;

function clampRect(
  top: number,
  left: number,
  right: number,
  bottom: number,
  vw: number,
  vh: number
): CutoutRect {
  const ct = Math.max(0, Math.min(top, vh - 12));
  const cl = Math.max(0, Math.min(left, vw - 12));
  const cr = Math.max(cl + 12, Math.min(right, vw));
  const cb = Math.max(ct + 12, Math.min(bottom, vh));
  return {
    top: ct,
    left: cl,
    right: cr,
    bottom: cb,
    width: cr - cl,
    height: cb - ct,
  };
}

function computePopoverStyle(
  rect: CutoutRect | null,
  placement: PopoverPlacement
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const effW = Math.min(CARD_WIDTH, vw - VIEWPORT_PAD * 2);
  const maxLeft = Math.max(VIEWPORT_PAD, vw - effW - VIEWPORT_PAD);
  const maxTop = Math.max(VIEWPORT_PAD, vh - CARD_EST_HEIGHT - VIEWPORT_PAD);

  if (!rect) {
    return {
      top: Math.max(VIEWPORT_PAD, (vh - CARD_EST_HEIGHT) / 2),
      left: Math.max(VIEWPORT_PAD, (vw - effW) / 2),
    };
  }

  let top = VIEWPORT_PAD;
  let left = VIEWPORT_PAD;

  if (placement === 'bottom-center') {
    left = rect.left + (rect.width - effW) / 2;
    top = Math.min(maxTop, vh - CARD_EST_HEIGHT - 56);
  } else if (placement === 'bottom') {
    left = rect.left + (rect.width - effW) / 2;
    top = rect.bottom + 14;
  } else if (placement === 'right') {
    if (rect.right + 14 + effW <= vw - VIEWPORT_PAD) {
      left = rect.right + 14;
      top = Math.max(VIEWPORT_PAD, rect.top + 18);
    } else {
      left = (vw - effW) / 2;
      top = maxTop;
    }
  } else if (placement === 'left') {
    if (rect.left - 14 - effW >= VIEWPORT_PAD) {
      left = rect.left - 14 - effW;
      top = Math.max(VIEWPORT_PAD, rect.top + 12);
    } else {
      left = (vw - effW) / 2;
      top = maxTop;
    }
  }

  return {
    top: Math.max(VIEWPORT_PAD, Math.min(top, maxTop)),
    left: Math.max(VIEWPORT_PAD, Math.min(left, maxLeft)),
  };
}

export function PracticeSpotlightOverlay({
  open,
  stepIndex,
  hasInspectedEntity,
  leftHudOpen,
  rightHudOpen,
  topHudBottom,
  onNextStep,
  onPrevStep,
  onSkipToMission1,
}: PracticeSpotlightOverlayProps) {
  const [cutout, setCutout] = useState<CutoutRect | null>(null);
  const [placement, setPlacement] = useState<PopoverPlacement>('bottom');

  const step = PRACTICE_STEPS[stepIndex];

  const measure = useCallback(() => {
    if (!open || !step || typeof window === 'undefined') {
      setCutout(null);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const getFloorplanRect = (): CutoutRect =>
      clampRect(
        topHudBottom + 2,
        leftHudOpen ? 256 : 8,
        vw - (rightHudOpen ? 302 : 8),
        vh - 8,
        vw,
        vh
      );

    const getSelectorRect = (selector: string): CutoutRect | null => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return null;
      return clampRect(
        r.top - DOM_PAD,
        r.left - DOM_PAD,
        r.right + DOM_PAD,
        r.bottom + DOM_PAD,
        vw,
        vh
      );
    };

    switch (step.id) {
      case 'HUD_TOP_KPI': {
        setCutout(getSelectorRect('[data-practice="top-hud-kpis"]'));
        setPlacement('bottom');
        break;
      }
      case 'HUD_LEFT_MONITOR': {
        setCutout(getSelectorRect('[data-practice="left-hud"]'));
        setPlacement('right');
        break;
      }
      case 'HUD_RIGHT_OPS': {
        setCutout(getSelectorRect('[data-practice="right-hud"]'));
        setPlacement('left');
        break;
      }
      case 'INSPECT_FLOOR': {
        if (hasInspectedEntity) {
          setCutout(getSelectorRect('[data-practice="right-hud"]'));
          setPlacement('left');
        } else {
          setCutout(getFloorplanRect());
          setPlacement('bottom-center');
        }
        break;
      }
      case 'RESLOT': {
        setCutout(
          getSelectorRect('[data-practice="reslot-card"]') ??
            getSelectorRect('[data-practice="right-hud"]')
        );
        setPlacement('left');
        break;
      }
      case 'CHANGE_STRATEGY': {
        setCutout(
          getSelectorRect('[data-practice="picking-strategy"]') ??
            getSelectorRect('[data-practice="right-hud"]')
        );
        setPlacement('left');
        break;
      }
      case 'UNLOAD':
      case 'RESTOCK':
      case 'FIX_PRINTER':
      case 'DISPATCH': {
        setCutout(getFloorplanRect());
        setPlacement('bottom-center');
        break;
      }
    }
  }, [open, step, hasInspectedEntity, leftHudOpen, rightHudOpen, topHudBottom]);

  useEffect(() => {
    if (!open || !step) return;
    measure();
    const t1 = window.setTimeout(measure, 90);
    const t2 = window.setTimeout(measure, 340);

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, step, measure]);

  if (!open || !step) return null;

  const isHudTour = step.phase === 'HUD_TOUR';
  const isInspectStep = step.id === 'INSPECT_FLOOR';
  const isInspectActive = isInspectStep && hasInspectedEntity;
  const total = PRACTICE_STEPS.length;
  const popoverPos = computePopoverStyle(cutout, placement);

  const ringClass = isInspectActive
    ? 'border-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.18)]'
    : isHudTour
      ? 'border-indigo-500 shadow-[0_0_0_4px_rgba(99,102,241,0.18)]'
      : 'border-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.18)]';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40"
      aria-live="polite"
    >
      {/* 4-Panel Translucent White Scrim surrounding the active cutout */}
      {cutout ? (
        <>
          <div
            className="pointer-events-auto fixed bg-white/75 backdrop-blur-[1px] transition-all duration-300 ease-out"
            style={{
              top: 0,
              left: 0,
              right: 0,
              height: Math.max(0, cutout.top),
            }}
          />
          <div
            className="pointer-events-auto fixed bg-white/75 backdrop-blur-[1px] transition-all duration-300 ease-out"
            style={{
              top: cutout.bottom,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
          <div
            className="pointer-events-auto fixed bg-white/75 backdrop-blur-[1px] transition-all duration-300 ease-out"
            style={{
              top: cutout.top,
              left: 0,
              width: Math.max(0, cutout.left),
              height: cutout.height,
            }}
          />
          <div
            className="pointer-events-auto fixed bg-white/75 backdrop-blur-[1px] transition-all duration-300 ease-out"
            style={{
              top: cutout.top,
              left: cutout.right,
              right: 0,
              height: cutout.height,
            }}
          />

          {/* Crisp Spotlight Frame around cutout */}
          <div
            className={`pointer-events-none fixed rounded-xl border-2 transition-all duration-300 ease-out ${ringClass}`}
            style={{
              top: cutout.top,
              left: cutout.left,
              width: cutout.width,
              height: cutout.height,
            }}
          />
        </>
      ) : (
        <div className="pointer-events-auto fixed inset-0 bg-white/70 backdrop-blur-[1px]" />
      )}

      {/* Soft Floating Detail Popover positioned right beside the highlighted target */}
      <div
        role="dialog"
        aria-label={step.title}
        className="pointer-events-auto fixed z-50 w-[340px] max-w-[calc(100vw-28px)] rounded-2xl border border-slate-200/90 bg-white/98 p-4 shadow-2xl transition-[top,left] duration-300 ease-out"
        style={{
          top: popoverPos.top,
          left: popoverPos.left,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-bold tracking-wide text-white uppercase ${
                isInspectActive
                  ? 'bg-emerald-600'
                  : isHudTour
                    ? 'bg-indigo-600'
                    : 'bg-blue-600'
              }`}
            >
              {isInspectActive
                ? 'Inspector Open'
                : step.requiresConfirm
                  ? 'HUD Guide'
                  : 'Do This Next'}
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-slate-600">
              {step.hudComponentLabel}
            </span>
          </div>
          <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-400 tabular-nums">
            {stepIndex + 1}/{total}
          </span>
        </div>

        <h3 className="mt-2.5 text-sm font-bold tracking-tight text-slate-900">
          {step.title}
        </h3>

        <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50/90 p-2.5 text-[11.5px] leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">What it does: </span>
          {step.whatItDoes}
        </div>

        <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] font-semibold text-slate-900">
          <MapPin
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              isInspectActive
                ? 'text-emerald-600'
                : isHudTour
                  ? 'text-indigo-600'
                  : 'text-blue-600'
            }`}
          />
          <span>{step.instruction}</span>
        </p>

        {/* Footer Actions */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={onPrevStep}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={onSkipToMission1}
              className="text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-700"
            >
              Exit to M1
            </button>
          </div>

          {step.requiresConfirm ? (
            isInspectStep ? (
              hasInspectedEntity ? (
                <button
                  type="button"
                  onClick={onNextStep}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNextStep}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                >
                  Skip step
                  <ArrowRight className="h-3 w-3" />
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={onNextStep}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
              >
                Got it — Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )
          ) : (
            <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-blue-700">
              <MousePointerClick className="h-3 w-3" />
              Click target to continue
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
