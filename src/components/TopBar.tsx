import { memo } from 'react';
import {
  BookOpen,
  Bot,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Flame,
  GitCompareArrows,
  Hand,
  Home,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
  Warehouse,
} from 'lucide-react';
import { TOOLTIPS } from '../data/helpContent';
import { SCENARIOS } from '../engine/scenarios';
import type { SandboxOperationMode, ScenarioId } from '../engine/types';
import { InfoTooltip } from './InfoTooltip';

export type SimSpeed = 1 | 2 | 5;

interface TopBarProps {
  isPlaying: boolean;
  speed: SimSpeed;
  simSeconds: number;
  isCampaignMode: boolean;
  isPracticeMode?: boolean;
  activeScenario: ScenarioId;
  onGoHome: () => void;
  onSelectScenario: (id: ScenarioId) => void;
  onSwitchToSandbox?: () => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: SimSpeed) => void;
  onOpenGuide: () => void;
  onStartTour: () => void;
  onOpenArchitecture: () => void;
  topHudOpen?: boolean;
  onToggleTopHud?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  sandboxMode?: SandboxOperationMode;
  onChangeSandboxMode?: (mode: SandboxOperationMode) => void;
  onOpenCompareMode?: () => void;
}

function formatShiftTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TopBar = memo(function TopBar({
  isPlaying,
  speed,
  simSeconds,
  isCampaignMode,
  isPracticeMode = false,
  activeScenario,
  onGoHome,
  onSelectScenario,
  onSwitchToSandbox,
  onTogglePlay,
  onReset,
  onChangeSpeed,
  onOpenGuide,
  onStartTour,
  onOpenArchitecture,
  topHudOpen = true,
  onToggleTopHud,
  soundEnabled = false,
  onToggleSound,
  sandboxMode = 'AUTOPILOT',
  onChangeSandboxMode,
  onOpenCompareMode,
}: TopBarProps) {
  const speeds: SimSpeed[] = [1, 2, 5];

  return (
    <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5 shadow-2xs sm:px-4">
      {/* Brand + Home Nav */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Homepage"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
          <Warehouse className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-xs font-semibold tracking-tight text-slate-900 sm:text-sm">
              Oscorp Logistics
            </h1>
            <span
              className={`hidden rounded-full border px-1.5 py-0.2 text-[10px] font-medium sm:inline-flex ${
                isPracticeMode
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : isCampaignMode
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {isPracticeMode
                ? 'Guided Practice'
                : isCampaignMode
                  ? 'Campaign'
                  : 'Sandbox'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPlaying ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isPlaying ? 'LIVE' : 'PAUSED'} · Fulfillment Twin
            </span>
          </div>
        </div>
      </div>

      {/* Mode-dependent Center Bar: Scenarios in Sandbox OR Quick Switch in Campaign/Practice */}
      {isCampaignMode || isPracticeMode ? (
        onSwitchToSandbox ? (
          <div data-tour="scenarios">
            <button
              type="button"
              onClick={onSwitchToSandbox}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-blue-600 transition-colors hover:border-blue-300 hover:bg-blue-50"
            >
              Switch to Sandbox
            </button>
          </div>
        ) : null
      ) : (
        <div
          data-tour="scenarios"
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
        >
          {SCENARIOS.map((sc) => {
            const isActive = activeScenario === sc.id;
            const activeClass =
              sc.id === 'CHAOS_DRILL'
                ? 'bg-rose-600 text-white shadow-2xs'
                : sc.id === 'BLACK_FRIDAY'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200';
            const tip = TOOLTIPS.scenarios[sc.id];

            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  isActive ? activeClass : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sc.id === 'BLACK_FRIDAY' && <Flame className="h-3.5 w-3.5" />}
                {sc.id === 'CHAOS_DRILL' && (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                <span>{sc.shortLabel}</span>
                <InfoTooltip
                  title={tip.title}
                  description={tip.description}
                  className={
                    isActive && sc.id !== 'BASELINE'
                      ? 'text-white/80 hover:text-white'
                      : undefined
                  }
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Sandbox Mode Switch (Autopilot vs Manual) + Dual Comparison Launch */}
      {!isCampaignMode && !isPracticeMode && (
        <div className="flex items-center gap-1.5">
          {onChangeSandboxMode && (
            <div
              className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              role="group"
              aria-label="Sandbox Operation Mode"
            >
              <button
                type="button"
                onClick={() => onChangeSandboxMode('AUTOPILOT')}
                title="Autopilot Mode: warehouse automatically unloads, restocks, fixes jams, and dispatches trucks while you test Ops & Chaos configs"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  sandboxMode === 'AUTOPILOT'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Bot className="h-3 w-3" />
                <span className="hidden sm:inline">Autopilot</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSandboxMode('MANUAL')}
                title="Manual Mode: interact directly with UNLOAD, RESTOCK, FIX, and DISPATCH popups on the floorplan"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  sandboxMode === 'MANUAL'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Hand className="h-3 w-3" />
                <span className="hidden sm:inline">Manual</span>
              </button>
            </div>
          )}

          {onOpenCompareMode && (
            <button
              type="button"
              onClick={onOpenCompareMode}
              title="Open side-by-side A vs B Dual Comparison Mode"
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 shadow-2xs transition-colors hover:bg-indigo-100"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Compare A vs B</span>
              <span className="lg:hidden">A/B</span>
            </button>
          )}
        </div>
      )}

      {/* Playback & Guide / Architecture Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Shift
          </span>
          <span className="font-mono text-[11px] font-semibold text-slate-800 tabular-nums">
            {formatShiftTimer(simSeconds)}
          </span>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {speeds.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              title={`Set speed ${s}x (Shortcut: ${s === 1 ? '1' : s === 2 ? '2' : '3'})`}
              className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                speed === s
                  ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onTogglePlay}
            title={
              isPlaying
                ? 'Pause simulation (Space)'
                : 'Resume simulation (Space)'
            }
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium shadow-2xs transition-colors ${
              isPlaying
                ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3 w-3" />
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                <span className="hidden sm:inline">Resume</span>
              </>
            )}
          </button>

          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              title={
                soundEnabled
                  ? 'Mute subtle sound cues'
                  : 'Enable subtle sound cues'
              }
              aria-label={
                soundEnabled
                  ? 'Mute subtle sound cues'
                  : 'Enable subtle sound cues'
              }
              className={`inline-flex items-center justify-center rounded-lg border p-1 shadow-2xs transition-colors ${
                soundEnabled
                  ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {!isCampaignMode && !isPracticeMode && (
            <button
              type="button"
              onClick={onReset}
              title="Reset Simulation"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden lg:inline">Reset</span>
            </button>
          )}
        </div>

        <div data-tour="help-actions" className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 shadow-2xs transition-colors hover:bg-blue-100"
          >
            <BookOpen className="h-3 w-3" />
            <span>Ops Guide</span>
          </button>

          <button
            type="button"
            onClick={onStartTour}
            title="Replay Interactive Tour"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <Compass className="h-3 w-3 text-blue-600" />
            <span className="hidden md:inline">Tour</span>
          </button>

          <button
            type="button"
            onClick={onOpenArchitecture}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-2xs transition-colors hover:bg-slate-800"
          >
            <Cpu className="h-3 w-3" />
            <span className="hidden md:inline">System Design</span>
          </button>

          {onToggleTopHud && (
            <button
              type="button"
              onClick={onToggleTopHud}
              title={
                topHudOpen
                  ? 'Collapse Top Telemetry HUD'
                  : 'Retrieve Top Telemetry HUD'
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium shadow-2xs transition-colors ${
                topHudOpen
                  ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {topHudOpen ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
              <span className="hidden xl:inline">Top HUD</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
});
