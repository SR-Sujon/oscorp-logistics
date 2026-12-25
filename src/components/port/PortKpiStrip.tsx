import { memo } from 'react';
import {
  Activity,
  Anchor,
  Clock,
  Layers,
  Repeat2,
  Truck,
} from 'lucide-react';
import { PORT_TOOLTIPS } from '../../data/portHelpContent';
import type {
  PortMetricsSnapshot,
  PortTelemetryPoint,
} from '../../engine/port/types';
import { InfoTooltip } from '../InfoTooltip';
import { Sparkline } from '../Sparkline';

interface PortKpiStripProps {
  metrics: PortMetricsSnapshot;
  telemetry: PortTelemetryPoint[];
  compact?: boolean;
}

export const PortKpiStrip = memo(function PortKpiStrip({
  metrics,
  telemetry,
  compact = false,
}: PortKpiStripProps) {
  const slaColor =
    metrics.berthSlaPct >= 90
      ? 'text-emerald-600'
      : metrics.berthSlaPct >= 80
        ? 'text-amber-600'
        : 'text-rose-600';

  const rehandleColor =
    metrics.rehandleRatePct <= 10
      ? 'text-emerald-600'
      : metrics.rehandleRatePct <= 20
        ? 'text-amber-600'
        : 'text-rose-600';

  const gmphSeries = telemetry.map((t) => t.gmph);
  const rehandleSeries = telemetry.map((t) => t.rehandleRatePct);

  if (compact) {
    return (
      <section
        aria-label="Port Key Performance Metrics"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5"
      >
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Throughput
              <InfoTooltip
                title={PORT_TOOLTIPS.kpis.gmph.title}
                description={PORT_TOOLTIPS.kpis.gmph.description}
              />
            </span>
            <Anchor className="h-3.5 w-3.5 text-cyan-600" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                {metrics.gmph.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400">GMPH</span>
            </div>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.teuHandled} TEU
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Berth SLA
              <InfoTooltip
                title={PORT_TOOLTIPS.kpis.berthSla.title}
                description={PORT_TOOLTIPS.kpis.berthSla.description}
              />
            </span>
            <Clock className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className={`font-mono text-sm font-bold tabular-nums ${slaColor}`}>
              {metrics.berthSlaPct}%
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.vesselsOnTime}/{metrics.vesselsTurned} ships
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Rehandles
              <InfoTooltip
                title={PORT_TOOLTIPS.kpis.rehandleRate.title}
                description={PORT_TOOLTIPS.kpis.rehandleRate.description}
              />
            </span>
            <Repeat2 className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className={`font-mono text-sm font-bold tabular-nums ${rehandleColor}`}>
              {metrics.rehandleRatePct}%
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.totalRehandles} shifts
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Truck Turn
              <InfoTooltip
                title={PORT_TOOLTIPS.kpis.truckTurn.title}
                description={PORT_TOOLTIPS.kpis.truckTurn.description}
              />
            </span>
            <Truck className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {metrics.avgTruckTurnSec > 0
                ? `${metrics.avgTruckTurnSec.toFixed(1)}s`
                : '—'}
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.trucksServed} served
            </span>
          </div>
        </div>

        <div className="col-span-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 sm:col-span-1">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Yard / DLQ
              <InfoTooltip
                title={PORT_TOOLTIPS.kpis.yardUtil.title}
                description={PORT_TOOLTIPS.kpis.yardUtil.description}
              />
            </span>
            <Layers className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {metrics.yardUtilizationPct}%
            </span>
            <span
              className={`font-mono text-[10px] font-semibold tabular-nums ${
                metrics.dlqPending + metrics.activeExceptions > 0
                  ? 'text-rose-600'
                  : 'text-emerald-600'
              }`}
            >
              {metrics.dlqPending} DLQ · {metrics.activeExceptions} err
            </span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Port Key Performance Metrics"
      className="grid grid-cols-2 gap-2 px-3 py-2 sm:grid-cols-3 lg:grid-cols-5"
    >
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Throughput (GMPH)
            <InfoTooltip
              title={PORT_TOOLTIPS.kpis.gmph.title}
              description={PORT_TOOLTIPS.kpis.gmph.description}
            />
          </span>
          <Sparkline data={gmphSeries} color="#0891B2" />
        </div>
        <div className="mt-0.5 flex items-baseline justify-between">
          <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {metrics.gmph.toLocaleString()}
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {metrics.teuHandled} TEU · {metrics.dualCyclesCompleted} DC
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Berth SLA
            <InfoTooltip
              title={PORT_TOOLTIPS.kpis.berthSla.title}
              description={PORT_TOOLTIPS.kpis.berthSla.description}
            />
          </span>
          <Anchor className="h-3.5 w-3.5 text-cyan-600" />
        </div>
        <div className="mt-0.5 flex items-baseline justify-between">
          <span className={`font-mono text-lg font-bold tabular-nums ${slaColor}`}>
            {metrics.berthSlaPct}%
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {metrics.vesselsOnTime}/{metrics.vesselsTurned} on-time
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Rehandle Rate
            <InfoTooltip
              title={PORT_TOOLTIPS.kpis.rehandleRate.title}
              description={PORT_TOOLTIPS.kpis.rehandleRate.description}
            />
          </span>
          <Sparkline data={rehandleSeries} color="#D97706" />
        </div>
        <div className="mt-0.5 flex items-baseline justify-between">
          <span className={`font-mono text-lg font-bold tabular-nums ${rehandleColor}`}>
            {metrics.rehandleRatePct}%
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {metrics.buriedUrgentCount} buried
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Truck Turn Time
            <InfoTooltip
              title={PORT_TOOLTIPS.kpis.truckTurn.title}
              description={PORT_TOOLTIPS.kpis.truckTurn.description}
            />
          </span>
          <Truck className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="mt-0.5 flex items-baseline justify-between">
          <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {metrics.avgTruckTurnSec > 0
              ? `${metrics.avgTruckTurnSec.toFixed(1)}s`
              : '—'}
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {metrics.trucksServed} served · {metrics.activeGateTrucks} in
          </span>
        </div>
      </div>

      <div className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs sm:col-span-1">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Yard &amp; Reefer
            <InfoTooltip
              title={PORT_TOOLTIPS.kpis.yardUtil.title}
              description={PORT_TOOLTIPS.kpis.yardUtil.description}
            />
          </span>
          <Activity className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="mt-0.5 flex items-baseline justify-between">
          <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
            {metrics.yardUtilizationPct}%
          </span>
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums ${
              metrics.dlqPending + metrics.activeExceptions > 0
                ? 'text-rose-600'
                : 'text-emerald-600'
            }`}
          >
            Reef {metrics.reeferCompliancePct}% · {metrics.dlqPending} DLQ
          </span>
        </div>
      </div>
    </section>
  );
});
