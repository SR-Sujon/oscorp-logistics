import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { useState } from 'react';
import type { SimEvent, SimEventType } from '../engine/types';

type EventFilter = 'ALL' | 'ORDERS' | 'WMS' | 'CHAOS';

interface EventStreamBarProps {
  events: SimEvent[];
  dlqPending: number;
  dlqRecovered: number;
  activeExceptions: number;
  variant?: 'bar' | 'drawer';
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function matchesFilter(type: SimEventType, filter: EventFilter): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'ORDERS') {
    return (
      type === 'ORDER_CREATED' ||
      type === 'ORDER_ASSIGNED' ||
      type === 'PICK_COMPLETED' ||
      type === 'PACK_COMPLETED' ||
      type === 'ORDER_SHIPPED'
    );
  }
  if (filter === 'WMS') {
    return (
      type === 'WAVE_RELEASED' ||
      type === 'SLOTTING_OPTIMIZED' ||
      type === 'REPLENISHED' ||
      type === 'SCENARIO_LOADED'
    );
  }
  // CHAOS
  return (
    type === 'CHAOS_INJECTED' ||
    type === 'SHORT_PICK_EXCEPTION' ||
    type === 'DLQ_RETRY' ||
    type === 'DLQ_RECOVERED' ||
    type === 'AISLE_BLOCKED' ||
    type === 'AISLE_CLEARED' ||
    type === 'BACKPRESSURE_THROTTLE' ||
    type === 'INCIDENT_TRIGGERED' ||
    type === 'INCIDENT_RESOLVING' ||
    type === 'INCIDENT_RESOLVED'
  );
}

function eventBadgeClass(type: SimEventType): string {
  switch (type) {
    case 'ORDER_SHIPPED':
    case 'AISLE_CLEARED':
    case 'INCIDENT_RESOLVED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'SHORT_PICK_EXCEPTION':
    case 'AISLE_BLOCKED':
    case 'CHAOS_INJECTED':
    case 'INCIDENT_TRIGGERED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'DLQ_RECOVERED':
    case 'DLQ_RETRY':
    case 'SLOTTING_OPTIMIZED':
    case 'INCIDENT_RESOLVING':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'WAVE_RELEASED':
    case 'BACKPRESSURE_THROTTLE':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function EventStreamBar({
  events,
  dlqPending,
  dlqRecovered,
  activeExceptions,
  variant = 'bar',
}: EventStreamBarProps) {
  const [expanded, setExpanded] = useState(true);
  const [filter, setFilter] = useState<EventFilter>('ALL');

  const filtered = events.filter((ev) => matchesFilter(ev.type, filter));

  if (variant === 'drawer') {
    return (
      <section
        aria-label="Domain Event Bus"
        className="rounded-xl border border-slate-200 bg-white shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5 px-3 py-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            <Terminal className="h-3.5 w-3.5 text-blue-600" />
            <span>Event Bus</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] font-medium text-slate-600 tabular-nums">
              {events.length}
            </span>
          </div>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.2 font-mono text-[10px] text-slate-600">
            DLQ <strong className="text-rose-600">{dlqPending}</strong>/
            <strong className="text-emerald-600">{dlqRecovered}</strong>
          </span>
        </div>

        <div className="border-t border-slate-100 px-2.5 py-1.5">
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'ORDERS', label: 'Orders' },
                { id: 'WMS', label: 'WMS' },
                { id: 'CHAOS', label: 'Chaos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-1 py-0.5 text-[10px] font-medium transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[420px] space-y-1 overflow-y-auto border-t border-slate-100 p-2">
          {filtered.length === 0 ? (
            <div className="py-3 text-center text-[11px] text-slate-400">
              No events matching filter.
            </div>
          ) : (
            filtered.slice(0, 24).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-0.5 rounded-md border border-slate-100 bg-slate-50/70 px-2 py-1 text-[10px]"
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`rounded border px-1 py-0.2 font-mono text-[9px] font-semibold ${eventBadgeClass(ev.type)}`}
                  >
                    {ev.type}
                  </span>
                  <span className="font-mono text-[9px] text-slate-400 tabular-nums">
                    {formatTime(ev.simSec)}
                  </span>
                </div>
                <span className="leading-snug text-slate-700">{ev.message}</span>
              </div>
            ))
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Domain Event Bus"
      className="rounded-xl border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700 hover:text-slate-900"
        >
          <Terminal className="h-3.5 w-3.5 text-blue-600" />
          <span>Domain Event Bus</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 tabular-nums">
            {events.length}
          </span>
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {activeExceptions > 0 && (
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-700">
              {activeExceptions} Active Exception
              {activeExceptions === 1 ? '' : 's'}
            </span>
          )}
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600">
            DLQ: <strong className="text-rose-600">{dlqPending}</strong> pending
            · <strong className="text-emerald-600">{dlqRecovered}</strong>{' '}
            recovered
          </span>

          {expanded && (
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'ORDERS', label: 'Orders' },
                  { id: 'WMS', label: 'WMS' },
                  { id: 'CHAOS', label: 'Chaos & DLQ' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    filter === tab.id
                      ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {expanded && (
        <div className="max-h-36 overflow-y-auto border-t border-slate-100 px-4 py-2">
          {filtered.length === 0 ? (
            <div className="py-3 text-center text-xs text-slate-400">
              No events matching current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1 md:grid-cols-2">
              {filtered.slice(0, 24).map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center gap-2 rounded-md border border-slate-100 bg-slate-50/70 px-2.5 py-1 text-[11px]"
                >
                  <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                    {formatTime(ev.simSec)}
                  </span>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.2 font-mono text-[9px] font-semibold ${eventBadgeClass(ev.type)}`}
                  >
                    {ev.type}
                  </span>
                  <span className="truncate text-slate-700">{ev.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
