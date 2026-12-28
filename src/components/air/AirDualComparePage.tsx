import {
  CloudFog,
  Download,
  FastForward,
  Flame,
  GitCompareArrows,
  Home,
  Pause,
  Play,
  RotateCcw,
  ThermometerSnowflake,
  Trophy,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AIR_COMPARE_PRESETS,
  applySharedAirFault,
  createAirComparisonPair,
  evaluateAirComparisonVerdict,
  exportAirComparisonCsv,
  exportAirComparisonJson,
  fastForwardAirComparison,
  formatAirCompareLabel,
  stepAirComparisonPair,
  type AirComparePresetId,
  type AirComparisonVerdict,
} from '../../engine/air/comparison';
import { generateRandomSeed } from '../../engine/prng';
import type { AirSimulationState, AirVisualOverlays } from '../../engine/air/types';
import { AirCanvas } from './AirCanvas';

interface AirDualComparePageProps {
  onGoHome: () => void;
  onSwitchToSandbox: () => void;
}

const COMPARE_OVERLAYS: AirVisualOverlays = {
  gseLanes: true,
  coldChainHeatmap: true,
  securityStatus: true,
  flowVectors: false,
};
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

export function AirDualComparePage({
  onGoHome,
  onSwitchToSandbox,
}: AirDualComparePageProps) {
  const [presetId, setPresetId] = useState<AirComparePresetId>(
    AIR_COMPARE_PRESETS[0].id
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSeconds, setSimSeconds] = useState(0);

  const initialPreset = AIR_COMPARE_PRESETS[0];
  const initialPair = createAirComparisonPair(initialPreset);
  const simARef = useRef<AirSimulationState>(initialPair.a);
  const simBRef = useRef<AirSimulationState>(initialPair.b);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  const [verdict, setVerdict] = useState<AirComparisonVerdict>(() =>
    evaluateAirComparisonVerdict(simARef.current, simBRef.current)
  );

  const preset =
    AIR_COMPARE_PRESETS.find((p) => p.id === presetId) ?? AIR_COMPARE_PRESETS[0];

  const resetPair = useCallback(
    (nextPresetId: AirComparePresetId, seed = generateRandomSeed()) => {
      const p =
        AIR_COMPARE_PRESETS.find((x) => x.id === nextPresetId) ??
        AIR_COMPARE_PRESETS[0];
      const pair = createAirComparisonPair(p, seed);
      simARef.current = pair.a;
      simBRef.current = pair.b;
      setPresetId(p.id);
      setSimSeconds(0);
      setVerdict(evaluateAirComparisonVerdict(pair.a, pair.b));
    },
    []
  );

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let uiAcc = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (playingRef.current && !document.hidden) {
        stepAirComparisonPair(simARef.current, simBRef.current, dt);
        uiAcc += dt;
        if (uiAcc >= 0.45) {
          uiAcc = 0;
          setSimSeconds(simARef.current.simSeconds);
          setVerdict(evaluateAirComparisonVerdict(simARef.current, simBRef.current));
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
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
            Air Cargo Dual A vs. B Compare
          </h1>
          <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 tabular-nums">
            {Math.floor(simSeconds)}s
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={presetId}
            onChange={(e) => resetPair(e.target.value as AirComparePresetId)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            {AIR_COMPARE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={() => {
              fastForwardAirComparison(simARef.current, simBRef.current, 60);
              setSimSeconds(simARef.current.simSeconds);
              setVerdict(evaluateAirComparisonVerdict(simARef.current, simBRef.current));
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <FastForward className="h-3.5 w-3.5" />
            +60s
          </button>

          <button
            type="button"
            onClick={() => resetPair(presetId)}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
            title="Restart"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onSwitchToSandbox}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Sandbox
          </button>
        </div>
      </header>

      {/* Shared Fault Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-slate-500">Inject Shared Fault:</span>
          {(
            [
              ['FOG', 'Fog', CloudFog],
              ['LOADER', 'MDL Fault', Wrench],
              ['CHILLER', 'Chiller', ThermometerSnowflake],
              ['EDI', 'e-AWB', Flame],
              ['SURGE', '3× Wave', Flame],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                applySharedAirFault(simARef.current, simBRef.current, id);
                setVerdict(evaluateAirComparisonVerdict(simARef.current, simBRef.current));
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
            >
              <Icon className="h-3 w-3 text-rose-500" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                `air-compare-${presetId}.csv`,
                exportAirComparisonCsv(simARef.current, simBRef.current),
                'text/csv'
              )
            }
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3 w-3" />
            CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                `air-compare-${presetId}.json`,
                exportAirComparisonJson(preset, simARef.current, simBRef.current),
                'application/json'
              )
            }
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3 w-3" />
            JSON
          </button>
        </div>
      </div>

      {/* Dual Canvases */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-1.5 text-xs">
            <span className="font-bold text-slate-900">Terminal A</span>
            <span className="font-mono text-[10.5px] text-slate-500">
              {formatAirCompareLabel(preset.a)}
            </span>
          </div>
          <div className="min-h-0 flex-1">
            <AirCanvas
              simRef={simARef}
              overlays={COMPARE_OVERLAYS}
              selectedEntity={null}
              onSelectEntity={NOOP_SELECT}
              isPlaying={isPlaying}
              maxDpr={1.5}
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-indigo-200 bg-white">
          <div className="flex items-center justify-between border-b border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs">
            <span className="font-bold text-indigo-900">Terminal B</span>
            <span className="font-mono text-[10.5px] text-indigo-700">
              {formatAirCompareLabel(preset.b)}
            </span>
          </div>
          <div className="min-h-0 flex-1">
            <AirCanvas
              simRef={simBRef}
              overlays={COMPARE_OVERLAYS}
              selectedEntity={null}
              onSelectEntity={NOOP_SELECT}
              isPlaying={isPlaying}
              maxDpr={1.5}
            />
          </div>
        </div>
      </div>

      {/* 6-Perspective Verdict Strip */}
      <div className="border-t border-slate-200 bg-white px-4 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 font-bold text-slate-900">
            <Trophy className="h-4 w-4 text-amber-500" />
            {verdict.summary}
          </div>
          <div className="flex flex-wrap gap-2">
            {verdict.perspectives.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10.5px]"
              >
                <span className="font-semibold text-slate-600">{p.label}:</span>{' '}
                <span className="font-mono text-slate-900">{p.aValue}</span> vs{' '}
                <span className="font-mono text-indigo-700">{p.bValue}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
