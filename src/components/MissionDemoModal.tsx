import {
  ArrowLeft,
  ArrowRight,
  Lock,
  PackagePlus,
  Play,
  Sparkles,
  Truck,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface MissionDemoModalProps {
  open: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

interface DemoSlideMeta {
  id: string;
  badge: string;
  title: string;
  actionLabel: string;
  actionHint: string;
  ruleNote: string;
}

const DEMO_SLIDES: DemoSlideMeta[] = [
  {
    id: 'reslot',
    badge: 'OPS CONTROL · SHIFT PREP',
    title: 'Auto-Reslot (ABC) Moves Fast Movers Near Pack',
    actionLabel: 'Click Auto-Reslot (ABC) in Ops',
    actionHint:
      'Class A SKUs are relocated closest to Pack Stations, cutting picker walking distance by up to 40–50% before order volume builds.',
    ruleNote: 'Shift Rule: Up to 1 Auto-Reslot allowed in Mission 1.',
  },
  {
    id: 'restock',
    badge: 'FLOOR ACTION · INVENTORY',
    title: 'Click Pulsing Amber RESTOCK Badges Before Bins Empty',
    actionLabel: 'Click RESTOCK on Warehouse Floorplan',
    actionHint:
      'Pick faces drain continuously in Campaign shifts. Click amber RESTOCK popups directly on depleted racks to dispatch a Reach Forklift from Temporary Staging.',
    ruleNote: 'Shift Rule: Tracks against your Mission Restock cap (max 6 in M1).',
  },
  {
    id: 'trucks',
    badge: 'YARD FLOW · INBOUND & OUTBOUND',
    title: 'UNLOAD Supply Semis & DISPATCH Full Carriers',
    actionLabel: 'Fill Outbound Trucks to 100% Before Dispatch',
    actionHint:
      'Click UNLOAD on West Yard Supply Semis so Receiving Operators (EPJ) stage incoming pallets into STG-1..8. At Packing, orders ride motorized Conveyor Belts to Dock Loaders that load East Yard outbound carriers—which lock until 100% full or ≤ 15s SLA cutoff.',
    ruleNote: 'Full Truckload rule prevents spamming partial dispatches.',
  },
  {
    id: 'jams-progression',
    badge: 'INCIDENTS & CAMPAIGN UNLOCKS',
    title: 'Respond to Real-World Incidents & Cooldowns + Unlock Levers',
    actionLabel: 'Click FIX PRINTER / CALL INFRA / FIX JAM on Map (5s–9s)',
    actionHint:
      'Label Printer Errors (6s), Network Switch Outages (CALL INFRA · 9s), RF Scanner faults (6s), and Conveyor Jams (5s) run realistic repair countdowns once clicked. Advance M1 → M10 to unlock new strategies and Chaos guardrails.',
    ruleNote: 'Timer stays paused while watching this demo—good luck on Shift 1!',
  },
];

function SlideAnimation({ slideIndex, tick }: { slideIndex: number; tick: number }) {
  // Cycle 0 -> 1 -> 2 every tick so user sees Before -> Button Click -> Improved Result
  const phase = tick % 3;

  if (slideIndex === 0) {
    const optimized = phase >= 1;
    return (
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium">
          <span className="font-mono text-slate-500">
            {optimized ? 'AFTER AUTO-RESLOT (ABC)' : 'BEFORE: DRIFTED SLOTTING'}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
              optimized
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {optimized ? 'Avg Pick Travel: 34m (-50%)' : 'Avg Pick Travel: 68m'}
          </span>
        </div>

        <svg viewBox="0 0 420 130" className="h-32 w-full rounded-lg border border-slate-200 bg-white">
          {/* Storage zones */}
          <rect x="14" y="16" width="84" height="98" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
          <text x="56" y="30" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#64748B">
            ZONE C (FAR)
          </text>
          <rect x="112" y="16" width="84" height="98" rx="6" fill="#F0FDFA" stroke="#99F6E4" />
          <text x="154" y="30" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#0F766E">
            ZONE B (MID)
          </text>
          <rect x="210" y="16" width="84" height="98" rx="6" fill="#EFF6FF" stroke="#93C5FD" />
          <text x="252" y="30" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#1D4ED8">
            ZONE A (FAST)
          </text>

          {/* Pack Station */}
          <rect x="316" y="34" width="88" height="62" rx="8" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.5" />
          <text x="360" y="61" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">
            PACK-1
          </text>
          <text x="360" y="75" textAnchor="middle" fontSize="8" fill="#B45309">
            Drop-off
          </text>

          {/* Animated Class A Fast-Mover Bin */}
          <g
            style={{
              transform: optimized ? 'translateX(196px)' : 'translateX(0px)',
              transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <rect x="32" y="50" width="48" height="32" rx="6" fill="#2563EB" />
            <text x="56" y="65" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
              SKU-A
            </text>
            <text x="56" y="76" textAnchor="middle" fontSize="7.5" fill="#DBEAFE">
              Hot Seller
            </text>
          </g>

          {/* Route dashed arrow */}
          <line
            x1={optimized ? 276 : 80}
            y1="66"
            x2="316"
            y2="66"
            stroke={optimized ? '#059669' : '#E11D48'}
            strokeWidth="2.5"
            strokeDasharray="6 4"
            className="anim-dash"
          />
        </svg>

        <div className="mt-3 flex items-center justify-between">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              phase === 0
                ? 'animate-pulse bg-blue-600 text-white shadow-sm'
                : 'bg-emerald-600 text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {phase === 0 ? 'Auto-Reslot (ABC)' : 'Optimized!'}
          </div>
          <span className="text-[11px] text-slate-500">
            Found in right-hand <strong className="text-slate-700">Ops</strong>{' '}
            tab
          </span>
        </div>
      </div>
    );
  }

  if (slideIndex === 1) {
    const restocked = phase === 2;
    const clicking = phase === 1;
    return (
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium">
          <span className="font-mono text-slate-500">
            {restocked ? 'BIN REPLENISHED (+24u)' : 'PICK FACE DEPLETED!'}
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
            Putaway Buffer: {restocked ? '96u' : '120u'} · Restocks:{' '}
            {restocked ? '1/6' : '0/6'}
          </span>
        </div>

        <svg viewBox="0 0 420 130" className="h-32 w-full rounded-lg border border-slate-200 bg-white">
          {/* Putaway Staging */}
          <rect x="24" y="30" width="110" height="72" rx="8" fill="#EEF2FF" stroke="#6366F1" strokeWidth="1.5" />
          <text x="79" y="54" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#3730A3">
            PUTAWAY BUFFER
          </text>
          <text x="79" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="#4F46E5">
            {restocked ? '96u' : '120u'}
          </text>
          <text x="79" y="88" textAnchor="middle" fontSize="8" fill="#4338CA">
            Ready to Stock
          </text>

          {/* Animated replenishment transfer */}
          <line
            x1="136"
            y1="66"
            x2="250"
            y2="66"
            stroke={restocked || clicking ? '#D97706' : '#CBD5E1'}
            strokeWidth="2.5"
            strokeDasharray="6 4"
            className="anim-dash"
          />

          {/* Rack Bin Card */}
          <rect
            x="252"
            y="34"
            width="140"
            height="68"
            rx="8"
            fill={restocked ? '#ECFDF5' : '#FFFBEB'}
            stroke={restocked ? '#059669' : '#D97706'}
            strokeWidth="1.8"
          />
          <text x="322" y="52" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F172A">
            Rack Bin A2-04
          </text>
          <rect x="272" y="62" width="100" height="8" rx="4" fill="#E2E8F0" />
          <rect
            x="272"
            y="62"
            width={restocked ? 82 : 12}
            height="8"
            rx="4"
            fill={restocked ? '#059669' : '#E11D48'}
            style={{ transition: 'width 500ms ease, fill 400ms ease' }}
          />
          <text x="322" y="86" textAnchor="middle" fontSize="9" fontWeight="600" fill="#475569">
            {restocked ? '26 / 42 units' : '2 / 42 units (Low)'}
          </text>

          {/* Floating Pulsing Badge */}
          {!restocked && (
            <g transform="translate(284, 10)">
              <rect
                x="0"
                y="0"
                width="76"
                height="20"
                rx="10"
                fill={clicking ? '#B45309' : '#D97706'}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text x="38" y="13" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                {clicking ? 'CLICKED!' : 'RESTOCK'}
              </text>
            </g>
          )}
        </svg>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1 font-medium text-amber-800">
            <PackagePlus className="h-3.5 w-3.5 text-amber-600" />
            Click pulsing amber badges directly on the warehouse map
          </span>
          <span className="font-mono text-[10px] text-slate-500">
            Keeps pickers from hitting empty bins
          </span>
        </div>
      </div>
    );
  }

  if (slideIndex === 2) {
    const fillCount = phase === 0 ? 2 : 4;
    const isFull = fillCount === 4;
    return (
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-medium">
          <span className="font-mono text-slate-500">
            {isFull ? '100% CAPACITY REACHED (4/4)' : 'LOADING TRUCK (PARTIAL LOCKED)'}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
              isFull
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {isFull ? 'DISPATCH READY (+4 Orders)' : `WAIT: ${fillCount}/4 Loaded`}
          </span>
        </div>

        <svg viewBox="0 0 420 130" className="h-32 w-full rounded-lg border border-slate-200 bg-white">
          {/* West Inbound Dock & Truck */}
          <rect x="16" y="42" width="124" height="54" rx="8" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
          <text x="78" y="64" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#3730A3">
            SUPPLY SEMI
          </text>
          <text x="78" y="80" textAnchor="middle" fontSize="8" fill="#4F46E5">
            INB-1 · +240 units
          </text>
          <rect x="44" y="16" width="68" height="20" rx="10" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="78" y="29" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
            UNLOAD
          </text>

          {/* Conveyor Arrow */}
          <line x1="148" y1="69" x2="262" y2="69" stroke="#2563EB" strokeWidth="2.5" strokeDasharray="6 4" className="anim-dash" />
          <rect x="174" y="54" width="60" height="28" rx="6" fill="#EFF6FF" stroke="#93C5FD" />
          <text x="204" y="71" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1D4ED8">
            PACK &amp; SORT
          </text>

          {/* East Outbound Carrier */}
          <rect
            x="270"
            y="42"
            width="134"
            height="54"
            rx="8"
            fill={isFull ? '#ECFDF5' : '#F8FAFC'}
            stroke={isFull ? '#059669' : '#64748B'}
            strokeWidth="1.5"
          />
          <text x="337" y="62" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">
            EXPRESS VAN ({fillCount}/4)
          </text>
          <rect x="290" y="72" width="94" height="8" rx="4" fill="#E2E8F0" />
          <rect
            x="290"
            y="72"
            width={isFull ? 94 : 47}
            height="8"
            rx="4"
            fill={isFull ? '#059669' : '#2563EB'}
            style={{ transition: 'width 500ms ease' }}
          />

          <rect
            x="291"
            y="14"
            width="92"
            height="21"
            rx="10.5"
            fill={isFull ? '#059669' : '#94A3B8'}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <text x="337" y="28" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">
            {isFull ? 'DISPATCH (4/4)' : 'FILLING 2/4...'}
          </text>
        </svg>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
            <Truck className="h-3.5 w-3.5 text-emerald-600" />
            Wait for full truckload—or amber CUTOFF if ≤15s to SLA
          </span>
        </div>
      </div>
    );
  }

  // Slide 4: Incident Response & Cooldowns + Level-by-Level Unlocks
  const resolving = phase === 1;
  const fixed = phase === 2;
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors ${
              fixed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : resolving
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-rose-300 bg-rose-50 text-rose-700'
            }`}
          >
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900">
              {fixed
                ? 'Network & Printers Restored'
                : resolving
                  ? 'Infra Team Failover Active (4s left...)'
                  : 'Pack Printer Error / Network Outage'}
            </div>
            <div className="text-[11px] text-slate-500">
              {fixed
                ? 'Packing stations and scanners back online'
                : resolving
                  ? '5s–9s repair cooldown progress bar runs live on map'
                  : 'Click FIX PRINTER (6s) or CALL INFRA (9s) on floorplan'}
            </div>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold text-white transition-colors ${
            fixed
              ? 'bg-emerald-600'
              : resolving
                ? 'bg-blue-600'
                : 'animate-pulse bg-rose-600'
          }`}
        >
          {fixed ? 'ONLINE' : resolving ? 'INFRA · 4s' : 'CALL INFRA'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-[10px]">
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-2">
          <div className="inline-flex items-center gap-1 font-mono font-bold text-blue-700">
            <Unlock className="h-3 w-3" /> M1–M2
          </div>
          <div className="mt-0.5 font-medium text-slate-700">
            Auto-Reslot, Restock &amp; Supply Unload
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-2">
          <div className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
            <Lock className="h-3 w-3 text-slate-400" /> M3–M6
          </div>
          <div className="mt-0.5 text-slate-600">
            FEFO, Batch, Congestion A*, Zone &amp; Wave
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-2">
          <div className="inline-flex items-center gap-1 font-mono font-bold text-rose-600">
            <Lock className="h-3 w-3 text-slate-400" /> M7–M10
          </div>
          <div className="mt-0.5 text-slate-600">
            Chaos Guardrails, DLQ &amp; Dock Clear
          </div>
        </div>
      </div>
    </div>
  );
}

export function MissionDemoModal({
  open,
  onComplete,
  onSkip,
}: MissionDemoModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSlideIndex(0);
    setAnimTick(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      setAnimTick((t) => t + 1);
    }, 1700);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSkip();
      } else if (e.key === 'ArrowRight') {
        if (slideIndex < DEMO_SLIDES.length - 1) {
          setSlideIndex((i) => i + 1);
        } else {
          onComplete();
        }
      } else if (e.key === 'ArrowLeft' && slideIndex > 0) {
        setSlideIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, slideIndex, onSkip, onComplete]);

  if (!open) return null;

  const slide = DEMO_SLIDES[slideIndex] ?? DEMO_SLIDES[0];
  const isFirst = slideIndex === 0;
  const isLast = slideIndex === DEMO_SLIDES.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-demo-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
              {slide.badge}
            </span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {slideIndex + 1} / {DEMO_SLIDES.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
          >
            Skip Demo
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div>
            <h2
              id="mission-demo-title"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              {slide.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {slide.actionHint}
            </p>
          </div>

          <SlideAnimation slideIndex={slideIndex} tick={animTick} />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-[11px]">
            <span className="font-semibold text-blue-900">
              {slide.actionLabel}
            </span>
            <span className="font-mono text-[10px] text-blue-700">
              {slide.ruleNote}
            </span>
          </div>
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {DEMO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlideIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === slideIndex
                    ? 'w-6 bg-blue-600'
                    : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onComplete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-blue-700"
              >
                <Play className="h-3.5 w-3.5" />
                Start Mission 1
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((i) => Math.min(DEMO_SLIDES.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-blue-700"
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
