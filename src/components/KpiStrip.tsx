import { memo } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Footprints,
  PackageCheck,
} from 'lucide-react';
import { TOOLTIPS } from '../data/helpContent';
import type {
  MetricsSnapshot,
  RoutingAlgorithm,
  TelemetryPoint,
} from '../engine/types';
import { InfoTooltip } from './InfoTooltip';
import { Sparkline } from './Sparkline';

interface KpiStripProps {
  metrics: MetricsSnapshot;
  routingAlgorithm: RoutingAlgorithm;
  telemetry: TelemetryPoint[];
  compact?: boolean;
  dispatchReadyCount?: number;
}

function routingLabel(algorithm: RoutingAlgorithm): string {
  switch (algorithm) {
    case 'CONGESTION_ASTAR':
      return 'Congestion-aware A*';
    case 'SSHAPE':
      return 'S-Shape traversal';
    default:
      return 'A* shortest path';
  }
}

export const KpiStrip = memo(function KpiStrip({
  metrics,
  routingAlgorithm,
  telemetry,
  compact = false,
  dispatchReadyCount = 0,
}: KpiStripProps) {
  const slaColor =
    metrics.slaCompliancePct >= 95
      ? 'text-emerald-600'
      : metrics.slaCompliancePct >= 85
        ? 'text-amber-600'
        : 'text-rose-600';

  const slaBadge =
    metrics.slaCompliancePct >= 95
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : metrics.slaCompliancePct >= 85
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-rose-50 text-rose-700 border-rose-200';

  const uphSeries = telemetry.map((t) => t.uph);
  const cycleSeries = telemetry.map((t) => t.cycleTimeSec);
  const slaSeries = telemetry.map((t) => t.slaPct);

  if (compact) {
    return (
      <section
        data-tour="kpis"
        aria-label="Key Operational Metrics"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5"
      >
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Throughput
              <InfoTooltip
                title={TOOLTIPS.kpis.uph.title}
                description={TOOLTIPS.kpis.uph.description}
              />
            </span>
            <PackageCheck className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                {metrics.uph.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400">UPH</span>
            </div>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.unitsPicked}u
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Cycle Time
              <InfoTooltip
                title={TOOLTIPS.kpis.cycleTime.title}
                description={TOOLTIPS.kpis.cycleTime.description}
              />
            </span>
            <Clock className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {metrics.avgCycleTimeSec > 0
                ? `${metrics.avgCycleTimeSec.toFixed(1)}s`
                : '—'}
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              p95:{' '}
              {metrics.p95CycleTimeSec > 0
                ? `${metrics.p95CycleTimeSec.toFixed(1)}s`
                : '—'}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              On-Time SLA
              <InfoTooltip
                title={TOOLTIPS.kpis.sla.title}
                description={TOOLTIPS.kpis.sla.description}
              />
            </span>
            <CheckCircle2 className={`h-3.5 w-3.5 ${slaColor}`} />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span
                className={`font-mono text-sm font-bold tabular-nums ${slaColor}`}
              >
                {metrics.slaCompliancePct.toFixed(1)}%
              </span>
              <span
                className={`rounded-full border px-1 py-0.2 text-[9px] font-medium ${slaBadge}`}
              >
                {metrics.slaCompliancePct >= 95 ? 'OK' : 'Risk'}
              </span>
            </div>
            {metrics.ordersShipped === 0 &&
            metrics.slaCompliancePct < 95 &&
            dispatchReadyCount > 0 ? (
              <span className="rounded border border-amber-200 bg-amber-50 px-1 py-0.2 font-mono text-[9px] font-semibold text-amber-800">
                Dispatch truck
              </span>
            ) : (
              <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                {metrics.ordersShipped} ship
              </span>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Pick Travel
              <InfoTooltip
                title={TOOLTIPS.kpis.travel.title}
                description={TOOLTIPS.kpis.travel.description}
              />
            </span>
            <Footprints className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {metrics.avgTravelDistanceM > 0
                ? `${metrics.avgTravelDistanceM.toFixed(1)}m`
                : '—'}
            </span>
            <span className="truncate text-[10px] text-slate-500">
              {routingLabel(routingAlgorithm)}
            </span>
          </div>
        </div>

        <div className="col-span-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 sm:col-span-1">
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              Fleet Util
              <InfoTooltip
                title={TOOLTIPS.kpis.utilization.title}
                description={TOOLTIPS.kpis.utilization.description}
              />
            </span>
            {metrics.activeExceptions > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
            ) : (
              <Activity className="h-3.5 w-3.5 text-teal-600" />
            )}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {metrics.fleetUtilizationPct.toFixed(0)}%
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.activeWorkers}/{metrics.totalWorkers} active
            </span>
          </div>
        </div>
      </section>
    );
  }

  const cardPad = 'px-4 py-3';
  const metricNumSize = 'text-xl';
  const sparkHeight = 20;

  return (
    <section
      data-tour="kpis"
      aria-label="Key Operational Metrics"
      className={`grid grid-cols-2 ${compact ? 'gap-2' : 'gap-3'} sm:grid-cols-3 lg:grid-cols-5`}
    >
      {/* Throughput (UPH) */}
      <div className={`rounded-xl border border-slate-200 bg-white ${cardPad} shadow-2xs`}>
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Throughput
            <InfoTooltip
              title={TOOLTIPS.kpis.uph.title}
              description={TOOLTIPS.kpis.uph.description}
            />
          </span>
          <PackageCheck className="h-4 w-4 text-blue-600" />
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className={`font-mono ${metricNumSize} font-semibold text-slate-900 tabular-nums`}>
            {metrics.uph.toLocaleString()}
          </span>
          <span className="text-xs font-medium text-slate-400">UPH</span>
        </div>
        <div className="mt-1">
          <Sparkline data={uphSeries} color="#2563EB" height={sparkHeight} />
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
          <span>{metrics.unitsPicked} units picked</span>
          {metrics.backpressureActive && (
            <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.2 text-[10px] font-medium text-amber-700">
              Throttled
            </span>
          )}
        </div>
      </div>

      {/* Order Cycle Time */}
      <div className={`rounded-xl border border-slate-200 bg-white ${cardPad} shadow-2xs`}>
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Order Cycle Time
            <InfoTooltip
              title={TOOLTIPS.kpis.cycleTime.title}
              description={TOOLTIPS.kpis.cycleTime.description}
            />
          </span>
          <Clock className="h-4 w-4 text-slate-400" />
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className={`font-mono ${metricNumSize} font-semibold text-slate-900 tabular-nums`}>
            {metrics.avgCycleTimeSec > 0
              ? `${metrics.avgCycleTimeSec.toFixed(1)}s`
              : '—'}
          </span>
          <span className="text-xs text-slate-400">avg</span>
        </div>
        <div className="mt-1">
          <Sparkline data={cycleSeries} color="#D97706" height={sparkHeight} />
        </div>
        <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
          p95:{' '}
          {metrics.p95CycleTimeSec > 0
            ? `${metrics.p95CycleTimeSec.toFixed(1)}s`
            : '—'}
        </div>
      </div>

      {/* On-Time SLA */}
      <div className={`rounded-xl border border-slate-200 bg-white ${cardPad} shadow-2xs`}>
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            On-Time SLA
            <InfoTooltip
              title={TOOLTIPS.kpis.sla.title}
              description={TOOLTIPS.kpis.sla.description}
            />
          </span>
          <CheckCircle2 className={`h-4 w-4 ${slaColor}`} />
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span
            className={`font-mono ${metricNumSize} font-semibold tabular-nums ${slaColor}`}
          >
            {metrics.slaCompliancePct.toFixed(1)}%
          </span>
          <span
            className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${slaBadge}`}
          >
            {metrics.slaCompliancePct >= 95 ? 'Healthy' : 'At Risk'}
          </span>
        </div>
        <div className="mt-1">
          <Sparkline
            data={slaSeries}
            color={metrics.slaCompliancePct >= 95 ? '#059669' : '#E11D48'}
            height={sparkHeight}
          />
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
          <span>{metrics.ordersShipped} shipped</span>
          {metrics.dlqPending > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded border border-rose-200 bg-rose-50 px-1.5 py-0.2 font-mono text-[10px] font-medium text-rose-700">
              {metrics.dlqPending} DLQ
            </span>
          )}
        </div>
      </div>

      {/* Avg Pick Travel */}
      <div className={`rounded-xl border border-slate-200 bg-white ${cardPad} shadow-2xs`}>
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Avg Pick Travel
            <InfoTooltip
              title={TOOLTIPS.kpis.travel.title}
              description={TOOLTIPS.kpis.travel.description}
            />
          </span>
          <Footprints className="h-4 w-4 text-slate-400" />
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className={`font-mono ${metricNumSize} font-semibold text-slate-900 tabular-nums`}>
            {metrics.avgTravelDistanceM > 0
              ? metrics.avgTravelDistanceM.toFixed(1)
              : '—'}
          </span>
          <span className="text-xs text-slate-400">m / order</span>
        </div>
        <div className={`${compact ? 'mt-2' : 'mt-3'} text-[11px] text-slate-500`}>
          {routingLabel(routingAlgorithm)}
        </div>
      </div>

      {/* Fleet Utilization & Exceptions */}
      <div className={`col-span-2 rounded-xl border border-slate-200 bg-white ${cardPad} shadow-2xs sm:col-span-1`}>
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Fleet Utilization
            <InfoTooltip
              title={TOOLTIPS.kpis.utilization.title}
              description={TOOLTIPS.kpis.utilization.description}
            />
          </span>
          {metrics.activeExceptions > 0 ? (
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          ) : (
            <Activity className="h-4 w-4 text-teal-600" />
          )}
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className={`font-mono ${metricNumSize} font-semibold text-slate-900 tabular-nums`}>
            {metrics.fleetUtilizationPct.toFixed(0)}%
          </span>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {metrics.activeWorkers}/{metrics.totalWorkers} active
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              metrics.activeExceptions > 0 ? 'bg-rose-500' : 'bg-teal-600'
            }`}
            style={{
              width: `${Math.min(100, Math.round(metrics.fleetUtilizationPct))}%`,
            }}
          />
        </div>
        <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
          <span>
            {metrics.blockedAisles} blocked aisle
            {metrics.blockedAisles === 1 ? '' : 's'}
          </span>
          {metrics.activeExceptions > 0 && (
            <span className="font-semibold text-rose-600">
              {metrics.activeExceptions} exception
              {metrics.activeExceptions === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>
    </section>
  );
});
