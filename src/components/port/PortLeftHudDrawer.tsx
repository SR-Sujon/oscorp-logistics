import {
  Activity,
  AlertTriangle,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Snowflake,
  Terminal,
} from 'lucide-react';
import { memo, useState } from 'react';
import type {
  PortEvent,
  PortManualPrompt,
  PortMetricsSnapshot,
  PortVisualOverlays,
} from '../../engine/port/types';

interface PortLeftHudDrawerProps {
  open: boolean;
  onToggle: () => void;
  overlays: PortVisualOverlays;
  onToggleOverlay: (key: keyof PortVisualOverlays) => void;
  metrics: PortMetricsSnapshot;
  manualPrompts: PortManualPrompt[];
  events: PortEvent[];
  onLocatePrompt: (prompt: PortManualPrompt) => void;
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PortLeftHudDrawer = memo(function PortLeftHudDrawer({
  open,
  onToggle,
  overlays,
  onToggleOverlay,
  metrics,
  manualPrompts,
  events,
  onLocatePrompt,
}: PortLeftHudDrawerProps) {
  const [tab, setTab] = useState<'MONITOR' | 'EVENTS'>('MONITOR');
  const badgeTotal = metrics.activeExceptions + manualPrompts.length;

  return (
    <div className="relative flex max-h-full shrink-0 items-start">
      <div
        className={`absolute top-0 left-0 transition-all duration-200 ${
          open
            ? 'pointer-events-none -translate-x-4 opacity-0'
            : 'pointer-events-auto translate-x-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md hover:border-cyan-300 hover:bg-cyan-50"
        >
          <PanelLeftOpen className="h-3.5 w-3.5 text-cyan-600" />
          Monitor
          {badgeTotal > 0 && (
            <span className="rounded-full bg-rose-600 px-1.5 font-mono text-[10px] text-white">
              {badgeTotal}
            </span>
          )}
        </button>
      </div>

      <aside
        className={`flex max-h-full flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${
          open
            ? 'w-60 translate-x-0 border-slate-200 opacity-100 shadow-lg'
            : 'pointer-events-none h-8 w-0 -translate-x-6 border-transparent opacity-0 shadow-none'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            <Activity className="h-3.5 w-3.5 text-cyan-600" />
            Terminal Monitor
          </div>
          <button
            type="button"
            onClick={onToggle}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 border-b border-slate-100 bg-slate-50 p-1.5">
          <button
            type="button"
            onClick={() => setTab('MONITOR')}
            className={`rounded-md py-1 text-[11px] font-semibold ${
              tab === 'MONITOR'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Overlays &amp; Alerts
          </button>
          <button
            type="button"
            onClick={() => setTab('EVENTS')}
            className={`inline-flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold ${
              tab === 'EVENTS'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Terminal className="h-3 w-3" />
            Events
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
          {tab === 'MONITOR' ? (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Visual Overlays
                </div>
                {(
                  [
                    { key: 'stackHeatmap', label: 'Stack Height Heat', icon: Layers },
                    { key: 'rehandleRisk', label: 'Rehandle Risk Alert', icon: AlertTriangle },
                    { key: 'itvTrails', label: 'ITV / AGV Trails', icon: Route },
                    { key: 'reeferCustoms', label: 'Reefer & Customs', icon: Snowflake },
                  ] as const
                ).map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleOverlay(key)}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      overlays[key]
                        ? 'border-cyan-300 bg-cyan-50 text-cyan-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </span>
                    <span className="font-mono text-[9.5px] font-bold">
                      {overlays[key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Live Queue ({manualPrompts.length})</span>
                  <span>Locate</span>
                </div>
                {manualPrompts.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-400">
                    All berths, cranes &amp; hubs nominal.
                  </p>
                ) : (
                  manualPrompts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onLocatePrompt(p)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition-colors hover:brightness-95 ${
                        p.severity === 'rose'
                          ? 'border-rose-200 bg-rose-50 text-rose-800'
                          : p.severity === 'emerald'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-sky-200 bg-sky-50 text-sky-800'
                      }`}
                    >
                      <div className="font-mono text-[10px] font-bold">
                        {p.badgeText}
                      </div>
                      <div className="truncate text-[10.5px] opacity-85">
                        {p.label}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              {events.slice(0, 30).map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                    <span>{ev.type.replace(/_/g, ' ')}</span>
                    <span>{fmtSec(ev.simSec)}</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-snug text-slate-700">
                    {ev.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
});
