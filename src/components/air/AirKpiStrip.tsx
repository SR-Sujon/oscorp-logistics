import { memo } from 'react';
import { Clock, Plane, ShieldCheck, ThermometerSnowflake, Truck } from 'lucide-react';
import { AIR_TOOLTIPS } from '../../data/airHelpContent';
import type { AirMetricsSnapshot, AirTelemetryPoint } from '../../engine/air/types';
import { InfoTooltip } from '../InfoTooltip';
import { Sparkline } from '../Sparkline';

interface AirKpiStripProps {
  metrics: AirMetricsSnapshot;
  telemetry: AirTelemetryPoint[];
  compact?: boolean;
}

export const AirKpiStrip = memo(function AirKpiStrip({
  metrics,
  telemetry,
  compact = false,
}: AirKpiStripProps) {
  const slaColor =
    metrics.turnaroundSlaPct >= 90
      ? 'text-emerald-600'
      : metrics.turnaroundSlaPct >= 80
        ? 'text-amber-600'
        : 'text-rose-600';

  const coldColor =
    metrics.coldChainSlaPct >= 92
      ? 'text-cyan-700'
      : metrics.coldChainSlaPct >= 80
        ? 'text-amber-600'
        : 'text-rose-600';

  const uldSeries = telemetry.map((t) => t.uldsPerHour);
  const coldSeries = telemetry.map((t) => t.coldChainSlaPct);

  return (
    <section
      aria-label="Air Cargo Key Performance Metrics"
      className={`grid gap-1.5 ${
        compact
          ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
      }`}
    >
      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Throughput
            <InfoTooltip
              title={AIR_TOOLTIPS.kpis.uldsPerHour.title}
              description={AIR_TOOLTIPS.kpis.uldsPerHour.description}
            />
          </span>
          <Plane className="h-3.5 w-3.5 text-indigo-600" />
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {metrics.uldsPerHour}
            </span>
            <span className="text-[10px] text-slate-400">ULD/h</span>
          </div>
          {!compact && uldSeries.length > 2 ? (
            <div className="w-12"><Sparkline data={uldSeries} color="#4F46E5" height={18} /></div>
          ) : (
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.uldsHandled} ULD
            </span>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Turnaround SLA
            <InfoTooltip
              title={AIR_TOOLTIPS.kpis.turnaroundSla.title}
              description={AIR_TOOLTIPS.kpis.turnaroundSla.description}
            />
          </span>
          <Clock className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className={`font-mono text-sm font-bold tabular-nums ${slaColor}`}>
            {metrics.turnaroundSlaPct}%
          </span>
          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
            {metrics.flightsOnTime}/{metrics.flightsTurned} flights
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Screening Dwell
            <InfoTooltip
              title={AIR_TOOLTIPS.kpis.screeningDwell.title}
              description={AIR_TOOLTIPS.kpis.screeningDwell.description}
            />
          </span>
          <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
            {metrics.avgScreeningDwellSec}s
          </span>
          <span className="font-mono text-[10px] text-amber-700 tabular-nums">
            {metrics.etdHoldsPending} ETD
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Cold Chain
            <InfoTooltip
              title={AIR_TOOLTIPS.kpis.coldChain.title}
              description={AIR_TOOLTIPS.kpis.coldChain.description}
            />
          </span>
          <ThermometerSnowflake className="h-3.5 w-3.5 text-cyan-600" />
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className={`font-mono text-sm font-bold tabular-nums ${coldColor}`}>
            {metrics.coldChainSlaPct}%
          </span>
          {!compact && coldSeries.length > 2 ? (
            <div className="w-12"><Sparkline data={coldSeries} color="#0891B2" height={18} /></div>
          ) : (
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {metrics.coldRoomTempC.toFixed(1)}°C
            </span>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            Truck Turn
            <InfoTooltip
              title={AIR_TOOLTIPS.kpis.truckTurn.title}
              description={AIR_TOOLTIPS.kpis.truckTurn.description}
            />
          </span>
          <Truck className="h-3.5 w-3.5 text-blue-600" />
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
            {metrics.avgTruckTurnSec}s
          </span>
          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
            {metrics.trucksCompleted} done
          </span>
        </div>
      </div>
    </section>
  );
});
