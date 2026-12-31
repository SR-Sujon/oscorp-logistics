import { memo } from 'react';
import {
  CloudFog,
  Flame,
  PanelRightClose,
  Plane,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sliders,
  Sparkles,
  ThermometerSnowflake,
  Wrench,
} from 'lucide-react';
import { AIR_TOOLTIPS } from '../../data/airHelpContent';
import { AIR_LAYOUT_META } from '../../engine/air/layout';
import type {
  AircraftLoader,
  AirChaosConfig,
  AirDlqEntry,
  AirLayoutId,
  AirMetricsSnapshot,
  AirMissionRules,
  AirOptimizationReport,
  AirResilienceConfig,
  AirSelectedEntity,
  BayAllocationStrategy,
  DollyTrain,
  EtvShuttle,
  ForwarderTruck,
  Freighter,
  HallForklift,
  ScreeningPolicy,
  StandDispatchStrategy,
  UldRackBay,
  XRayTunnel,
} from '../../engine/air/types';
import { InfoTooltip } from '../InfoTooltip';

export type AirSidebarTab = 'CMS' | 'CHAOS' | 'INSPECTOR';

interface AirControlSidebarProps {
  open: boolean;
  onClose: () => void;
  activeTab: AirSidebarTab;
  onChangeTab: (tab: AirSidebarTab) => void;
  layoutId: AirLayoutId;
  isCampaignMode: boolean;
  missionRules: AirMissionRules | null;
  optimizationsUsed: number;
  lastOptimizationReport: AirOptimizationReport | null;
  arrivalRatePerMin: number;
  cms: {
    standDispatch: StandDispatchStrategy;
    bayAllocation: BayAllocationStrategy;
    screeningPolicy: ScreeningPolicy;
  };
  chaos: AirChaosConfig;
  resilience: AirResilienceConfig;
  dlq: AirDlqEntry[];
  metrics: AirMetricsSnapshot;
  selectedEntity: AirSelectedEntity;
  selectedBay: UldRackBay | null;
  selectedFreighter: Freighter | null;
  selectedXray: XRayTunnel | null;
  selectedDolly: DollyTrain | null;
  selectedLoader: AircraftLoader | null;
  selectedForklift: HallForklift | null;
  selectedTruck: ForwarderTruck | null;
  selectedEtv: EtvShuttle | null;
  onChangeLayout: (id: AirLayoutId) => void;
  onChangeArrivalRate: (rate: number) => void;
  onChangeStandDispatch: (s: StandDispatchStrategy) => void;
  onChangeBayAllocation: (b: BayAllocationStrategy) => void;
  onChangeScreening: (p: ScreeningPolicy) => void;
  onOptimizeBays: () => void;
  onScrambleHall: () => void;
  onCallFlight: () => void;
  onTriggerLoaderFault: () => void;
  onTriggerXrayFault: () => void;
  onToggleFog: () => void;
  onToggleEdi: () => void;
  onToggleChiller: () => void;
  onToggleXraySpike: () => void;
  onToggleSurge: () => void;
  onToggleResilience: (k: keyof AirResilienceConfig) => void;
  onSetAllResilience: (enabled: boolean) => void;
  onRetryDlq: () => void;
}

export const AirControlSidebar = memo(function AirControlSidebar({
  open,
  onClose,
  activeTab,
  onChangeTab,
  layoutId,
  isCampaignMode,
  missionRules,
  optimizationsUsed,
  lastOptimizationReport,
  arrivalRatePerMin,
  cms,
  chaos,
  resilience,
  dlq,
  metrics,
  selectedEntity,
  selectedBay,
  selectedFreighter,
  selectedXray,
  selectedDolly,
  selectedLoader,
  selectedForklift,
  selectedTruck,
  selectedEtv,
  onChangeLayout,
  onChangeArrivalRate,
  onChangeStandDispatch,
  onChangeBayAllocation,
  onChangeScreening,
  onOptimizeBays,
  onScrambleHall,
  onCallFlight,
  onTriggerLoaderFault,
  onTriggerXrayFault,
  onToggleFog,
  onToggleEdi,
  onToggleChiller,
  onToggleXraySpike,
  onToggleSurge,
  onToggleResilience,
  onSetAllResilience,
  onRetryDlq,
}: AirControlSidebarProps) {
  if (!open) return null;

  const chaosAllowed = !isCampaignMode || Boolean(missionRules?.allowChaosTab);

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <span className="text-xs font-bold tracking-tight text-slate-800">
          CMS Control Panel
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          title="Collapse sidebar"
        >
          <PanelRightClose className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1 text-[11px] font-semibold">
        {(
          [
            { id: 'CMS', label: 'CMS', icon: Sliders },
            { id: 'CHAOS', label: 'Chaos', icon: Flame },
            { id: 'INSPECTOR', label: 'Inspect', icon: ScanLine },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={t.id === 'CHAOS' && !chaosAllowed}
            onClick={() => onChangeTab(t.id)}
            className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 transition-colors disabled:opacity-40 ${
              activeTab === t.id
                ? 'bg-white text-indigo-700 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <t.icon className="h-3 w-3" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3 text-xs">
        {activeTab === 'CMS' && (
          <>
            {/* Terminal Layout */}
            {!isCampaignMode && (
              <div>
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Terminal Layout
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {(Object.keys(AIR_LAYOUT_META) as AirLayoutId[]).map((id) => {
                    const meta = AIR_LAYOUT_META[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeLayout(id)}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          layoutId === id
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span>{meta.name}</span>
                          <span className="font-mono text-[9.5px] text-slate-500">
                            {meta.capacityHint}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-500">
                          {meta.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stand Dispatch */}
            <div>
              <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Stand Dispatch
                <InfoTooltip
                  title={AIR_TOOLTIPS.controls.standDispatch.title}
                  description={AIR_TOOLTIPS.controls.standDispatch.description}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['FIFO', 'EARLIEST_STD', 'PRIORITY_CARGO'] as StandDispatchStrategy[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onChangeStandDispatch(s)}
                    className={`rounded-md border px-1.5 py-1.5 text-[10px] font-semibold ${
                      cms.standDispatch === s
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {s === 'FIFO' ? 'FIFO' : s === 'EARLIEST_STD' ? 'STD' : 'Pharma'}
                  </button>
                ))}
              </div>
            </div>

            {/* ETV Bay Allocation */}
            <div>
              <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                ETV Bay Allocation
                <InfoTooltip
                  title={AIR_TOOLTIPS.controls.bayAllocation.title}
                  description={AIR_TOOLTIPS.controls.bayAllocation.description}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['NEAREST', 'ZONE_SEGREGATED', 'FLIGHT_WAVE'] as BayAllocationStrategy[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => onChangeBayAllocation(b)}
                    className={`rounded-md border px-1.5 py-1.5 text-[10px] font-semibold ${
                      cms.bayAllocation === b
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {b === 'NEAREST' ? 'Nearest' : b === 'ZONE_SEGREGATED' ? 'Zoned' : 'Wave'}
                  </button>
                ))}
              </div>
            </div>

            {/* Security Screening Policy */}
            <div>
              <div className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Screening Policy
                <InfoTooltip
                  title={AIR_TOOLTIPS.controls.screeningPolicy.title}
                  description={AIR_TOOLTIPS.controls.screeningPolicy.description}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['STANDARD', 'SPX_FAST_TRACK', 'LOAD_BALANCED'] as ScreeningPolicy[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChangeScreening(p)}
                    className={`rounded-md border px-1.5 py-1.5 text-[10px] font-semibold ${
                      cms.screeningPolicy === p
                        ? 'border-violet-300 bg-violet-50 text-violet-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p === 'STANDARD' ? 'Std' : p === 'SPX_FAST_TRACK' ? 'SPX Fast' : 'Balance'}
                  </button>
                ))}
              </div>
            </div>

            {/* Hall Actions */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={onOptimizeBays}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-indigo-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Optimize Cold & ETV Bays ({optimizationsUsed})
              </button>
              {lastOptimizationReport && (
                <div className="rounded-lg border border-indigo-100 bg-indigo-50 px-2.5 py-1.5 text-[10px] text-indigo-800">
                  Misplaced: <strong>{lastOptimizationReport.misplacedBefore}</strong> →{' '}
                  <strong>{lastOptimizationReport.misplacedAfter}</strong> (
                  {lastOptimizationReport.improvementPct}% better, {lastOptimizationReport.coldRisksFixed} cold risks fixed)
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onCallFlight}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plane className="h-3 w-3 text-indigo-600" />
                  Call Flight
                </button>
                <button
                  type="button"
                  onClick={onScrambleHall}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3 w-3 text-amber-600" />
                  Scramble
                </button>
              </div>
            </div>

            {/* Arrival Rate Slider */}
            <div className="border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <span>Forwarder Truck Rate</span>
                <span className="font-mono text-slate-800">{arrivalRatePerMin}/min</span>
              </div>
              <input
                type="range"
                min={2}
                max={18}
                step={1}
                value={arrivalRatePerMin}
                disabled={Boolean(missionRules?.arrivalRateLocked)}
                onChange={(e) => onChangeArrivalRate(Number(e.target.value))}
                className="mt-1.5 w-full accent-indigo-600"
              />
            </div>
          </>
        )}

        {activeTab === 'CHAOS' && (
          <>
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Fault Injectors
              </div>
              <button
                type="button"
                onClick={onTriggerLoaderFault}
                className="flex w-full items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5" />
                  MDL Hydraulic Fault
                </span>
                <span className="font-mono text-[10px]">{chaos.faultedLoaderIds.length} active</span>
              </button>
              <button
                type="button"
                onClick={onTriggerXrayFault}
                className="flex w-full items-center justify-between rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-2 text-[11px] font-semibold text-violet-800 hover:bg-violet-100"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ScanLine className="h-3.5 w-3.5" />
                  X-Ray Scanner Fault
                </span>
                <span className="font-mono text-[10px]">{chaos.faultedXrayIds.length} active</span>
              </button>
              <button
                type="button"
                onClick={onToggleFog}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                  chaos.fogGroundStop
                    ? 'border-amber-400 bg-amber-100 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CloudFog className="h-3.5 w-3.5" />
                  Fog / ATC Hold
                </span>
                <span className="font-mono text-[10px]">{chaos.fogGroundStop ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleChiller}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                  chaos.chillerOutage
                    ? 'border-rose-400 bg-rose-100 text-rose-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ThermometerSnowflake className="h-3.5 w-3.5" />
                  CEIV Chiller Trip
                </span>
                <span className="font-mono text-[10px]">{metrics.coldRoomTempC.toFixed(1)}°C</span>
              </button>
              <button
                type="button"
                onClick={onToggleEdi}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                  chaos.customsEdiOutage
                    ? 'border-rose-400 bg-rose-100 text-rose-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>e-AWB / Customs Outage</span>
                <span className="font-mono text-[10px]">{chaos.customsEdiOutage ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleXraySpike}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                  chaos.xrayAlarmSpike
                    ? 'border-amber-400 bg-amber-100 text-amber-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>X-Ray Alarm Spike</span>
                <span className="font-mono text-[10px]">{chaos.xrayAlarmSpike ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleSurge}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                  chaos.expressSurge
                    ? 'border-indigo-400 bg-indigo-100 text-indigo-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>3× Express Wave Surge</span>
                <span className="font-mono text-[10px]">{chaos.expressSurge ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Guardrails
                </span>
                <div className="flex gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => onSetAllResilience(true)}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    All ON
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAllResilience(false)}
                    className="font-semibold text-slate-500 hover:underline"
                  >
                    OFF
                  </button>
                </div>
              </div>

              {(
                [
                  { k: 'dynamicGseEtvRebalance', label: 'Dynamic GSE & Cold Rebalance' },
                  { k: 'idempotentEdiRetryDlq', label: 'Idempotent e-AWB Retry + DLQ' },
                  { k: 'tdasDockBackpressure', label: 'TDAS Dock Backpressure' },
                ] as const
              ).map(({ k, label }) => (
                <label
                  key={k}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-700"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={resilience[k]}
                    onChange={() => onToggleResilience(k)}
                    className="accent-emerald-600"
                  />
                </label>
              ))}

              {dlq.length > 0 && (
                <button
                  type="button"
                  onClick={onRetryDlq}
                  className="w-full rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                >
                  Flush e-AWB DLQ ({dlq.length})
                </button>
              )}
            </div>
          </>
        )}

        {activeTab === 'INSPECTOR' && (
          <div className="space-y-3">
            {!selectedEntity && (
              <p className="py-6 text-center text-[11px] text-slate-500">
                Click any Freighter, GSE Tug, Loader, ETV, Forklift, Truck, ULD Bay, or X-Ray Tunnel on the canvas to inspect live telemetry.
              </p>
            )}
            {selectedDolly && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-900">
                    {selectedDolly.label} ·{' '}
                    {selectedDolly.vehicleKind === 'HEAVY_TRANSPORTER'
                      ? 'Heavy Cargo Transporter'
                      : 'Electric GSE Tug'}
                  </span>
                  <span className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white">
                    {selectedDolly.state}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-indigo-900">
                  <div>Task: <strong>{selectedDolly.taskKind ?? 'STANDBY'}</strong></div>
                  <div>Dedicated Loader: <strong>{selectedDolly.dedicatedLoaderId ?? '—'}</strong></div>
                  <div>Assigned Stand: <strong>{selectedDolly.assignedStandId ?? '—'}</strong></div>
                  <div>Trips Completed: <strong>{selectedDolly.tripsCompleted}</strong></div>
                  <div>Busy Time: <strong className="font-mono">{selectedDolly.busySec.toFixed(1)}s</strong></div>
                  {selectedDolly.carrying.length > 0 ? (
                    <div className="mt-1.5 rounded-lg border border-indigo-200 bg-white p-2 text-[10.5px]">
                      <div>Carrying: <strong>{selectedDolly.carrying[0].id} ({selectedDolly.carrying[0].type})</strong></div>
                      <div>AWB: <span className="font-mono">{selectedDolly.carrying[0].awbId}</span></div>
                      <div>Weight: <strong>{selectedDolly.carrying[0].weightKg} kg</strong></div>
                    </div>
                  ) : (
                    <div className="text-slate-600">Trailer: <strong>Empty Roller Dolly</strong></div>
                  )}
                </div>
              </div>
            )}
            {selectedLoader && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="text-xs font-bold text-amber-900">
                  {selectedLoader.label} · {selectedLoader.kind === 'MDL' ? 'Main-Deck High Loader' : 'Lower-Deck Belly Loader'}
                </div>
                <div className="mt-1.5 space-y-1 text-[11px] text-amber-900">
                  <div>Stand: <strong>{selectedLoader.standId}</strong></div>
                  <div>State: <strong>{selectedLoader.state}</strong></div>
                  <div>Moves Completed: <strong>{selectedLoader.movesCompleted}</strong></div>
                  <div>Active ULD: <strong>{selectedLoader.activeUld ? `${selectedLoader.activeUld.id} (${selectedLoader.activeUld.type})` : 'None'}</strong></div>
                </div>
              </div>
            )}
            {selectedForklift && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="text-xs font-bold text-amber-900">
                  {selectedForklift.label} · Electric Hall Forklift
                </div>
                <div className="mt-1.5 space-y-1 text-[11px] text-amber-900">
                  <div>State: <strong>{selectedForklift.state}</strong></div>
                  <div>Task: <strong>{selectedForklift.taskFlow ?? 'STANDBY'}</strong></div>
                  <div>Pallet: <strong>{selectedForklift.carrying ? `${selectedForklift.carrying.awbId} (${selectedForklift.carrying.flow})` : 'Empty Forks'}</strong></div>
                </div>
              </div>
            )}
            {selectedTruck && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                <div className="text-xs font-bold text-blue-900">
                  {selectedTruck.label} · {selectedTruck.kind === 'REEFER_SEMI' ? 'Air-Ride Reefer Semi' : 'Forwarder Box Truck'}
                </div>
                <div className="mt-1.5 space-y-1 text-[11px] text-blue-900">
                  <div>Flow: <strong>{selectedTruck.flow}</strong></div>
                  <div>Phase: <strong>{selectedTruck.phase}</strong></div>
                  <div>Dock: <strong>{selectedTruck.dockId}</strong></div>
                  <div>Pallets Onboard: <strong>{selectedTruck.pallets.length}</strong></div>
                  <div>Customs: <strong>{selectedTruck.customsBlocked ? 'HOLD (EDI)' : 'CLEARED'}</strong></div>
                </div>
              </div>
            )}
            {selectedEtv && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                <div className="text-xs font-bold text-indigo-900">
                  {selectedEtv.label} · Elevating Transfer Vehicle
                </div>
                <div className="mt-1.5 space-y-1 text-[11px] text-indigo-900">
                  <div>State: <strong>{selectedEtv.state}</strong></div>
                  <div>Moves Completed: <strong>{selectedEtv.movesCompleted}</strong></div>
                  <div>Carrying: <strong>{selectedEtv.activeUld ? `${selectedEtv.activeUld.id} (${selectedEtv.activeUld.type})` : 'Idle'}</strong></div>
                </div>
              </div>
            )}
            {selectedFreighter && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                <div className="text-xs font-bold text-indigo-900">
                  {selectedFreighter.callsign} ({selectedFreighter.model})
                </div>
                <div className="mt-1 space-y-1 text-[11px] text-indigo-800">
                  <div>Phase: <strong>{selectedFreighter.phase}</strong></div>
                  <div>Stand: <strong>{selectedFreighter.standId}</strong></div>
                  <div>Unloaded: <strong>{selectedFreighter.unloadedCount}/{selectedFreighter.totalImportCount}</strong></div>
                  <div>Export Loaded: <strong>{selectedFreighter.exportLoadedCount}/{selectedFreighter.exportMainTarget + selectedFreighter.exportLowerTarget}</strong></div>
                </div>
              </div>
            )}
            {selectedBay && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-xs font-bold text-slate-900">
                  Bay {selectedBay.code} · {selectedBay.zone}
                </div>
                {selectedBay.uld ? (
                  <div className="mt-1.5 space-y-1 text-[11px] text-slate-700">
                    <div>ULD: <strong>{selectedBay.uld.id} ({selectedBay.uld.type})</strong></div>
                    <div>AWB: <span className="font-mono">{selectedBay.uld.awbId}</span></div>
                    <div>Weight: <strong>{selectedBay.uld.weightKg} kg</strong></div>
                    <div>Flow: <strong>{selectedBay.uld.flow}</strong></div>
                    <div>Temp: <strong className={selectedBay.uld.tempAlarm ? 'text-rose-600' : 'text-cyan-700'}>{selectedBay.uld.tempC.toFixed(1)}°C</strong></div>
                    <div>Security: <strong>{selectedBay.uld.securityStatus}</strong></div>
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] text-slate-500">Empty bay ready for ETV storage.</div>
                )}
              </div>
            )}
            {selectedXray && (
              <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
                <div className="text-xs font-bold text-violet-900">{selectedXray.label}</div>
                <div className="mt-1 space-y-1 text-[11px] text-violet-800">
                  <div>State: <strong>{selectedXray.state}</strong></div>
                  <div>Queue: <strong>{selectedXray.queue.length} pallets</strong></div>
                  <div>Scanned: <strong>{selectedXray.scannedCount}</strong></div>
                  <div>ETD Alarms: <strong>{selectedXray.alarmsTriggered}</strong></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
});
