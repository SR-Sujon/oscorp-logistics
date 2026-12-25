import { memo } from 'react';
import {
  Anchor,
  Flame,
  Layers,
  Lock,
  PanelRightClose,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Snowflake,
  Sparkles,
  TrainFront,
  Truck,
  Wind,
  Wrench,
} from 'lucide-react';
import { PORT_TOOLTIPS } from '../../data/portHelpContent';
import { PORT_LAYOUT_META } from '../../engine/port/layout';
import { isContainerBuried } from '../../engine/port/tos';
import type {
  CraneDispatchStrategy,
  PortChaosConfig,
  PortDlqEntry,
  PortLayoutId,
  PortMetricsSnapshot,
  PortMissionRules,
  PortResilienceConfig,
  PortSelectedEntity,
  StackingStrategy,
  StsCrane,
  TractorPoolingMode,
  Vessel,
  YardGroomReport,
  YardStack,
  YardTractor,
} from '../../engine/port/types';
import { InfoTooltip } from '../InfoTooltip';

export type PortSidebarTab = 'TOS' | 'CHAOS' | 'INSPECTOR';

interface PortControlSidebarProps {
  open: boolean;
  onClose: () => void;
  activeTab: PortSidebarTab;
  onChangeTab: (tab: PortSidebarTab) => void;
  layoutId: PortLayoutId;
  hasRail: boolean;
  isCampaignMode: boolean;
  missionRules: PortMissionRules | null;
  groomingsUsed: number;
  lastGroomReport: YardGroomReport | null;
  arrivalRatePerMin: number;
  tos: {
    stackingStrategy: StackingStrategy;
    craneDispatch: CraneDispatchStrategy;
    tractorPooling: TractorPoolingMode;
  };
  chaos: PortChaosConfig;
  resilience: PortResilienceConfig;
  dlq: PortDlqEntry[];
  metrics: PortMetricsSnapshot;
  selectedEntity: PortSelectedEntity;
  selectedStack: YardStack | null;
  selectedVessel: Vessel | null;
  selectedCrane: StsCrane | null;
  selectedTractor: YardTractor | null;
  onChangeLayout: (id: PortLayoutId) => void;
  onChangeArrivalRate: (rate: number) => void;
  onChangeStacking: (s: StackingStrategy) => void;
  onChangeCraneDispatch: (c: CraneDispatchStrategy) => void;
  onChangePooling: (p: TractorPoolingMode) => void;
  onGroomYard: () => void;
  onScrambleYard: () => void;
  onCallVessel: () => void;
  onDispatchRail: () => void;
  onTriggerCraneFault: () => void;
  onToggleWind: () => void;
  onToggleEdi: () => void;
  onToggleReefer: () => void;
  onToggleSurge: () => void;
  onToggleResilience: (key: keyof PortResilienceConfig) => void;
  onSetAllResilience: (enabled: boolean) => void;
  onRetryDlq: () => void;
}

const PORT_LAYOUT_IDS: PortLayoutId[] = [
  'FEEDER_PORT',
  'DEEPWATER_HUB',
  'INTERMODAL_GATEWAY',
  'AUTOMATED_RMG',
];

export const PortControlSidebar = memo(function PortControlSidebar({
  open,
  onClose,
  activeTab,
  onChangeTab,
  layoutId,
  hasRail,
  isCampaignMode,
  missionRules,
  groomingsUsed,
  lastGroomReport,
  arrivalRatePerMin,
  tos,
  chaos,
  resilience,
  dlq,
  metrics,
  selectedStack,
  selectedVessel,
  selectedCrane,
  selectedTractor,
  onChangeLayout,
  onChangeArrivalRate,
  onChangeStacking,
  onChangeCraneDispatch,
  onChangePooling,
  onGroomYard,
  onScrambleYard,
  onCallVessel,
  onDispatchRail,
  onTriggerCraneFault,
  onToggleWind,
  onToggleEdi,
  onToggleReefer,
  onToggleSurge,
  onToggleResilience,
  onSetAllResilience,
  onRetryDlq,
}: PortControlSidebarProps) {
  const chaosLocked = Boolean(isCampaignMode && missionRules && !missionRules.allowChaosTab);

  return (
    <aside
      className={`flex max-h-full w-72 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg transition-all duration-200 ${
        open
          ? 'translate-x-0 opacity-100'
          : 'pointer-events-none translate-x-6 opacity-0'
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-700">
          <Sliders className="h-3.5 w-3.5 text-cyan-600" />
          TOS Control Deck
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <PanelRightClose className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-slate-100 bg-slate-50 p-1.5">
        <button
          type="button"
          onClick={() => onChangeTab('TOS')}
          className={`rounded-md py-1 text-[11px] font-semibold ${
            activeTab === 'TOS'
              ? 'bg-white text-cyan-800 shadow-2xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          TOS Ops
        </button>
        <button
          type="button"
          disabled={chaosLocked}
          onClick={() => onChangeTab('CHAOS')}
          className={`inline-flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
            activeTab === 'CHAOS'
              ? 'bg-white text-rose-700 shadow-2xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {chaosLocked && <Lock className="h-3 w-3" />}
          Chaos
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('INSPECTOR')}
          className={`rounded-md py-1 text-[11px] font-semibold ${
            activeTab === 'INSPECTOR'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Inspect
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {activeTab === 'TOS' && (
          <>
            {/* Layout Switcher (Sandbox only) */}
            {!isCampaignMode && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Terminal Layout
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PORT_LAYOUT_IDS.map((id) => {
                    const meta = PORT_LAYOUT_META[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeLayout(id)}
                        className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${
                          layoutId === id
                            ? 'border-cyan-400 bg-cyan-50 text-cyan-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="truncate text-[10.5px] font-semibold">
                          {meta.name}
                        </div>
                        <div className="font-mono text-[9.5px] text-slate-500">
                          {meta.capacityHint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Gate Arrival Rate */}
            <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-slate-700">
                  Drayage Arrival Rate
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-900">
                  {arrivalRatePerMin}/min
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={16}
                value={arrivalRatePerMin}
                disabled={Boolean(missionRules?.arrivalRateLocked)}
                onChange={(e) => onChangeArrivalRate(Number(e.target.value))}
                className="w-full accent-cyan-600 disabled:opacity-50"
              />
            </div>

            {/* Yard Stacking Strategy */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Yard Stacking
                <InfoTooltip
                  title={PORT_TOOLTIPS.stacking.DEPARTURE_AWARE.title}
                  description={PORT_TOOLTIPS.stacking.DEPARTURE_AWARE.description}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'NEAREST', label: 'Nearest' },
                    { id: 'SEGREGATED', label: 'Segreg.' },
                    { id: 'DEPARTURE_AWARE', label: 'Dep-Aware' },
                  ] as const
                ).map((item) => {
                  const locked = Boolean(
                    missionRules && !missionRules.allowedStacking.includes(item.id)
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onChangeStacking(item.id)}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        tos.stackingStrategy === item.id
                          ? 'border-cyan-600 bg-cyan-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {locked ? '🔒 ' : ''}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STS Crane Dispatch */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                STS Crane Dispatch
                <InfoTooltip
                  title={PORT_TOOLTIPS.cranes.DUAL_CYCLING.title}
                  description={PORT_TOOLTIPS.cranes.DUAL_CYCLING.description}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'FIFO_BERTH', label: 'FIFO' },
                    { id: 'SHORTEST_TURNAROUND', label: 'Fast Turn' },
                    { id: 'DUAL_CYCLING', label: 'Dual-Cycle' },
                  ] as const
                ).map((item) => {
                  const locked = Boolean(
                    missionRules &&
                      !missionRules.allowedCraneDispatch.includes(item.id)
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onChangeCraneDispatch(item.id)}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        tos.craneDispatch === item.id
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {locked ? '🔒 ' : ''}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tractor Pooling */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                ITV / AGV Pooling
                <InfoTooltip
                  title={PORT_TOOLTIPS.pooling.POOLED.title}
                  description={PORT_TOOLTIPS.pooling.POOLED.description}
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'DEDICATED', label: 'Dedicated Berth' },
                    { id: 'POOLED', label: 'Pooled Dispatch' },
                  ] as const
                ).map((item) => {
                  const locked = Boolean(
                    missionRules && !missionRules.allowedPooling.includes(item.id)
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onChangePooling(item.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        tos.tractorPooling === item.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {locked ? '🔒 ' : ''}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Yard Grooming (Housekeeping) */}
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-800">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Yard Grooming
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {metrics.buriedUrgentCount} buried
                </span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={Boolean(
                    missionRules &&
                      (!missionRules.allowYardGrooming ||
                        groomingsUsed >= missionRules.maxGroomingsPerShift)
                  )}
                  onClick={onGroomYard}
                  className="flex-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Groom Stacks
                </button>
                {!isCampaignMode && (
                  <button
                    type="button"
                    onClick={onScrambleYard}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Scramble
                  </button>
                )}
              </div>
              {lastGroomReport && (
                <div className="rounded bg-white px-2 py-1 font-mono text-[9.5px] text-emerald-700">
                  Buried: {lastGroomReport.buriedBefore} →{' '}
                  {lastGroomReport.buriedAfter} (
                  {lastGroomReport.estimatedRehandleSavingsPct}% saved)
                </div>
              )}
            </div>

            {/* Dispatch Actions */}
            <div className="space-y-1.5">
              <button
                type="button"
                disabled={Boolean(missionRules && !missionRules.allowCallVessel)}
                onClick={onCallVessel}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Anchor className="h-3.5 w-3.5" />
                Call Next Vessel to Berth
              </button>
              {hasRail && (
                <button
                  type="button"
                  onClick={onDispatchRail}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <TrainFront className="h-3.5 w-3.5 text-slate-500" />
                  Dispatch Intermodal Train
                </button>
              )}
            </div>
          </>
        )}

        {activeTab === 'CHAOS' && (
          <>
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-500">
                5 Port Chaos Faults
              </div>
              <button
                type="button"
                disabled={Boolean(missionRules && !missionRules.allowManualFaultInjection)}
                onClick={onTriggerCraneFault}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-rose-500" />
                  STS Crane Fault
                </span>
                <span className="font-mono text-[10px] font-bold text-slate-500">
                  {chaos.faultedCraneIds.length} down
                </span>
              </button>
              <button
                type="button"
                disabled={Boolean(missionRules && !missionRules.allowManualFaultInjection)}
                onClick={onToggleWind}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                  chaos.highWindActive
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Wind className="h-3.5 w-3.5" />
                  High Wind Berth Pause
                </span>
                <span className="font-mono text-[10px] font-bold">
                  {chaos.highWindActive ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                disabled={Boolean(missionRules && !missionRules.allowManualFaultInjection)}
                onClick={onToggleEdi}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                  chaos.customsEdiOutage
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Customs EDI Outage
                </span>
                <span className="font-mono text-[10px] font-bold">
                  {chaos.customsEdiOutage ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                disabled={Boolean(missionRules && !missionRules.allowManualFaultInjection)}
                onClick={onToggleReefer}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                  chaos.reeferPowerOutage
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Snowflake className="h-3.5 w-3.5" />
                  Reefer Power Trip
                </span>
                <span className="font-mono text-[10px] font-bold">
                  {chaos.reeferPowerOutage ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                disabled={Boolean(missionRules && !missionRules.allowManualFaultInjection)}
                onClick={onToggleSurge}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                  chaos.drayageSurgeActive
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5" />
                  Drayage Gate Surge (3×)
                </span>
                <span className="font-mono text-[10px] font-bold">
                  {chaos.drayageSurgeActive ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            <div className="space-y-1.5 border-t border-slate-200 pt-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Self-Healing Guardrails
                </span>
                {!isCampaignMode && (
                  <div className="flex gap-1 text-[9.5px]">
                    <button
                      type="button"
                      onClick={() => onSetAllResilience(true)}
                      className="text-emerald-700 hover:underline"
                    >
                      All ON
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetAllResilience(false)}
                      className="text-slate-500 hover:underline"
                    >
                      OFF
                    </button>
                  </div>
                )}
              </div>

              {(
                [
                  { key: 'dynamicCraneRebalance', label: 'Crane & ITV Rebalance' },
                  { key: 'idempotentEdiRetryDlq', label: 'Customs EDI Retry + DLQ' },
                  { key: 'tasAppointmentBackpressure', label: 'TAS Gate Backpressure' },
                ] as const
              ).map((g) => {
                const locked = Boolean(
                  missionRules && !missionRules.allowedGuardrails.includes(g.key)
                );
                return (
                  <button
                    key={g.key}
                    type="button"
                    disabled={locked}
                    onClick={() => onToggleResilience(g.key)}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-45 ${
                      resilience[g.key]
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <span>{g.label}</span>
                    <span className="font-mono text-[10px] font-bold">
                      {resilience[g.key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Customs EDI DLQ */}
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] font-bold text-slate-700">
                  EDI DLQ · {metrics.dlqPending} pending
                </span>
                <button
                  type="button"
                  disabled={metrics.dlqPending === 0}
                  onClick={onRetryDlq}
                  className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                >
                  Retry Pending
                </button>
              </div>
              {dlq.slice(0, 4).map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded bg-white px-2 py-1 font-mono text-[9.5px]"
                >
                  <span className="truncate text-slate-700">{d.containerId}</span>
                  <span
                    className={
                      d.status === 'RECOVERED'
                        ? 'font-bold text-emerald-600'
                        : 'font-bold text-rose-600'
                    }
                  >
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'INSPECTOR' && (
          <div className="space-y-2.5">
            {selectedStack ? (
              <>
                <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-900">
                      <Layers className="mr-1 inline h-3.5 w-3.5" />
                      {selectedStack.code}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-800">
                      {selectedStack.tiers.length}/{selectedStack.maxTiers} Tiers
                    </span>
                  </div>
                  <div className="mt-1 text-[10.5px] text-cyan-800">
                    Block Kind: <strong>{selectedStack.blockKind}</strong>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Vertical Stack (Top → Bottom)
                  </div>
                  {selectedStack.tiers.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 p-2 text-[11px] text-slate-400">
                      Empty slot
                    </p>
                  ) : (
                    [...selectedStack.tiers].reverse().map((c, revIdx) => {
                      const realIdx = selectedStack.tiers.length - 1 - revIdx;
                      const buried = isContainerBuried(selectedStack, realIdx);
                      return (
                        <div
                          key={c.id}
                          className={`rounded-lg border p-2 ${
                            buried
                              ? 'border-rose-300 bg-rose-50'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[10.5px] font-bold">
                            <span>
                              T{realIdx + 1} · {c.id}
                            </span>
                            <span className="text-slate-500">{c.size}</span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-1.5 text-[10px] text-slate-600">
                            <span>{c.flow}</span>
                            <span>{c.cargoType}</span>
                            <span>Customs: {c.customsStatus}</span>
                            {c.cargoType === 'REEFER' && (
                              <span
                                className={
                                  c.reeferAlarm
                                    ? 'font-bold text-rose-600'
                                    : 'text-cyan-700'
                                }
                              >
                                {c.reeferTempC.toFixed(1)}°C
                              </span>
                            )}
                          </div>
                          {buried && (
                            <div className="mt-1 font-mono text-[9.5px] font-bold text-rose-700">
                              ⚠ Buried urgent box (rehandle risk)
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : selectedVessel ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono text-xs font-bold text-slate-900">
                  <Anchor className="mr-1 inline h-3.5 w-3.5 text-cyan-600" />
                  {selectedVessel.name}
                </div>
                <div className="text-[11px] text-slate-600">
                  Carrier: <strong>{selectedVessel.line}</strong> · {selectedVessel.phase}
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
                  <div className="rounded bg-white p-2">
                    Imports: {selectedVessel.dischargedCount}/{selectedVessel.dischargeTotal}
                  </div>
                  <div className="rounded bg-white p-2">
                    Exports: {selectedVessel.exportLoadedCount}/{selectedVessel.exportTargetCount}
                  </div>
                </div>
              </div>
            ) : selectedCrane ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono text-xs font-bold text-slate-900">
                  {selectedCrane.label} · {selectedCrane.state}
                </div>
                <div className="text-[11px] text-slate-600">
                  Berth: <strong>{selectedCrane.berthId}</strong> · Moves:{' '}
                  <strong>{selectedCrane.movesCompleted}</strong>
                </div>
              </div>
            ) : selectedTractor ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono text-xs font-bold text-slate-900">
                  <Truck className="mr-1 inline h-3.5 w-3.5 text-indigo-600" />
                  {selectedTractor.label} ({selectedTractor.kind})
                </div>
                <div className="text-[11px] text-slate-600">
                  State: <strong>{selectedTractor.state}</strong> · Trips:{' '}
                  <strong>{selectedTractor.tripsCompleted}</strong>
                </div>
                {selectedTractor.carrying && (
                  <div className="rounded bg-white p-2 font-mono text-[10px]">
                    Carrying: {selectedTractor.carrying.id} ({selectedTractor.carrying.cargoType})
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-[11px] text-slate-500">
                Click any <strong>Yard Stack</strong>, <strong>Vessel</strong>,{' '}
                <strong>STS Crane</strong>, or <strong>ITV/AGV</strong> on the terminal map to inspect live tiers &amp; telemetry.
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
});
