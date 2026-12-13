import {
  BookOpen,
  Compass,
  Cpu,
  Flame,
  Home,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Warehouse,
} from 'lucide-react';
import { TOOLTIPS } from '../data/helpContent';
import { SCENARIOS } from '../engine/scenarios';
import type { ScenarioId } from '../engine/types';
import { InfoTooltip } from './InfoTooltip';

export type SimSpeed = 1 | 2 | 5;

interface TopBarProps {
  isPlaying: boolean;
  speed: SimSpeed;
  simSeconds: number;
  isCampaignMode: boolean;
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
}

function formatShiftTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TopBar({
  isPlaying,
  speed,
  simSeconds,
  isCampaignMode,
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
}: TopBarProps) {
  const speeds: SimSpeed[] = [1, 2, 5];

  return (
    <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 py-2.5 shadow-2xs sm:px-6">
      {/* Brand + Home Nav */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Homepage"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
          <Warehouse className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
              Oscorp Logistics
            </h1>
            <span
              className={`hidden rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${
                isCampaignMode
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {isCampaignMode ? 'Campaign Mode' : 'Free Sandbox'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPlaying ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isPlaying ? 'LIVE' : 'PAUSED'} · E-Commerce Fulfillment
            </span>
          </div>
        </div>
      </div>

      {/* Mode-dependent Center Bar: Scenarios in Sandbox OR Quick Switch in Campaign */}
      {isCampaignMode ? (
        <div
          data-tour="scenarios"
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600"
        >
          <span>Playing Guided Campaign</span>
          {onSwitchToSandbox && (
            <button
              type="button"
              onClick={onSwitchToSandbox}
              className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-blue-600 ring-1 ring-slate-200 hover:bg-blue-50"
            >
              Switch to Sandbox
            </button>
          )}
        </div>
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

      {/* Playback & Guide / Architecture Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Shift
          </span>
          <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {formatShiftTimer(simSeconds)}
          </span>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {speeds.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              className={`rounded-md px-2 py-1 font-mono text-xs font-medium transition-colors ${
                speed === s
                  ? 'bg-white text-blue-600 shadow-2xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors ${
              isPlaying
                ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Resume</span>
              </>
            )}
          </button>

          {!isCampaignMode && (
            <button
              type="button"
              onClick={onReset}
              title="Reset Simulation"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Reset</span>
            </button>
          )}
        </div>

        <div data-tour="help-actions" className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 shadow-2xs transition-colors hover:bg-blue-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Ops Guide</span>
          </button>

          <button
            type="button"
            onClick={onStartTour}
            title="Replay Interactive Tour"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <Compass className="h-3.5 w-3.5 text-blue-600" />
            <span className="hidden md:inline">Tour</span>
          </button>

          <button
            type="button"
            onClick={onOpenArchitecture}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-slate-800"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span className="hidden md:inline">System Design</span>
          </button>
        </div>
      </div>
    </header>
  );
}
