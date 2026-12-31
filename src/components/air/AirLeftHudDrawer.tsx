import { Activity, AlertTriangle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { memo } from 'react';
import type { AirDlqEntry, AirEvent } from '../../engine/air/types';

interface AirLeftHudDrawerProps {
  open: boolean;
  onToggle: () => void;
  events: AirEvent[];
  dlq: AirDlqEntry[];
  onRetryDlq: () => void;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AirLeftHudDrawer = memo(function AirLeftHudDrawer({
  open,
  onToggle,
  events,
  dlq,
  onRetryDlq,
}: AirLeftHudDrawerProps) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
      >
        <Activity className="h-3.5 w-3.5 text-indigo-600" />
        Feed
        {dlq.length > 0 && (
          <span className="rounded-full bg-rose-600 px-1.5 font-mono text-[10px] text-white">
            {dlq.length}
          </span>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    );
  }

  return (
    <aside className="flex max-h-[42vh] w-64 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
          <Activity className="h-3.5 w-3.5 text-indigo-600" />
          Air Cargo Feed
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          title="Collapse feed"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      {dlq.length > 0 && (
        <div className="border-b border-rose-200 bg-rose-50 px-3 py-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-800">
              <AlertTriangle className="h-3 w-3" />
              e-AWB DLQ ({dlq.length})
            </span>
            <button
              type="button"
              onClick={onRetryDlq}
              className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              Retry
            </button>
          </div>
          <p className="mt-0.5 truncate text-[10px] text-rose-700">
            {dlq[0]?.awbId} — {dlq[0]?.reason}
          </p>
        </div>
      )}

      <div className="flex-1 space-y-1.5 overflow-y-auto px-3 py-2">
        {events.length === 0 ? (
          <p className="py-4 text-center text-[11px] text-slate-400">
            Waiting for flight activity...
          </p>
        ) : (
          events.slice(0, 18).map((ev) => (
            <div key={ev.id} className="border-b border-slate-100 pb-1 last:border-b-0">
              <div className="flex items-center justify-between gap-2 text-[9.5px] font-medium text-slate-400">
                <span className="font-mono text-indigo-700">{ev.type}</span>
                <span className="font-mono tabular-nums">{fmtTime(ev.simSeconds)}</span>
              </div>
              <p className="mt-0.5 text-[10.5px] leading-snug text-slate-700">
                {ev.message}
              </p>
            </div>
          ))
        )}
      </div>
    </aside>
  );
});
