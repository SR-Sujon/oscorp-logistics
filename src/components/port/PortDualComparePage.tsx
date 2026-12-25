import {
  Download,
  FastForward,
  Flame,
  GitCompareArrows,
  Home,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Trophy,
  Wind,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applySharedPortFault,
  createPortComparisonPair,
  evaluatePortComparisonVerdict,
  exportPortComparisonCsv,
  exportPortComparisonJson,
  fastForwardPortComparison,
  formatPortCompareLabel,
  PORT_COMPARE_PRESETS,
  stepPortComparisonPair,
  type PortComparePresetId,
  type PortComparisonVerdict,
} from '../../engine/port/comparison';
import { generateRandomSeed } from '../../engine/prng';
import type {
  PortSimulationState,
  PortVisualOverlays,
} from '../../engine/port/types';
import { PortCanvas } from './PortCanvas';

interface PortDualComparePageProps {
  onGoHome: () => void;
  onSwitchToSandbox: () => void;
}

const COMPARE_OVERLAYS: PortVisualOverlays = {
  stackHeatmap: false,
  rehandleRisk: true,
  itvTrails: true,
  reeferCustoms: true,
};
const COMPARE_INSETS = { top: 8, right: 8, bottom: 38, left: 8 };
const NOOP_SELECT = () => {};

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function PortDualComparePage({
  onGoHome,
  onSwitchToSandbox,
}: PortDualComparePageProps) {
  const [presetId, setPresetId] = useState<PortComparePresetId>(
    PORT_COMPARE_PRESETS[0].id
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSeconds, setSimSeconds] = useState(0);

  const initialPreset = PORT_COMPARE_PRESETS[0];
  const initialPair = createPortComparisonPair(initialPreset);
  const simARef = useRef<PortSimulationState>(initialPair.a);
  const simBRef = useRef<PortSimulationState>(initialPair.b);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  const [verdict, setVerdict] = useState<PortComparisonVerdict>(() =>
    evaluatePortComparisonVerdict(simARef.current, simBRef.current)
  );

  const activePreset =
    PORT_COMPARE_PRESETS.find((p) => p.id === presetId) ??
    PORT_COMPARE_PRESETS[0];

  const loadPreset = useCallback((id: PortComparePresetId) => {
    const preset =
      PORT_COMPARE_PRESETS.find((p) => p.id === id) ?? PORT_COMPARE_PRESETS[0];
    const pair = createPortComparisonPair(preset, generateRandomSeed());
    simARef.current = pair.a;
    simBRef.current = pair.b;
    setPresetId(id);
    setSimSeconds(0);
    setVerdict(evaluatePortComparisonVerdict(pair.a, pair.b));
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accUi = 0;
    let accStep = 0;
    const FIXED = 1 / 30;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      if (playingRef.current) {
        accStep += dt * 2; // smooth 2x benchmark speed
        let sub = 0;
        while (accStep >= FIXED && sub < 8) {
          stepPortComparisonPair(simARef.current, simBRef.current, FIXED, {
            skipMetrics: sub < 7 && accStep - FIXED >= FIXED,
          });
          accStep -= FIXED;
          sub += 1;
        }
        accUi += dt;
        if (accUi >= 0.4) {
          accUi = 0;
          setSimSeconds(simARef.current.simSeconds);
          setVerdict(
            evaluatePortComparisonVerdict(simARef.current, simBRef.current)
          );
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleFastForward = () => {
    fastForwardPortComparison(simARef.current, simBRef.current, 60);
    setSimSeconds(simARef.current.simSeconds);
    setVerdict(evaluatePortComparisonVerdict(simARef.current, simBRef.current));
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </button>
          <GitCompareArrows className="h-4 w-4 text-indigo-600" />
          <h1 className="text-sm font-bold text-slate-900">
            Port Terminal Dual Compare (A vs B)
          </h1>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-indigo-700 tabular-nums">
            {Math.floor(simSeconds / 60)}:{String(Math.floor(simSeconds % 60)).padStart(2, '0')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Run'}
          </button>
          <button
            type="button"
            onClick={handleFastForward}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <FastForward className="h-3.5 w-3.5" />
            +60s
          </button>
          <button
            type="button"
            onClick={() => loadPreset(presetId)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onSwitchToSandbox}
            className="rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
          >
            Single Sandbox
          </button>
        </div>
      </header>

      {/* Presets & Shared Chaos */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {PORT_COMPARE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadPreset(p.id)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                presetId === p.id
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase text-slate-400">
            Shared Fault:
          </span>
          {(
            [
              { id: 'WIND', label: 'Wind', icon: Wind },
              { id: 'CRANE', label: 'Crane', icon: Wrench },
              { id: 'EDI', label: 'EDI', icon: RefreshCw },
              { id: 'SURGE', label: '3× Surge', icon: Flame },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                applySharedPortFault(simARef.current, simBRef.current, id);
                setVerdict(
                  evaluatePortComparisonVerdict(simARef.current, simBRef.current)
                );
              }}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Twin Canvases */}
      <div className="grid flex-1 grid-cols-1 gap-2 overflow-hidden p-2 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-xl border border-blue-200 bg-white">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-3 py-1.5 text-xs">
            <span className="font-bold text-blue-900">
              TERMINAL A · {formatPortCompareLabel(activePreset.a)}
            </span>
            <span className="font-mono text-[11px] font-bold text-blue-700">
              {simARef.current.metrics.gmph} GMPH · {simARef.current.metrics.rehandleRatePct}% reh
            </span>
          </div>
          <div className="relative flex-1">
            <PortCanvas
              simRef={simARef}
              overlays={COMPARE_OVERLAYS}
              selectedEntity={null}
              onSelectEntity={NOOP_SELECT}
              safeInsets={COMPARE_INSETS}
              isPlaying={isPlaying}
              maxDpr={1.5}
            />
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-emerald-200 bg-white">
          <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/70 px-3 py-1.5 text-xs">
            <span className="font-bold text-emerald-900">
              TERMINAL B · {formatPortCompareLabel(activePreset.b)}
            </span>
            <span className="font-mono text-[11px] font-bold text-emerald-700">
              {simBRef.current.metrics.gmph} GMPH · {simBRef.current.metrics.rehandleRatePct}% reh
            </span>
          </div>
          <div className="relative flex-1">
            <PortCanvas
              simRef={simBRef}
              overlays={COMPARE_OVERLAYS}
              selectedEntity={null}
              onSelectEntity={NOOP_SELECT}
              safeInsets={COMPARE_INSETS}
              isPlaying={isPlaying}
              maxDpr={1.5}
            />
          </div>
        </div>
      </div>

      {/* Verdict Strip */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-2.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
            <Trophy className="h-4 w-4 text-amber-500" />
            {verdict.summary}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  'port-comparison.csv',
                  exportPortComparisonCsv(simARef.current, simBRef.current, verdict),
                  'text/csv'
                )
              }
              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Download className="h-3 w-3" /> CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  'port-comparison.json',
                  exportPortComparisonJson(simARef.current, simBRef.current, verdict),
                  'application/json'
                )
              }
              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Download className="h-3 w-3" /> JSON
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
          {verdict.perspectives.map((p) => (
            <div
              key={p.id}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10.5px]"
            >
              <div className="truncate font-semibold text-slate-600">{p.label}</div>
              <div className="mt-0.5 flex items-center justify-between font-mono text-[10px]">
                <span className={p.winner === 'A' ? 'font-bold text-blue-700' : 'text-slate-600'}>
                  A: {p.aValue}
                </span>
                <span className={p.winner === 'B' ? 'font-bold text-emerald-700' : 'text-slate-600'}>
                  B: {p.bValue}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
