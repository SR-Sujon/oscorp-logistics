import { memo, useEffect, useRef } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Ban,
  Bot,
  Box,
  Flame,
  Layers,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Truck,
  User,
  Waves,
  Wifi,
} from 'lucide-react';
import { LAYOUT_META } from '../engine/layout';
import type {
  AllocationStrategy,
  ChaosConfig,
  DlqEntry,
  LayoutId,
  MetricsSnapshot,
  MissionControlRules,
  PickingStrategy,
  RackBin,
  ResilienceConfig,
  ReslotReport,
  RoutingAlgorithm,
  ScenarioId,
  SelectedEntity,
  SkuDefinition,
  WmsConfig,
  Worker,
} from '../engine/types';
import { TOOLTIPS } from '../data/helpContent';
import { InfoTooltip } from './InfoTooltip';

export type SidebarTab = 'OPERATIONS' | 'CHAOS' | 'INSPECTOR';

interface ControlSidebarProps {
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  activeScenario: ScenarioId;
  layoutId: LayoutId;
  isCampaignMode: boolean;
  missionRules: MissionControlRules | null;
  reslotsUsed: number;
  supplyDispatchesUsed: number;
  onChangeLayout?: (layoutId: LayoutId) => void;
  onDispatchSupplyTruck: () => void;
  metrics: MetricsSnapshot;
  orderRatePerMin: number;
  onChangeOrderRate: (rate: number) => void;
  wms: WmsConfig;
  waveBufferCount: number;
  onChangePickingStrategy: (strategy: PickingStrategy) => void;
  onChangeAllocationStrategy: (strategy: AllocationStrategy) => void;
  onChangeRoutingAlgorithm: (algorithm: RoutingAlgorithm) => void;
  onReleaseWave: () => void;
  isReslotted: boolean;
  reslotReport: ReslotReport | null;
  highlightReslot?: boolean;
  highlightBatchPicking?: boolean;
  onAutoReslot: () => void;
  onSimulateDrift: () => void;
  chaos: ChaosConfig;
  resilience: ResilienceConfig;
  dlq: DlqEntry[];
  blockAisleMode: boolean;
  onToggleBlockAisleMode: () => void;
  onDropRandomHazard: () => void;
  onClearAllHazards: () => void;
  onToggleScannerLatency: () => void;
  onToggleGhostStock: () => void;
  onTriggerGhostStockNow: () => void;
  onToggleFlashSale: () => void;
  onToggleDockDelay: (dockId: string) => void;
  onToggleResilience: (key: keyof ResilienceConfig) => void;
  onSetAllResilience: (enabled: boolean) => void;
  onRetryDlq: () => void;
  workers: Worker[];
  selectedEntity: SelectedEntity;
  selectedBin: { bin: RackBin; sku: SkuDefinition } | null;
  selectedWorker: Worker | null;
  onSelectEntity: (entity: SelectedEntity) => void;
}

function stateBadgeStyle(state: Worker['state']): string {
  switch (state) {
    case 'IDLE':
      return 'bg-slate-100 text-slate-600';
    case 'PICKING':
    case 'RESTOCKING':
      return 'bg-amber-50 text-amber-700';
    case 'RECEIVING':
    case 'STAGING_PALLET':
    case 'TRAVELING_TO_RECEIVING':
      return 'bg-indigo-50 text-indigo-700';
    case 'TRAVELING_TO_STAGING':
    case 'PUTAWAY_TRAVEL':
      return 'bg-amber-50 text-amber-800';
    case 'TRAVELING_TO_CONVEYOR':
    case 'PICKING_PARCEL':
    case 'LOADING_TRAVEL':
    case 'LOADING_TRUCK':
      return 'bg-emerald-50 text-emerald-700';
    case 'TRAVELING_TO_PICK':
    case 'TRAVELING_TO_PACK':
      return 'bg-blue-50 text-blue-700';
    case 'BLOCKED':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-emerald-50 text-emerald-700';
  }
}

function shortStateLabel(state: Worker['state']): string {
  switch (state) {
    case 'TRAVELING_TO_PICK':
      return 'TO PICK';
    case 'TRAVELING_TO_PACK':
      return 'TO PACK';
    case 'TRAVELING_TO_RECEIVING':
      return 'TO DOCK';
    case 'STAGING_PALLET':
      return 'STAGING';
    case 'TRAVELING_TO_STAGING':
      return 'TO STAGE';
    case 'PUTAWAY_TRAVEL':
      return 'PUTAWAY';
    case 'TRAVELING_TO_CONVEYOR':
      return 'TO BELT';
    case 'PICKING_PARCEL':
      return 'PICKING';
    case 'LOADING_TRAVEL':
      return 'TO TRUCK';
    case 'LOADING_TRUCK':
      return 'LOADING';
    default:
      return state;
  }
}

const PICKING_DESCRIPTIONS: Record<PickingStrategy, string> = {
  SINGLE: '1 worker fulfills 1 order per trip.',
  BATCH: 'Groups up to 3 orders into one multi-stop trip.',
  WAVE: 'Buffers orders and releases synchronized waves.',
  ZONE: 'Workers pick exclusively inside assigned zones (A/B/C).',
};

const ALLOCATION_DESCRIPTIONS: Record<AllocationStrategy, string> = {
  FIFO: 'First-In-First-Out by oldest lot receipt tick.',
  FEFO: 'First-Expired-First-Out by soonest lot expiry.',
  NEAREST: 'Selects closest bin with available stock.',
};

const ROUTING_DESCRIPTIONS: Record<RoutingAlgorithm, string> = {
  ASTAR: 'Optimal 4-way Manhattan shortest path.',
  CONGESTION_ASTAR: 'Penalizes crowded aisles using live heatmap.',
  SSHAPE: 'Traditional aisle-end S-shape snake traversal.',
};

const PICKING_UNLOCK: Partial<Record<PickingStrategy, string>> = {
  BATCH: 'M3',
  ZONE: 'M5',
  WAVE: 'M6',
};

const ALLOCATION_UNLOCK: Partial<Record<AllocationStrategy, string>> = {
  FEFO: 'M3',
  NEAREST: 'M3',
};

const ROUTING_UNLOCK: Partial<Record<RoutingAlgorithm, string>> = {
  CONGESTION_ASTAR: 'M4',
  SSHAPE: 'M4',
};

function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
      } ${checked ? 'bg-emerald-600' : 'bg-slate-300'}`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export const ControlSidebar = memo(function ControlSidebar({
  activeTab,
  onChangeTab,
  activeScenario,
  layoutId,
  isCampaignMode,
  missionRules,
  reslotsUsed,
  supplyDispatchesUsed,
  onChangeLayout,
  onDispatchSupplyTruck,
  metrics,
  orderRatePerMin,
  onChangeOrderRate,
  wms,
  waveBufferCount,
  onChangePickingStrategy,
  onChangeAllocationStrategy,
  onChangeRoutingAlgorithm,
  onReleaseWave,
  isReslotted,
  reslotReport,
  highlightReslot = false,
  highlightBatchPicking = false,
  onAutoReslot,
  onSimulateDrift,
  chaos,
  resilience,
  dlq,
  blockAisleMode,
  onToggleBlockAisleMode,
  onDropRandomHazard,
  onClearAllHazards,
  onToggleScannerLatency,
  onToggleGhostStock,
  onTriggerGhostStockNow,
  onToggleFlashSale,
  onToggleDockDelay,
  onToggleResilience,
  onSetAllResilience,
  onRetryDlq,
  workers,
  selectedEntity,
  selectedBin,
  selectedWorker,
  onSelectEntity,
}: ControlSidebarProps) {
  const pickingOptions: Array<{ id: PickingStrategy; label: string }> = [
    { id: 'SINGLE', label: 'Single' },
    { id: 'BATCH', label: 'Batch' },
    { id: 'WAVE', label: 'Wave' },
    { id: 'ZONE', label: 'Zone' },
  ];

  const allocationOptions: Array<{ id: AllocationStrategy; label: string }> = [
    { id: 'FIFO', label: 'FIFO' },
    { id: 'FEFO', label: 'FEFO' },
    { id: 'NEAREST', label: 'Nearest' },
  ];

  const routingOptions: Array<{ id: RoutingAlgorithm; label: string }> = [
    { id: 'ASTAR', label: 'A*' },
    { id: 'CONGESTION_ASTAR', label: 'Congestion A*' },
    { id: 'SSHAPE', label: 'S-Shape' },
  ];

  const anyChaosActive =
    chaos.blockedCells.length > 0 ||
    chaos.scannerLatencyMs > 0 ||
    chaos.ghostStockRate > 0 ||
    chaos.delayedDockIds.length > 0 ||
    chaos.flashSaleActive;

  const allResilienceOff =
    !resilience.waveBackpressure &&
    !resilience.dynamicRerouting &&
    !resilience.idempotentRetryDlq;

  const dock1Delayed = chaos.delayedDockIds.includes('DOCK-1');
  const chaosLocked = Boolean(missionRules && !missionRules.allowChaosTab);
  const reslotCap = missionRules ? missionRules.maxReslotsPerShift : null;
  const reslotRemaining =
    reslotCap !== null ? Math.max(0, reslotCap - reslotsUsed) : null;
  const reslotDisabled = Boolean(
    missionRules &&
      (!missionRules.allowAutoReslot ||
        reslotsUsed >= missionRules.maxReslotsPerShift)
  );
  const supplyLocked = Boolean(
    missionRules && !missionRules.allowSupplyDispatch
  );
  const supplyCap = missionRules
    ? missionRules.maxSupplyDispatchesPerShift
    : null;
  const supplyRemaining =
    supplyCap !== null ? Math.max(0, supplyCap - supplyDispatchesUsed) : null;
  const supplyDisabled = Boolean(
    missionRules &&
      (!missionRules.allowSupplyDispatch ||
        supplyDispatchesUsed >= missionRules.maxSupplyDispatchesPerShift)
  );
  const retryDlqLocked = Boolean(missionRules && !missionRules.allowRetryDlq);

  const reslotCardRef = useRef<HTMLDivElement | null>(null);
  const batchPickingRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (highlightReslot && !isReslotted && activeTab === 'OPERATIONS') {
      reslotCardRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [highlightReslot, isReslotted, activeTab]);
  useEffect(() => {
    if (
      highlightBatchPicking &&
      wms.pickingStrategy !== 'BATCH' &&
      activeTab === 'OPERATIONS'
    ) {
      batchPickingRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [highlightBatchPicking, wms.pickingStrategy, activeTab]);

  const isGuardrailAllowed = (key: keyof ResilienceConfig) =>
    !missionRules || missionRules.allowedGuardrails.includes(key);

  return (
    <aside
      data-tour="sidebar"
      className="flex w-full flex-col gap-2"
    >
      {/* 3-Tab Segmented Switcher */}
      <div className="grid grid-cols-3 rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs">
        <button
          type="button"
          onClick={() => onChangeTab('OPERATIONS')}
          className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors ${
            activeTab === 'OPERATIONS'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="h-3 w-3" />
          Ops
        </button>

        <button
          type="button"
          disabled={chaosLocked}
          title={
            chaosLocked
              ? 'Chaos controls unlock progressively starting in Mission 7'
              : 'Chaos Engineering & Resilience Guardrails'
          }
          onClick={() => onChangeTab('CHAOS')}
          className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors ${
            chaosLocked
              ? 'cursor-not-allowed text-slate-400 opacity-65'
              : activeTab === 'CHAOS'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {chaosLocked ? (
            <Lock className="h-3 w-3" />
          ) : (
            <ShieldAlert className="h-3 w-3" />
          )}
          Chaos
          {chaosLocked ? (
            <span className="rounded bg-slate-100 px-1 font-mono text-[9px] text-slate-500">
              M7+
            </span>
          ) : (
            anyChaosActive &&
            activeTab !== 'CHAOS' && (
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            )
          )}
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('INSPECTOR')}
          className={`inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors ${
            activeTab === 'INSPECTOR'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Box className="h-3 w-3" />
          Inspect
          {selectedEntity && (
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
          )}
        </button>
      </div>

      {activeTab === 'OPERATIONS' && (
        <>
          {/* Order Pipeline & Intake */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                <Layers className="h-3.5 w-3.5 text-blue-600" />
                Order Pipeline
                <InfoTooltip
                  title={TOOLTIPS.ops.orderPipeline.title}
                  description={TOOLTIPS.ops.orderPipeline.description}
                />
              </div>
              <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                {chaos.flashSaleActive
                  ? `${orderRatePerMin * 3} ord/min (3x)`
                  : `${orderRatePerMin} ord/min`}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-lg border border-slate-100 bg-slate-50 px-1.5 py-2">
                <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {metrics.ordersQueued}
                </div>
                <div className="text-[10px] font-medium text-slate-500">
                  Queued
                </div>
              </div>
              <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-1.5 py-2">
                <div className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                  {metrics.ordersPicking}
                </div>
                <div className="text-[10px] font-medium text-blue-600">
                  Picking
                </div>
              </div>
              <div className="rounded-lg border border-amber-100 bg-amber-50/60 px-1.5 py-2">
                <div className="font-mono text-sm font-semibold text-amber-700 tabular-nums">
                  {metrics.ordersPacking}
                </div>
                <div className="text-[10px] font-medium text-amber-600">
                  Packing
                </div>
              </div>
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-1.5 py-2">
                <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                  {metrics.ordersShipped}
                </div>
                <div className="text-[10px] font-medium text-emerald-600">
                  Shipped
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>Base Arrival Rate</span>
                <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                  {missionRules?.orderRateLocked ? (
                    <>
                      <Lock className="h-3 w-3 text-slate-400" />
                      Fixed by Rules
                    </>
                  ) : (
                    '6–40 / min'
                  )}
                </span>
              </div>
              <input
                type="range"
                min={missionRules ? missionRules.minOrderRate : 6}
                max={missionRules ? missionRules.maxOrderRate : 40}
                step={1}
                disabled={Boolean(missionRules?.orderRateLocked)}
                value={orderRatePerMin}
                onChange={(e) => onChangeOrderRate(Number(e.target.value))}
                className={`mt-1.5 h-1.5 w-full appearance-none rounded-lg bg-slate-200 accent-blue-600 ${
                  missionRules?.orderRateLocked
                    ? 'cursor-not-allowed opacity-50'
                    : 'cursor-pointer'
                }`}
              />
            </div>
          </div>

          {/* WMS Operational Levers */}
          <div className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              WMS Operational Levers
            </div>

            {/* Picking Strategy */}
            <div
              ref={batchPickingRef}
              data-practice="picking-strategy"
              className={
                highlightBatchPicking && wms.pickingStrategy !== 'BATCH'
                  ? 'rounded-lg border border-blue-500 bg-blue-50/50 p-2 ring-2 ring-blue-400/60 transition-all'
                  : 'transition-all'
              }
            >
              {highlightBatchPicking && wms.pickingStrategy !== 'BATCH' && (
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="inline-flex animate-bounce items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-xs">
                    Click &quot;Batch&quot; ↓
                  </span>
                  <span className="text-[10px] font-semibold text-blue-700">
                    Practice Step 6
                  </span>
                </div>
              )}
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  Picking Strategy
                  <InfoTooltip
                    title={TOOLTIPS.ops.pickingStrategy.title}
                    description={TOOLTIPS.ops.pickingStrategy.description}
                  />
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {wms.pickingStrategy}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {pickingOptions.map((opt) => {
                  const unlocked =
                    !missionRules ||
                    missionRules.allowedPicking.includes(opt.id);
                  const unlockTag = PICKING_UNLOCK[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? opt.label
                          : `Unlocks in Mission ${unlockTag ?? ''}`
                      }
                      onClick={() => onChangePickingStrategy(opt.id)}
                      className={`inline-flex items-center justify-center gap-0.5 rounded-md py-1 text-[11px] font-medium transition-colors ${
                        !unlocked
                          ? 'cursor-not-allowed text-slate-400 opacity-55'
                          : highlightBatchPicking &&
                              opt.id === 'BATCH' &&
                              wms.pickingStrategy !== 'BATCH'
                            ? 'animate-pulse bg-blue-600 text-white ring-2 ring-blue-400 ring-offset-1 hover:bg-blue-700'
                            : wms.pickingStrategy === opt.id
                              ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                              : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {!unlocked && <Lock className="h-2.5 w-2.5 shrink-0" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {PICKING_DESCRIPTIONS[wms.pickingStrategy]}
              </p>

              {wms.pickingStrategy === 'WAVE' && (
                <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50/70 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 font-medium text-blue-800">
                      <Waves className="h-3.5 w-3.5" />
                      Wave Buffer: {waveBufferCount} orders
                    </span>
                    <span className="font-mono font-semibold text-blue-700 tabular-nums">
                      {Math.max(0, wms.waveCountdownSec).toFixed(0)}s
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                    <div
                      className="h-full bg-blue-600 transition-all duration-150"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            ((wms.waveIntervalSec - wms.waveCountdownSec) /
                              wms.waveIntervalSec) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onReleaseWave}
                    className="mt-2 w-full rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                  >
                    Release Wave Now
                  </button>
                </div>
              )}
            </div>

            {/* Allocation Rule */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  Inventory Allocation
                  <InfoTooltip
                    title={TOOLTIPS.ops.allocationStrategy.title}
                    description={TOOLTIPS.ops.allocationStrategy.description}
                  />
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {wms.allocationStrategy}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {allocationOptions.map((opt) => {
                  const unlocked =
                    !missionRules ||
                    missionRules.allowedAllocation.includes(opt.id);
                  const unlockTag = ALLOCATION_UNLOCK[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? opt.label
                          : `Unlocks in Mission ${unlockTag ?? ''}`
                      }
                      onClick={() => onChangeAllocationStrategy(opt.id)}
                      className={`inline-flex items-center justify-center gap-0.5 rounded-md py-1 text-[11px] font-medium transition-colors ${
                        !unlocked
                          ? 'cursor-not-allowed text-slate-400 opacity-55'
                          : wms.allocationStrategy === opt.id
                            ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {!unlocked && <Lock className="h-2.5 w-2.5 shrink-0" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {ALLOCATION_DESCRIPTIONS[wms.allocationStrategy]}
              </p>
            </div>

            {/* Routing Algorithm */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  Routing Engine
                  <InfoTooltip
                    title={TOOLTIPS.ops.routingAlgorithm.title}
                    description={TOOLTIPS.ops.routingAlgorithm.description}
                  />
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {routingOptions.map((opt) => {
                  const unlocked =
                    !missionRules ||
                    missionRules.allowedRouting.includes(opt.id);
                  const unlockTag = ROUTING_UNLOCK[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? opt.label
                          : `Unlocks in Mission ${unlockTag ?? ''}`
                      }
                      onClick={() => onChangeRoutingAlgorithm(opt.id)}
                      className={`inline-flex items-center justify-center gap-0.5 rounded-md py-1 text-[11px] font-medium transition-colors ${
                        !unlocked
                          ? 'cursor-not-allowed text-slate-400 opacity-55'
                          : wms.routingAlgorithm === opt.id
                            ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {!unlocked && <Lock className="h-2.5 w-2.5 shrink-0" />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {ROUTING_DESCRIPTIONS[wms.routingAlgorithm]}
              </p>
            </div>
          </div>

          {/* ABC Slotting Optimizer */}
          <div
            ref={reslotCardRef}
            data-practice="reslot-card"
            className={`rounded-xl border p-2.5 shadow-2xs transition-all ${
              highlightReslot && !isReslotted
                ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-400/60'
                : 'border-slate-200 bg-white'
            }`}
          >
            {highlightReslot && !isReslotted && (
              <div className="mb-1.5 flex items-center justify-between">
                <span className="inline-flex animate-bounce items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-xs">
                  Click Here ↓
                </span>
                <span className="text-[10px] font-semibold text-blue-700">
                  Practice Step 5
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-700">
                ABC Slotting Optimizer
                <InfoTooltip
                  title={TOOLTIPS.ops.abcOptimizer.title}
                  description={TOOLTIPS.ops.abcOptimizer.description}
                />
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  isReslotted
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {isReslotted ? 'Optimized' : 'Drifted'}
              </span>
            </div>

            <p className="mt-1 text-[11px] text-slate-500">
              Relocates high-velocity Class A SKUs closest to Pack Stations.
            </p>

            {reslotReport && (
              <div className="mt-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-[11px] text-emerald-900">
                <div className="flex items-center justify-between font-semibold">
                  <span>Moved {reslotReport.movedBins} bins</span>
                  <span className="font-mono text-emerald-700">
                    -{reslotReport.estimatedSavingsPct}% est. travel
                  </span>
                </div>
                <div className="mt-1 font-mono text-[10px] text-emerald-700">
                  Weighted dist: {reslotReport.beforeAvgDistM}m →{' '}
                  {reslotReport.afterAvgDistM}m
                </div>
              </div>
            )}

            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                disabled={reslotDisabled}
                onClick={onAutoReslot}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
                  reslotDisabled
                    ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                    : highlightReslot && !isReslotted
                      ? 'animate-pulse bg-blue-600 text-white ring-2 ring-blue-400 ring-offset-2 hover:bg-blue-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {reslotCap !== null
                  ? reslotRemaining! > 0
                    ? `Auto-Reslot (ABC) · ${reslotRemaining}/${reslotCap}`
                    : `Reslot Limit (${reslotsUsed}/${reslotCap})`
                  : highlightReslot && !isReslotted
                    ? 'Auto-Reslot (ABC) · Click!'
                    : 'Auto-Reslot (ABC)'}
              </button>

              {isReslotted && !isCampaignMode && (
                <button
                  type="button"
                  onClick={onSimulateDrift}
                  title="Restore mixed slotting drift"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Drift
                </button>
              )}
            </div>
          </div>

          {/* Inbound Supply & Outbound Fleet + Optional Sandbox Layout Selector */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-700">
                <Truck className="h-3.5 w-3.5 text-indigo-600" />
                Truck Yard & Receiving
                <InfoTooltip
                  title={TOOLTIPS.ops.dispatchTruck.title}
                  description={TOOLTIPS.ops.dispatchTruck.description}
                />
              </span>
              {metrics.lowStockBins > 0 && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700">
                  {metrics.lowStockBins} low bins
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 py-1.5">
                <div className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                  {metrics.inboundTrucksReceived}
                </div>
                <div className="text-[10px] font-medium text-indigo-600">
                  Supply Recv
                </div>
              </div>
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 py-1.5">
                <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                  {metrics.outboundTrucksDispatched}
                </div>
                <div className="text-[10px] font-medium text-emerald-600">
                  Outbound Sent
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={supplyDisabled}
              onClick={onDispatchSupplyTruck}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                supplyDisabled
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              {supplyLocked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Truck className="h-3.5 w-3.5" />
              )}
              {supplyLocked
                ? 'Inbound Dispatch (Unlocks M2)'
                : supplyCap !== null
                  ? supplyRemaining! > 0
                    ? `Dispatch Supply Truck (${supplyRemaining}/${supplyCap} left)`
                    : `Dispatch Limit Reached (${supplyDispatchesUsed}/${supplyCap})`
                  : 'Dispatch Inbound Supply Truck'}
            </button>

            {!isCampaignMode && onChangeLayout && (
              <div className="border-t border-slate-100 pt-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    Floorplan Layout
                    <InfoTooltip
                      title={TOOLTIPS.ops.layoutSelector.title}
                      description={TOOLTIPS.ops.layoutSelector.description}
                    />
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {LAYOUT_META[layoutId].binsHint}
                  </span>
                </div>
                <select
                  value={layoutId}
                  onChange={(e) => onChangeLayout(e.target.value as LayoutId)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  {Object.values(LAYOUT_META).map((meta) => (
                    <option key={meta.id} value={meta.id}>
                      {meta.name} ({meta.binsHint})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'CHAOS' && (
        <>
          {activeScenario === 'CHAOS_DRILL' && allResilienceOff && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <div className="font-semibold">
                Chaos Drill Active — Guardrails Disabled
              </div>
              <p className="mt-0.5 text-[11px] text-amber-800">
                Chaos faults active with resilience disabled — enable guardrails
                below to observe self-healing.
              </p>
            </div>
          )}

          {/* Resilience Guardrails */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Resilience Guardrails
              </div>
              {(!missionRules || missionRules.allowedGuardrails.length >= 2) && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetAllResilience(true)}
                    className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    All On
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAllResilience(false)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    All Off
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-slate-800">
                    Dynamic Congestion Re-routing
                    {!isGuardrailAllowed('dynamicRerouting') && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1 py-0.2 font-mono text-[9px] text-slate-500">
                        <Lock className="h-2.5 w-2.5" />
                        M8+
                      </span>
                    )}
                    <InfoTooltip
                      title={TOOLTIPS.chaos.dynamicRerouting.title}
                      description={TOOLTIPS.chaos.dynamicRerouting.description}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Auto-reroutes workers around blocked aisles
                  </div>
                </div>
                <ToggleSwitch
                  checked={resilience.dynamicRerouting}
                  disabled={!isGuardrailAllowed('dynamicRerouting')}
                  onChange={() => onToggleResilience('dynamicRerouting')}
                  label="Dynamic Congestion Re-routing"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-slate-800">
                    Idempotent Retry + DLQ
                    {!isGuardrailAllowed('idempotentRetryDlq') && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1 py-0.2 font-mono text-[9px] text-slate-500">
                        <Lock className="h-2.5 w-2.5" />
                        M8+
                      </span>
                    )}
                    <InfoTooltip
                      title={TOOLTIPS.chaos.idempotentRetryDlq.title}
                      description={TOOLTIPS.chaos.idempotentRetryDlq.description}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Reallocates Ghost Stock & dampens API lag
                  </div>
                </div>
                <ToggleSwitch
                  checked={resilience.idempotentRetryDlq}
                  disabled={!isGuardrailAllowed('idempotentRetryDlq')}
                  onChange={() => onToggleResilience('idempotentRetryDlq')}
                  label="Idempotent Retry and DLQ"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-slate-800">
                    Wave Backpressure
                    {!isGuardrailAllowed('waveBackpressure') && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1 py-0.2 font-mono text-[9px] text-slate-500">
                        <Lock className="h-2.5 w-2.5" />
                        M7+
                      </span>
                    )}
                    <InfoTooltip
                      title={TOOLTIPS.chaos.waveBackpressure.title}
                      description={TOOLTIPS.chaos.waveBackpressure.description}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Throttles surges when floor WIP ≥ 14
                  </div>
                </div>
                <ToggleSwitch
                  checked={resilience.waveBackpressure}
                  disabled={!isGuardrailAllowed('waveBackpressure')}
                  onChange={() => onToggleResilience('waveBackpressure')}
                  label="Wave Backpressure"
                />
              </div>
            </div>
          </div>

          {/* 5 Fault Injectors (Sandbox) OR Mission Incident Monitor (Campaign) */}
          {missionRules && !missionRules.allowManualFaultInjection ? (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                  Fault Injection Locked
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  Mission Rules
                </span>
              </div>

              <p className="text-[11px] text-slate-500">
                Incidents trigger automatically per mission script. Switch to
                Free Sandbox to inject manual Chaos faults.
              </p>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div
                  className={`rounded-md border px-2 py-1.5 ${
                    chaos.flashSaleActive
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-slate-100 bg-slate-50 text-slate-500'
                  }`}
                >
                  Surge: {chaos.flashSaleActive ? '3x ACTIVE' : '1x Normal'}
                </div>
                <div
                  className={`rounded-md border px-2 py-1.5 ${
                    chaos.blockedCells.length > 0
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-slate-100 bg-slate-50 text-slate-500'
                  }`}
                >
                  Hazards: {chaos.blockedCells.length} active
                </div>
                <div
                  className={`rounded-md border px-2 py-1.5 ${
                    chaos.scannerLatencyMs > 0
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-slate-100 bg-slate-50 text-slate-500'
                  }`}
                >
                  API Lag:{' '}
                  {chaos.scannerLatencyMs > 0
                    ? `+${chaos.scannerLatencyMs}ms`
                    : '0ms'}
                </div>
                <div
                  className={`rounded-md border px-2 py-1.5 ${
                    chaos.ghostStockRate > 0
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-slate-100 bg-slate-50 text-slate-500'
                  }`}
                >
                  Ghost Stock: {Math.round(chaos.ghostStockRate * 100)}%
                </div>
              </div>

              {missionRules.allowClearDockDelay && dock1Delayed ? (
                <button
                  type="button"
                  onClick={() => onToggleDockDelay('DOCK-1')}
                  className="flex w-full items-center justify-between rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" />
                    Clear DOCK-1 Express Carrier Hold
                  </span>
                  <span className="font-mono text-[11px]">CLEAR</span>
                </button>
              ) : (
                <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" />
                    DOCK-1 Express Carrier
                  </span>
                  <span className="font-mono">
                    {dock1Delayed ? 'DELAYED' : 'Normal'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Fault Injectors (Chaos Mode)
              </div>

              {/* 1. Aisle Blockage */}
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                    <Ban className="h-3.5 w-3.5 text-rose-600" />
                    Aisle Blockage
                    <InfoTooltip
                      title={TOOLTIPS.chaos.aisleBlockage.title}
                      description={TOOLTIPS.chaos.aisleBlockage.description}
                    />
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {chaos.blockedCells.length} active
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleBlockAisleMode}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      blockAisleMode
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {blockAisleMode ? 'Click Map ON' : 'Block Mode'}
                  </button>
                  <button
                    type="button"
                    onClick={onDropRandomHazard}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    + Hazard
                  </button>
                  <button
                    type="button"
                    onClick={onClearAllHazards}
                    disabled={chaos.blockedCells.length === 0}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  >
                    Clear ({chaos.blockedCells.length})
                  </button>
                </div>
              </div>

              {/* 2. Ghost Stock / Short-Pick */}
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                    <AlertOctagon className="h-3.5 w-3.5 text-rose-600" />
                    Ghost Stock / Short-Pick
                    <InfoTooltip
                      title={TOOLTIPS.chaos.ghostStock.title}
                      description={TOOLTIPS.chaos.ghostStock.description}
                    />
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Math.round(chaos.ghostStockRate * 100)}%
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleGhostStock}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      chaos.ghostStockRate > 0
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {chaos.ghostStockRate > 0 ? '25% Rate ON' : 'Enable 25%'}
                  </button>
                  <button
                    type="button"
                    onClick={onTriggerGhostStockNow}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Trigger Now
                  </button>
                </div>
              </div>

              {/* 3, 4, 5 compact toggles */}
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleScannerLatency}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    chaos.scannerLatencyMs > 0
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Wifi className="h-3.5 w-3.5" />
                    Scanner / WMS API Latency
                    <InfoTooltip
                      title={TOOLTIPS.chaos.scannerLatency.title}
                      description={TOOLTIPS.chaos.scannerLatency.description}
                    />
                  </span>
                  <span className="font-mono text-[11px]">
                    {chaos.scannerLatencyMs > 0
                      ? `+${chaos.scannerLatencyMs}ms`
                      : '0ms'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleDockDelay('DOCK-1')}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    dock1Delayed
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" />
                    DOCK-1 Express Carrier Delay
                    <InfoTooltip
                      title={TOOLTIPS.chaos.dockDelay.title}
                      description={TOOLTIPS.chaos.dockDelay.description}
                    />
                  </span>
                  <span className="font-mono text-[11px]">
                    {dock1Delayed ? 'DELAYED' : 'Normal'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFlashSale}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    chaos.flashSaleActive
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5" />
                    Flash Sale 3x Order Surge
                    <InfoTooltip
                      title={TOOLTIPS.chaos.flashSale.title}
                      description={TOOLTIPS.chaos.flashSale.description}
                    />
                  </span>
                  <span className="font-mono text-[11px]">
                    {chaos.flashSaleActive ? '3x ON' : '1x'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Dead-Letter Queue (DLQ) Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-700">
                Dead-Letter Queue (DLQ)
                <InfoTooltip
                  title={TOOLTIPS.chaos.dlq.title}
                  description={TOOLTIPS.chaos.dlq.description}
                />
              </span>
              <button
                type="button"
                onClick={onRetryDlq}
                disabled={metrics.dlqPending === 0 || retryDlqLocked}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"
              >
                {retryDlqLocked ? (
                  <>
                    <Lock className="h-2.5 w-2.5" />
                    Unlocks M8
                  </>
                ) : (
                  'Retry Pending'
                )}
              </button>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg border border-rose-100 bg-rose-50/70 py-1.5">
                <div className="font-mono text-sm font-semibold text-rose-700 tabular-nums">
                  {metrics.dlqPending}
                </div>
                <div className="text-[10px] font-medium text-rose-600">
                  Pending
                </div>
              </div>
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 py-1.5">
                <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                  {metrics.dlqRecovered}
                </div>
                <div className="text-[10px] font-medium text-emerald-600">
                  Recovered
                </div>
              </div>
            </div>

            <div className="mt-2.5 space-y-1">
              {dlq.length === 0 ? (
                <div className="py-2 text-center text-[11px] text-slate-400">
                  No DLQ exceptions recorded yet.
                </div>
              ) : (
                dlq.slice(0, 5).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-2 py-1 font-mono text-[10px]"
                  >
                    <span className="truncate text-slate-700">
                      {entry.orderId} · {entry.binCode}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.2 font-semibold ${
                        entry.status === 'PENDING'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'INSPECTOR' && (
        <div className="flex flex-1 flex-col gap-3">
          {selectedBin ? (
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onSelectEntity(null)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Fleet Roster
                </button>
                <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
                  RACK BIN
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <h2 className="font-mono text-base font-semibold text-slate-900">
                  {selectedBin.bin.code}
                </h2>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                  {selectedBin.bin.zone.replace('ZONE_', 'Zone ')} · Class{' '}
                  {selectedBin.sku.abcClass}
                </span>
              </div>

              <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                <div className="text-xs font-semibold text-slate-800">
                  {selectedBin.sku.name}
                </div>
                <div className="mt-0.5 flex items-center justify-between font-mono text-[11px] text-slate-500">
                  <span>{selectedBin.sku.sku}</span>
                  <span>{selectedBin.sku.category}</span>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-600">
                    Bin Occupancy
                  </span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    {selectedBin.bin.totalQty} / {selectedBin.bin.capacity} units
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (selectedBin.bin.totalQty /
                            selectedBin.bin.capacity) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <span>Inventory Lots</span>
                  <span className="font-mono text-[10px] text-blue-600">
                    Rule: {wms.allocationStrategy}
                  </span>
                </div>
                <div className="overflow-hidden rounded-lg border border-slate-200">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                      <tr>
                        <th className="px-2 py-1.5">Lot</th>
                        <th className="px-2 py-1.5">Qty</th>
                        <th className="px-2 py-1.5">Expiry</th>
                        <th className="px-2 py-1.5">Rcvd</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {[...selectedBin.bin.lots]
                        .sort((a, b) =>
                          wms.allocationStrategy === 'FEFO'
                            ? a.expiryDay - b.expiryDay
                            : a.receivedTick - b.receivedTick
                        )
                        .map((lot, idx) => (
                          <tr
                            key={lot.lotId}
                            className={idx === 0 ? 'bg-blue-50/50' : 'bg-white'}
                          >
                            <td className="px-2 py-1.5 font-medium text-slate-800">
                              {lot.lotId}
                              {idx === 0 && (
                                <span className="ml-1 rounded bg-blue-100 px-1 text-[9px] text-blue-700">
                                  NEXT
                                </span>
                              )}
                            </td>
                            <td className="px-2 py-1.5 tabular-nums text-slate-700">
                              {lot.quantity}
                            </td>
                            <td className="px-2 py-1.5 tabular-nums text-slate-600">
                              D+{lot.expiryDay}
                            </td>
                            <td className="px-2 py-1.5 tabular-nums text-slate-500">
                              t{lot.receivedTick}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : selectedWorker ? (
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onSelectEntity(null)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Fleet Roster
                </button>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${stateBadgeStyle(selectedWorker.state)}`}
                >
                  {shortStateLabel(selectedWorker.state)}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-white ${
                    selectedWorker.kind === 'AMR'
                      ? 'bg-teal-600'
                      : selectedWorker.kind === 'PALLET_JACK'
                        ? 'bg-indigo-600'
                        : selectedWorker.kind === 'FORKLIFT'
                          ? 'bg-amber-600'
                          : selectedWorker.kind === 'DOCK_LOADER'
                            ? 'bg-emerald-600'
                            : 'bg-blue-600'
                  }`}
                >
                  {selectedWorker.kind === 'AMR' ? (
                    <Bot className="h-5 w-5" />
                  ) : selectedWorker.kind === 'PALLET_JACK' ||
                    selectedWorker.kind === 'FORKLIFT' ||
                    selectedWorker.kind === 'DOCK_LOADER' ? (
                    <Truck className="h-5 w-5" />
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {selectedWorker.label}
                  </h2>
                  <div className="font-mono text-[11px] text-slate-500">
                    {selectedWorker.kind === 'PALLET_JACK'
                      ? 'Receiving · EPJ'
                      : selectedWorker.kind === 'FORKLIFT'
                        ? 'Putaway · Reach Truck'
                        : selectedWorker.kind === 'DOCK_LOADER'
                          ? 'Outbound · Dock Loader'
                          : `${selectedWorker.kind} · ${selectedWorker.assignedZone.replace('ZONE_', 'Zone ')}`}{' '}
                    · {(selectedWorker.speedCellsPerSec * 2).toFixed(1)} m/s
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <div className="text-[10px] font-medium uppercase text-slate-500">
                    {selectedWorker.kind === 'PALLET_JACK' ||
                    selectedWorker.kind === 'FORKLIFT'
                      ? 'Pallets Moved'
                      : selectedWorker.kind === 'DOCK_LOADER'
                        ? 'Loads Moved'
                        : 'Units Picked'}
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {selectedWorker.kind === 'PALLET_JACK' ||
                    selectedWorker.kind === 'FORKLIFT' ||
                    selectedWorker.kind === 'DOCK_LOADER'
                      ? (selectedWorker.palletsMoved ?? 0)
                      : selectedWorker.unitsPicked}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <div className="text-[10px] font-medium uppercase text-slate-500">
                    Total Travel
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {(selectedWorker.totalDistanceCells * 2).toFixed(0)}m
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Active Orders
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selectedWorker.activeOrderIds.length > 0 ? (
                    selectedWorker.activeOrderIds.map((oid) => (
                      <span
                        key={oid}
                        className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700"
                      >
                        {oid}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">
                      No active orders
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Upcoming Pick Stops ({selectedWorker.pickQueue.length})
                </div>
                <div className="mt-1.5 max-h-48 space-y-1 overflow-y-auto">
                  {selectedWorker.pickQueue.length > 0 ? (
                    selectedWorker.pickQueue.map((stop, idx) => (
                      <div
                        key={`${stop.orderId}-${stop.binId}-${idx}`}
                        className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        <span className="font-medium text-slate-800">
                          {stop.sku}
                        </span>
                        <span className="text-slate-500">
                          ×{stop.qty} · {stop.orderId}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-400">
                      Pick queue empty
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Active Fleet Roster
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  Click to inspect
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5">
                {workers.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectEntity({ kind: 'WORKER', id: w.id })}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2 text-xs transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                  >
                    <div className="flex items-center gap-2">
                      {w.kind === 'AMR' ? (
                        <Bot className="h-3.5 w-3.5 text-teal-600" />
                      ) : w.kind === 'PALLET_JACK' ? (
                        <Truck className="h-3.5 w-3.5 text-indigo-600" />
                      ) : w.kind === 'FORKLIFT' ? (
                        <Truck className="h-3.5 w-3.5 text-amber-600" />
                      ) : w.kind === 'DOCK_LOADER' ? (
                        <Truck className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <User className="h-3.5 w-3.5 text-blue-600" />
                      )}
                      <span className="font-mono font-medium text-slate-800">
                        {w.id}
                      </span>
                      <span className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[9px] text-slate-600">
                        {w.kind === 'PALLET_JACK'
                          ? 'RCV'
                          : w.kind === 'FORKLIFT'
                            ? 'PUT'
                            : w.kind === 'DOCK_LOADER'
                              ? 'OUT'
                              : w.assignedZone.replace('ZONE_', 'Z')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {w.kind === 'PALLET_JACK' ||
                        w.kind === 'FORKLIFT' ||
                        w.kind === 'DOCK_LOADER'
                          ? `${w.palletsMoved ?? 0}p`
                          : `${w.unitsPicked}u`}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${stateBadgeStyle(w.state)}`}
                      >
                        {shortStateLabel(w.state)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
});
