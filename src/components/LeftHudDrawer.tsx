import {
  Activity,
  Ban,
  Clock,
  Flame,
  Grid3X3,
  Package,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Terminal,
  Truck,
  Wrench,
} from 'lucide-react';
import { memo, useState } from 'react';
import { TOOLTIPS } from '../data/helpContent';
import type {
  ManualActionPrompt,
  MetricsSnapshot,
  SimEvent,
  VisualOverlays,
} from '../engine/types';
import { EventStreamBar } from './EventStreamBar';
import { InfoTooltip } from './InfoTooltip';

interface LeftHudDrawerProps {
  open: boolean;
  onToggle: () => void;
  overlays: VisualOverlays;
  onToggleOverlay: (key: keyof VisualOverlays) => void;
  blockAisleMode: boolean;
  onToggleBlockAisleMode: () => void;
  isCampaignMode: boolean;
  metrics: MetricsSnapshot;
  manualPrompts: ManualActionPrompt[];
  events: SimEvent[];
  onLocatePrompt?: (prompt: ManualActionPrompt) => void;
  practiceHighlighted?: boolean;
  isAutopilot?: boolean;
}

function alertBadgeStyle(severity: ManualActionPrompt['severity']): string {
  switch (severity) {
    case 'rose':
      return 'border-rose-200 bg-rose-50 text-rose-800';
    case 'indigo':
      return 'border-indigo-200 bg-indigo-50 text-indigo-800';
    case 'emerald':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800';
  }
}

function alertPriority(kind: ManualActionPrompt['kind']): number {
  switch (kind) {
    case 'RESOLVE_INCIDENT':
    case 'CLEAR_PACK_JAM':
    case 'CLEAR_HAZARD':
      return 0;
    case 'DISPATCH_TRUCK':
      return 1;
    case 'UNLOAD_TRUCK':
      return 2;
    default:
      return 3;
  }
}

export const LeftHudDrawer = memo(function LeftHudDrawer({
  open,
  onToggle,
  overlays,
  onToggleOverlay,
  blockAisleMode,
  onToggleBlockAisleMode,
  isCampaignMode,
  metrics,
  manualPrompts,
  events,
  onLocatePrompt,
  practiceHighlighted = false,
  isAutopilot = false,
}: LeftHudDrawerProps) {
  const [drawerTab, setDrawerTab] = useState<'MONITOR' | 'EVENTS'>('MONITOR');
  const badgeTotal = metrics.activeExceptions + manualPrompts.length;
  const sortedPrompts = [...manualPrompts].sort(
    (a, b) => alertPriority(a.kind) - alertPriority(b.kind)
  );

  return (
    <div className="relative flex h-full shrink-0 items-start">
      {/* Collapsed Retrieve Tab */}
      <div
        className={`absolute top-0 left-0 will-change-transform transition-all duration-250 ease-out ${
          open
            ? 'pointer-events-none -translate-x-4 opacity-0'
            : 'pointer-events-auto translate-x-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          title="Retrieve Floor Monitor HUD"
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
        >
          <PanelLeftOpen className="h-3.5 w-3.5 text-blue-600" />
          <span>Monitor</span>
          {badgeTotal > 0 && (
            <span className="rounded-full bg-rose-600 px-1.5 py-0.2 font-mono text-[10px] font-bold text-white tabular-nums">
              {badgeTotal}
            </span>
          )}
        </button>
      </div>

      {/* Expanded Left HUD Panel (fixed width w-60, GPU transform-only slide) */}
      <aside
        data-practice="left-hud"
        aria-label="Floor Monitor Left HUD"
        className={`flex h-full w-60 flex-col overflow-hidden rounded-xl border bg-white shadow-md will-change-transform transition-all duration-250 ease-out ${
          practiceHighlighted
            ? 'border-indigo-500 ring-2 ring-indigo-400/70'
            : 'border-slate-200'
        } ${
          open
            ? 'pointer-events-auto translate-x-0 opacity-100'
            : 'pointer-events-none -translate-x-[112%] opacity-0'
        }`}
      >
        {practiceHighlighted && (
          <div className="shrink-0 bg-indigo-600 px-2.5 py-1 text-center font-mono text-[9.5px] font-bold tracking-wide text-white uppercase">
            Left HUD · Overlays, Alerts &amp; Events
          </div>
        )}
        {/* Drawer Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-2.5 py-1.5">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-blue-600" />
            <span className="text-[11px] font-semibold tracking-tight text-slate-800">
              Floor HUD
            </span>
            {manualPrompts.length > 0 && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.2 font-mono text-[9px] font-semibold text-amber-800 tabular-nums">
                {manualPrompts.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggle}
            title="Collapse Floor Monitor HUD"
            className="rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Compact 2-Tab Switcher (Monitor vs Event Bus) */}
        <div className="shrink-0 border-b border-slate-100 px-2 py-1.5">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setDrawerTab('MONITOR')}
              className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                drawerTab === 'MONITOR'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="h-3 w-3" />
              Monitor
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('EVENTS')}
              className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                drawerTab === 'EVENTS'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Terminal className="h-3 w-3" />
              Events
              <span
                className={`rounded-full px-1 font-mono text-[9px] tabular-nums ${
                  drawerTab === 'EVENTS'
                    ? 'bg-slate-700 text-slate-100'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {events.length}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Left HUD Body */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
          {drawerTab === 'MONITOR' ? (
            <>
          {/* Map Overlays */}
          <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-2xs">
            <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              Floorplan Overlays
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onToggleOverlay('heatmap')}
                className={`inline-flex items-center justify-between rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                  overlays.heatmap
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3 w-3" />
                  Heatmap
                </span>
                <InfoTooltip
                  title={TOOLTIPS.overlays.heatmap.title}
                  description={TOOLTIPS.overlays.heatmap.description}
                />
              </button>

              <button
                type="button"
                onClick={() => onToggleOverlay('abcSlotting')}
                className={`inline-flex items-center justify-between rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                  overlays.abcSlotting
                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Grid3X3 className="h-3 w-3" />
                  ABC Bins
                </span>
                <InfoTooltip
                  title={TOOLTIPS.overlays.abcSlotting.title}
                  description={TOOLTIPS.overlays.abcSlotting.description}
                />
              </button>

              <button
                type="button"
                onClick={() => onToggleOverlay('pathTrails')}
                className={`inline-flex items-center justify-between rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                  overlays.pathTrails
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Route className="h-3 w-3" />
                  Trails
                </span>
                <InfoTooltip
                  title={TOOLTIPS.overlays.pathTrails.title}
                  description={TOOLTIPS.overlays.pathTrails.description}
                  className={
                    overlays.pathTrails
                      ? 'text-slate-300 hover:text-white'
                      : undefined
                  }
                />
              </button>

              <button
                type="button"
                onClick={() => onToggleOverlay('conveyors')}
                className={`inline-flex items-center justify-between rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                  overlays.conveyors !== false
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Package className="h-3 w-3" />
                  Conveyors
                </span>
                <InfoTooltip
                  title={TOOLTIPS.overlays.conveyors.title}
                  description={TOOLTIPS.overlays.conveyors.description}
                />
              </button>
            </div>

            {!isCampaignMode && (
              <button
                type="button"
                onClick={onToggleBlockAisleMode}
                className={`mt-1.5 flex w-full items-center justify-between rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                  blockAisleMode
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-rose-200 bg-rose-50/60 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Ban className="h-3 w-3" />
                  Block Aisle Mode
                </span>
                <InfoTooltip
                  title={TOOLTIPS.overlays.blockAisle.title}
                  description={TOOLTIPS.overlays.blockAisle.description}
                  className={
                    blockAisleMode
                      ? 'text-rose-100 hover:text-white'
                      : undefined
                  }
                />
              </button>
            )}
          </div>

          {/* Material Flow & Staging Status */}
          <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-2xs">
            <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              Flow &amp; Dock Buffer
            </div>
            <div className="grid grid-cols-2 gap-1 font-mono text-[10px]">
              <div className="rounded-md border border-indigo-100 bg-indigo-50/60 px-1.5 py-1">
                <div className="text-[8.5px] text-indigo-600">STAGING</div>
                <div className="text-[11px] font-bold text-indigo-900 tabular-nums">
                  {metrics.putawayBufferUnits}u
                </div>
              </div>
              <div className="rounded-md border border-emerald-100 bg-emerald-50/60 px-1.5 py-1">
                <div className="text-[8.5px] text-emerald-700">CONVEYOR</div>
                <div className="text-[11px] font-bold text-emerald-900 tabular-nums">
                  {metrics.conveyorParcelsInTransit} box
                  {metrics.conveyorParcelsInTransit === 1 ? '' : 'es'}
                </div>
              </div>
              <div className="rounded-md border border-slate-100 bg-slate-50 px-1.5 py-0.5">
                <span className="text-slate-500">RCV:</span>{' '}
                <strong className="text-slate-800 tabular-nums">
                  {metrics.inboundTrucksReceived}
                </strong>
              </div>
              <div className="rounded-md border border-slate-100 bg-slate-50 px-1.5 py-0.5">
                <span className="text-slate-500">OUT:</span>{' '}
                <strong className="text-slate-800 tabular-nums">
                  {metrics.outboundTrucksDispatched}
                </strong>
              </div>
            </div>
          </div>

          {/* Read-Only Active Floor Alerts (sorted by severity + bounded height) */}
          {sortedPrompts.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-2xs">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                  {isAutopilot
                    ? `Floor Activity (${sortedPrompts.length})`
                    : `Alerts (${sortedPrompts.length})`}
                </span>
                <span className="font-mono text-[8.5px] text-slate-400">
                  {isAutopilot ? 'Autopilot · Locate' : 'Locate · Act on map'}
                </span>
              </div>
              <div className="max-h-36 space-y-1 overflow-y-auto pr-0.5">
                {sortedPrompts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLocatePrompt?.(p)}
                    title="Ping this alert on the floorplan — click the popup on the map to act"
                    className={`flex w-full cursor-pointer select-none items-center gap-1 rounded border px-1.5 py-0.5 text-left font-mono text-[9.5px] font-semibold transition-all hover:brightness-95 active:scale-[0.99] ${alertBadgeStyle(p.severity)}`}
                  >
                    {p.resolving ? (
                      <Clock className="h-2.5 w-2.5 shrink-0" />
                    ) : p.kind === 'RESTOCK_BIN' ? (
                      <PackagePlus className="h-2.5 w-2.5 shrink-0" />
                    ) : p.kind === 'UNLOAD_TRUCK' ||
                      p.kind === 'DISPATCH_TRUCK' ? (
                      <Truck className="h-2.5 w-2.5 shrink-0" />
                    ) : (
                      <Wrench className="h-2.5 w-2.5 shrink-0" />
                    )}
                    <span className="truncate">{p.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Fleet & Machine Legend */}
          <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-2xs">
            <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              Fleet &amp; Floor Legend
            </div>
            <div className="grid grid-cols-2 gap-x-1.5 gap-y-1 text-[9.5px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Picker
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-teal-600" />
                AMR Bot
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-indigo-600" />
                Pallet Jack
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-amber-600" />
                Forklift
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-emerald-600" />
                Dock Loader
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2.5 rounded-xs border border-slate-500 bg-slate-200" />
                Conveyor
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-2 rounded-xs bg-blue-600" />
                <span className="h-1.5 w-2 rounded-xs bg-teal-600" />A / B / C
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs border border-rose-600 bg-rose-100" />
                Hazard
              </span>
            </div>
          </div>
            </>
          ) : (
            <EventStreamBar
              variant="drawer"
              events={events}
              dlqPending={metrics.dlqPending}
              dlqRecovered={metrics.dlqRecovered}
              activeExceptions={metrics.activeExceptions}
            />
          )}
        </div>
      </aside>
    </div>
  );
});
