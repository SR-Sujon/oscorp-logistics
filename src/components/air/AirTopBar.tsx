import { memo } from 'react';
import {
  Anchor,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  Hand,
  Home,
  Pause,
  Plane,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Warehouse,
} from 'lucide-react';
import { AIR_SCENARIOS } from '../../engine/air/scenarios';
import type { AirSandboxMode, AirScenarioId } from '../../engine/air/types';

export type AirSimSpeed = 1 | 2 | 5;

interface AirTopBarProps {
  isPlaying: boolean;
  speed: AirSimSpeed;
  simSeconds: number;
  isCampaignMode: boolean;
  activeScenario: AirScenarioId;
  sandboxMode: AirSandboxMode;
  topHudOpen: boolean;
  soundEnabled: boolean;
  onGoHome: () => void;
  onSwitchToPort: () => void;
  onSwitchToWarehouse: () => void;
  onSelectScenario: (id: AirScenarioId) => void;
  onChangeSandboxMode: (mode: AirSandboxMode) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: AirSimSpeed) => void;
  onOpenCompare: () => void;
  onOpenGuide: () => void;
  onToggleSound: () => void;
  onToggleTopHud: () => void;
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AirTopBar = memo(function AirTopBar({
  isPlaying,
  speed,
  simSeconds,
  isCampaignMode,
  activeScenario,
  sandboxMode,
  topHudOpen,
  soundEnabled,
  onGoHome,
  onSwitchToPort,
  onSwitchToWarehouse,
  onSelectScenario,
  onChangeSandboxMode,
  onTogglePlay,
  onReset,
  onChangeSpeed,
  onOpenCompare,
  onOpenGuide,
  onToggleSound,
  onToggleTopHud,
}: AirTopBarProps) {
  return (
    <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5 shadow-2xs sm:px-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
          <Plane className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xs font-semibold tracking-tight text-slate-900 sm:text-sm">
              Oscorp Air Cargo
            </h1>
            <span
              className={`hidden rounded-full border px-1.5 py-0.2 text-[10px] font-medium sm:inline-flex ${
                isCampaignMode
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {isCampaignMode ? 'Air Campaign' : 'CMS Sandbox'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onSwitchToPort}
          className="hidden items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2 py-1 text-[11px] font-medium text-cyan-800 hover:bg-cyan-100 lg:inline-flex"
          title="Switch to Container Port (TOS)"
        >
          <Anchor className="h-3 w-3" />
          Port
        </button>

        <button
          type="button"
          onClick={onSwitchToWarehouse}
          className="hidden items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100 lg:inline-flex"
          title="Switch to Warehouse Fulfillment (WMS)"
        >
          <Warehouse className="h-3 w-3" />
          Warehouse
        </button>
      </div>

      {/* Scenario & Mode controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        {!isCampaignMode && (
          <>
            <div className="hidden items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 xl:flex">
              {AIR_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScenario(sc.id)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    activeScenario === sc.id
                      ? 'bg-white text-indigo-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sc.name}
                </button>
              ))}
            </div>

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => onChangeSandboxMode('AUTOPILOT')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                  sandboxMode === 'AUTOPILOT'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Bot className="h-3 w-3" />
                Auto
              </button>
              <button
                type="button"
                onClick={() => onChangeSandboxMode('MANUAL')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                  sandboxMode === 'MANUAL'
                    ? 'bg-white text-amber-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Hand className="h-3 w-3" />
                Manual
              </button>
            </div>
          </>
        )}

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="rounded p-1 text-slate-700 hover:bg-white"
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded p-1 text-slate-600 hover:bg-white"
            title="Reset simulation (R)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[42px] text-center font-mono text-[11px] font-semibold text-slate-800 tabular-nums">
            {fmt(simSeconds)}
          </span>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
          {([1, 2, 5] as AirSimSpeed[]).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => onChangeSpeed(sp)}
              className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                speed === sp
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {sp}×
            </button>
          ))}
        </div>

        {!isCampaignMode && (
          <button
            type="button"
            onClick={onOpenCompare}
            className="hidden items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 sm:inline-flex"
            title="Compare Terminal A vs Terminal B"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare
          </button>
        )}

        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
        >
          <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden md:inline">Air Guide</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className={`relative rounded-lg border p-1.5 transition-colors ${
            soundEnabled
              ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
          title={soundEnabled ? 'Mute airport & UI audio' : 'Enable realistic airport audio'}
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          {soundEnabled && (
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTopHud}
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
          title={topHudOpen ? 'Collapse KPI strip' : 'Expand KPI strip'}
        >
          {topHudOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>
    </header>
  );
});
