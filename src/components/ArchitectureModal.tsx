import {
  BookOpen,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect } from 'react';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="arch-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                System Design & Engineering Tradeoffs
              </h2>
              <p className="text-xs text-slate-500">
                Oscorp Logistics Digital Twin — WMS Algorithms & Fault-Tolerant
                Architecture
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6 text-xs leading-relaxed text-slate-600">
          {/* 1. Simulation & Rendering Decoupling */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-800">
              <Layers className="h-4 w-4 text-blue-600" />
              1. Decoupled 30Hz Simulation Engine + 60fps HiDPI Canvas
            </div>
            <p className="mt-2">
              All warehouse physics, finite-state machines (Pickers & AMRs),
              pathfinding, and lot-level inventory mutations run inside a pure
              TypeScript engine (<code>src/engine/</code>) at a deterministic
              30Hz fixed timestep, completely isolated from React. The HTML5
              Canvas reads directly from a mutable simulation ref at 60fps
              while React HUD snapshots throttle to ~8Hz—eliminating main-thread
              reconciliation jank and delivering sub-second load times and
              instant client-side responsiveness.
            </p>
          </div>

          {/* 2. WMS Domain Algorithms */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold text-slate-900">
                WMS Picking, Allocation & Slotting
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>
                  <strong>Picking Modes:</strong> Single-Order, Batch (3 orders
                  amortizing travel), Wave (timed buffer + manual release), and
                  Zone Picking (A/B/C affinity synchronized pre-pack).
                </li>
                <li>
                  <strong>Allocation:</strong> Lot-tracked <strong>FIFO</strong>{' '}
                  (oldest receipt tick), <strong>FEFO</strong> (soonest expiry
                  day), and <strong>Nearest-Bin</strong>.
                </li>
                <li>
                  <strong>ABC Auto-Reslot:</strong> Re-indexes high-velocity
                  Class A SKUs into Zone A racks closest to Pack Stations,
                  measurably cutting travel meters per order.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold text-slate-900">
                Pathfinding & Congestion Routing
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>
                  <strong>A* Shortest Path:</strong> 4-directional Manhattan A*
                  solver across the 32×20 grid.
                </li>
                <li>
                  <strong>Congestion-Aware A*:</strong> Adds a dynamic cost
                  penalty proportional to the decaying aisle traffic heatmap so
                  AMRs and pickers route around bottlenecks.
                </li>
                <li>
                  <strong>S-Shape Heuristic:</strong> Enforces classic
                  cross-aisle snake traversal to benchmark against A*.
                </li>
              </ul>
            </div>
          </div>

          {/* 3. Chaos Engineering & Resilience */}
          <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-800">
              <ShieldCheck className="h-4 w-4 text-rose-600" />
              2. Chaos Engineering & Self-Healing Patterns (Architecting for
              Scale & Chaos)
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-lg border border-rose-100 bg-white p-2.5">
                <div className="font-semibold text-slate-900">
                  Wave Backpressure
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Caps floor WIP at 14 active orders and buffers surges above
                  the threshold, draining cleanly as pack stations clear.
                </p>
              </div>
              <div className="rounded-lg border border-rose-100 bg-white p-2.5">
                <div className="font-semibold text-slate-900">
                  Dynamic Re-routing
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  When an aisle is blocked, workers re-compute Congestion A*
                  routes around hazards instead of stalling in BLOCKED state.
                </p>
              </div>
              <div className="rounded-lg border border-rose-100 bg-white p-2.5">
                <div className="font-semibold text-slate-900">
                  Idempotent Retry + DLQ
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Ghost Stock short-picks emit exceptions and automatically
                  reallocate to alternate bins or cycle-count verify without
                  losing orders.
                </p>
              </div>
            </div>
          </div>

          {/* 4. Production Enterprise Stack Mapping */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-800">
              <Database className="h-4 w-4 text-teal-600" />
              3. Production Microservices Mapping
            </div>
            <p className="mt-2">
              In a production enterprise deployment, each module in this digital
              twin maps directly to fault-tolerant backend primitives:
              <strong> Java Spring Boot</strong> order & allocation services,{' '}
              <strong>PostgreSQL</strong> row-level pessimistic/optimistic bin
              locking (<code>SELECT FOR UPDATE SKIP LOCKED</code>),{' '}
              <strong>Apache Kafka</strong> domain event bus + Dead-Letter
              Topics, <strong>Redis</strong> spatial congestion telemetry, and{' '}
              <strong>Kubernetes</strong> HPA wave workers.
            </p>
          </div>

          {/* Footer / Author Credit */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-blue-600" />
              <span>
                Built by <strong>Saidur Rahman Sujon</strong> · Author of{' '}
                <em>Architecting for Scale & Chaos</em>
              </span>
            </div>
            <a
              href="https://sr-sujon.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
            >
              sr-sujon.com
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
