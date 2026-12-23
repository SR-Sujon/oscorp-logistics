import {
  Award,
  Download,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  buildComparisonCsv,
  buildComparisonJson,
  type CompareConfig,
  type ComparisonVerdict,
  type SharedCompareEnvironment,
} from '../engine/comparison';

interface ComparisonAnalyticsPanelProps {
  verdict: ComparisonVerdict;
  env: SharedCompareEnvironment;
  configA: CompareConfig;
  configB: CompareConfig;
  simSeconds: number;
}

function triggerDownload(filename: string, content: string, mime: string) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ComparisonAnalyticsPanel({
  verdict,
  env,
  configA,
  configB,
  simSeconds,
}: ComparisonAnalyticsPanelProps) {
  const winnerBannerClass =
    verdict.overallWinner === 'A'
      ? 'border-blue-200 bg-blue-50/70 text-blue-950'
      : verdict.overallWinner === 'B'
        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
        : 'border-slate-200 bg-slate-50 text-slate-900';

  const handleExportCsv = () => {
    const csv = buildComparisonCsv(verdict, env, configA, configB, simSeconds);
    triggerDownload(
      `oscorp-ab-compare-seed${env.seed}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  const handleExportJson = () => {
    const json = buildComparisonJson(
      verdict,
      env,
      configA,
      configB,
      simSeconds
    );
    triggerDownload(
      `oscorp-ab-compare-seed${env.seed}.json`,
      json,
      'application/json;charset=utf-8'
    );
  };

  return (
    <section
      aria-label="A vs B Multi-Perspective Verdict"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      {/* Header & Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Scale className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Multi-Perspective Efficiency Verdict
            </h2>
            <p className="font-mono text-[10.5px] text-slate-500">
              Seed #{env.seed} · {env.layoutId} · {env.orderRatePerMin} ord/min
              · {simSeconds.toFixed(0)}s elapsed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Overall Winner Summary Banner */}
      <div
        className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${winnerBannerClass}`}
      >
        <div className="flex items-start gap-2.5">
          <Award
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              verdict.overallWinner === 'A'
                ? 'text-blue-600'
                : verdict.overallWinner === 'B'
                  ? 'text-emerald-600'
                  : 'text-slate-500'
            }`}
          />
          <div>
            <div className="text-xs font-bold tracking-tight">
              {verdict.overallWinner === 'A'
                ? `Twin A Leading (${verdict.scoreA}–${verdict.scoreB} perspectives) · ${configA.label}`
                : verdict.overallWinner === 'B'
                  ? `Twin B Leading (${verdict.scoreB}–${verdict.scoreA} perspectives) · ${configB.label}`
                  : `Dead Heat (${verdict.scoreA}–${verdict.scoreB} perspectives)`}
            </div>
            <p className="mt-0.5 text-[11.5px] opacity-90">{verdict.summary}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          <span className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-blue-700">
            A: {verdict.scoreA}
          </span>
          <span className="text-slate-400">vs</span>
          <span className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-emerald-700">
            B: {verdict.scoreB}
          </span>
        </div>
      </div>

      {/* 6-Perspective Scorecard Grid */}
      <div className="mt-4 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {verdict.perspectives.map((row) => {
          const maxAbs = Math.max(
            0.001,
            Math.abs(row.valueA),
            Math.abs(row.valueB)
          );
          const pctA = Math.max(6, Math.round((Math.abs(row.valueA) / maxAbs) * 100));
          const pctB = Math.max(6, Math.round((Math.abs(row.valueB) / maxAbs) * 100));
          const isTie = row.winner === 'TIE';

          return (
            <div
              key={row.key}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {row.label}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {row.description}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    row.winner === 'A'
                      ? 'bg-blue-100 text-blue-800'
                      : row.winner === 'B'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isTie ? 'TIE' : `${row.winner} WINS`}
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5 font-mono text-[10.5px]">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-blue-700">A</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {row.formattedA}
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${pctA}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-700">B</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {row.formattedB}
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pctB}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                <span>
                  {row.higherIsBetter ? 'Higher is better' : 'Lower is better'}
                </span>
                <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-slate-700">
                  <TrendingUp className="h-2.5 w-2.5" />
                  {row.deltaLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* When to choose A vs B */}
      <div className="mt-4 grid gap-2.5 md:grid-cols-2">
        <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3 text-[11.5px]">
          <div className="font-semibold text-blue-800">
            Best fit for Twin A ({configA.label})
          </div>
          <p className="mt-0.5 text-slate-700">{verdict.bestUseCaseA}.</p>
        </div>
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 text-[11.5px]">
          <div className="font-semibold text-emerald-800">
            Best fit for Twin B ({configB.label})
          </div>
          <p className="mt-0.5 text-slate-700">{verdict.bestUseCaseB}.</p>
        </div>
      </div>
    </section>
  );
}
