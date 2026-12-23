import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  GitCompareArrows,
  GraduationCap,
  Layers,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Truck,
  Unlock,
  Warehouse,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import type { LogisticsLessonId } from '../data/logisticsTutorials';
import {
  getNextRecommendedMissionId,
  isMissionUnlocked,
  verifyUnlockCode,
  type CampaignProgress,
} from '../engine/campaignProgress';
import { LAYOUT_META } from '../engine/layout';
import { MISSIONS } from '../engine/missions';
import { HeroLogisticsPreview } from './HeroLogisticsPreview';

const LogisticsTutorialsModal = lazy(() =>
  import('./LogisticsTutorialsModal').then((m) => ({
    default: m.LogisticsTutorialsModal,
  }))
);

interface HomePageProps {
  progress: CampaignProgress;
  onToggleUnlockAll: () => void;
  onResetProgress: () => void;
  onLaunchMission: (missionId: number) => void;
  onLaunchPractice: () => void;
  onLaunchSandbox: () => void;
  onLaunchCompare: () => void;
}

export function HomePage({
  progress,
  onToggleUnlockAll,
  onResetProgress,
  onLaunchMission,
  onLaunchPractice,
  onLaunchSandbox,
  onLaunchCompare,
}: HomePageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [unlockPromptOpen, setUnlockPromptOpen] = useState(false);
  const [unlockCodeInput, setUnlockCodeInput] = useState('');
  const [unlockError, setUnlockError] = useState(false);
  const [processView, setProcessView] = useState<'OPERATIONS' | 'TECHNICAL'>(
    'OPERATIONS'
  );
  const [tutorialLessonId, setTutorialLessonId] =
    useState<LogisticsLessonId | null>(null);
  const completedCount = Object.keys(progress.completed).length;
  const nextMissionId = getNextRecommendedMissionId(progress, MISSIONS.length);
  const totalStars = Object.values(progress.completed).reduce(
    (sum, rec) => sum + rec.stars,
    0
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
              <Warehouse className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-900">
                Oscorp Logistics
              </div>
              <div className="text-[11px] text-slate-500">
                Warehouse Operations Simulator & Digital Twin
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTutorialLessonId('receiving')}
              className="hidden items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 sm:inline-flex"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Learn Basics
            </button>
            <button
              type="button"
              onClick={onLaunchSandbox}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Free Sandbox
            </button>
            <button
              type="button"
              onClick={() => onLaunchMission(nextMissionId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs hover:bg-blue-700"
            >
              <Play className="h-3.5 w-3.5" />
              {completedCount > 0
                ? `Continue Shift ${nextMissionId}`
                : 'Launch Simulator'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        {/* Hero Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                Interactive Logistics Operations Simulator · 10 Progressive Shifts
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Master Warehouse Operations & Chaos Resilience—One Shift at a
                Time.
              </h1>

              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Step into the role of a Fulfillment Systems Architect. Dispatch
                inbound supply trucks, optimize ABC rack slotting, tune Batch /
                Wave / Zone picking strategies, and survive live aisle blockages,
                Ghost Stock, and carrier delays across{' '}
                <strong>5 distinct warehouse layouts</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setTutorialLessonId('receiving')}
                  className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md"
                >
                  <GraduationCap className="h-4 w-4" />
                  Learn the Basics
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('campaign-missions')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-2xs transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <Play className="h-4 w-4 text-blue-600" />
                  Missions
                </button>

                <button
                  type="button"
                  onClick={onLaunchSandbox}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                >
                  <Sliders className="h-4 w-4 text-slate-500" />
                  Free Sandbox
                </button>

                <button
                  type="button"
                  onClick={onLaunchCompare}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm font-semibold text-indigo-700 shadow-2xs transition-colors hover:bg-indigo-100"
                >
                  <GitCompareArrows className="h-4 w-4" />
                  Compare A vs B
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px] text-slate-500">
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                  48×28 Digital Twin
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                  5 Layouts · 120–192 Bins
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                  2-Way Delivery Trucks
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                  5 Chaos Faults
                </span>
              </div>
            </div>

            {/* Right Animated Live Warehouse Preview */}
            <div className="lg:col-span-6">
              <HeroLogisticsPreview
                nextMissionId={nextMissionId}
                onPlay={() => onLaunchMission(nextMissionId)}
              />
            </div>
          </div>
        </section>

        {/* End-to-End Logistics Process Visual */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                How Fulfillment Operations Flow End-to-End
              </h2>
              <p className="text-xs text-slate-500">
                New to logistics? Click any step below to watch a plain-English
                animated tutorial of how the warehouse works.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTutorialLessonId('receiving')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-2xs transition-colors hover:bg-blue-100"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Learn Warehouse Basics (7 Lessons)
            </button>
          </div>

          <div className="relative">
            {/* Animated Conveyor Flow Line behind cards on desktop */}
            <svg
              className="pointer-events-none absolute top-1/2 left-0 hidden h-6 w-full -translate-y-1/2 lg:block"
              viewBox="0 0 1000 24"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line
                x1="40"
                y1="12"
                x2="960"
                y2="12"
                stroke="#93C5FD"
                strokeWidth="2.5"
                strokeDasharray="8 8"
                className="anim-dash"
              />
            </svg>

            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(
              [
                {
                  lessonId: 'receiving' as LogisticsLessonId,
                  step: '01 · RECEIVING',
                  title: 'Inbound Supply Trucks',
                  desc: 'Delivery trucks unload boxes into a temporary waiting area before shelves are refilled.',
                  icon: Truck,
                  accent: 'text-indigo-600 bg-indigo-50 border-indigo-200',
                },
                {
                  lessonId: 'slotting' as LogisticsLessonId,
                  step: '02 · SLOTTING',
                  title: 'Smart Shelf Placement',
                  desc: 'Keep fast-selling items near packing tables and grab older stock first.',
                  icon: Layers,
                  accent: 'text-blue-600 bg-blue-50 border-blue-200',
                },
                {
                  lessonId: 'picking' as LogisticsLessonId,
                  step: '03 · PICK & ROUTE',
                  title: 'Collecting Orders',
                  desc: 'Pickers and helper robots batch orders together and walk around busy aisles.',
                  icon: Sliders,
                  accent: 'text-teal-600 bg-teal-50 border-teal-200',
                },
                {
                  lessonId: 'shipping' as LogisticsLessonId,
                  step: '04 · DISPATCH',
                  title: 'Pack, Belts & Trucks',
                  desc: 'Boxes ride conveyor belts to Dock Loaders that fill outbound delivery trucks.',
                  icon: CheckCircle2,
                  accent: 'text-emerald-600 bg-emerald-50 border-emerald-200',
                },
                {
                  lessonId: 'charging' as LogisticsLessonId,
                  step: '05 · RECOVERY',
                  title: 'Charging & Quick Fixes',
                  desc: 'Robots rotate through charging bays while you solve printer, Wi-Fi & spill hiccups.',
                  icon: ShieldCheck,
                  accent: 'text-rose-600 bg-rose-50 border-rose-200',
                },
              ]
            ).map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.step}
                  type="button"
                  onClick={() => setTutorialLessonId(card.lessonId)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold text-slate-400">
                        {card.step}
                      </span>
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.accent}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-xs font-semibold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {card.desc}
                    </p>
                  </div>
                  <div className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 group-hover:underline">
                    <span>Watch animated guide</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
            </div>
          </div>
        </section>

        {/* 10-Mission Progressive Campaign Map */}
        <section id="campaign-missions" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                10-Mission Fulfillment Campaign
              </h2>
              <p className="text-xs text-slate-500">
                Progress from a {MISSIONS[0].durationSec}s opening shift to a{' '}
                {MISSIONS[MISSIONS.length - 1].durationSec}s Mega Hub chaos
                incident · Completed:{' '}
                <strong className="font-mono text-slate-800">
                  {completedCount}/10
                </strong>{' '}
                · Stars:{' '}
                <strong className="font-mono text-amber-600">
                  {totalStars}/30
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {confirmReset ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs">
                  <span className="font-medium text-rose-800">
                    Reset all to M1?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-700"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={completedCount === 0 && !progress.unlockAll}
                  onClick={() => setConfirmReset(true)}
                  title="Reset all campaign mission progress back to Mission 1"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Progress
                </button>
              )}

              {progress.unlockAll ? (
                <button
                  type="button"
                  onClick={onToggleUnlockAll}
                  title="Lock campaign progression back to completed missions"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  All Unlocked
                </button>
              ) : unlockPromptOpen ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (verifyUnlockCode(unlockCodeInput)) {
                      onToggleUnlockAll();
                      setUnlockPromptOpen(false);
                      setUnlockCodeInput('');
                      setUnlockError(false);
                    } else {
                      setUnlockError(true);
                    }
                  }}
                  className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs shadow-2xs"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="password"
                    value={unlockCodeInput}
                    onChange={(e) => {
                      setUnlockCodeInput(e.target.value);
                      if (unlockError) setUnlockError(false);
                    }}
                    placeholder="Passcode"
                    autoFocus
                    aria-label="Master unlock passcode"
                    className={`w-24 rounded border px-2 py-0.5 font-mono text-xs focus:outline-none ${
                      unlockError
                        ? 'border-rose-400 bg-rose-50 text-rose-800'
                        : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-blue-500'
                    }`}
                  />
                  <button
                    type="submit"
                    className="rounded bg-blue-600 px-2 py-0.5 font-semibold text-white hover:bg-blue-700"
                  >
                    Unlock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockPromptOpen(false);
                      setUnlockCodeInput('');
                      setUnlockError(false);
                    }}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  {unlockError && (
                    <span className="font-medium text-rose-600">
                      Invalid code
                    </span>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setUnlockPromptOpen(true);
                    setUnlockError(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Unlock All
                </button>
              )}
            </div>
          </div>

          {/* M0 Guided Practice Card */}
          <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50/80 via-white to-blue-50/60 p-4 shadow-2xs md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold tracking-wide text-emerald-700">
                    M0 · GUIDED PRACTICE
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    10 Steps · No Timer
                  </span>
                </div>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
                  Tour every Control Tower HUD panel in plain English, then
                  practice a full warehouse shift step by step.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/80 px-2.5 py-0.5 text-indigo-800">
                    <span className="font-semibold">Part 1 · HUD</span>
                    <span className="text-indigo-400">|</span>
                    <span className="text-[10.5px] text-indigo-700">
                      Top KPIs · Left Monitor · Right Ops · Inspector
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/80 px-2.5 py-0.5 text-blue-800">
                    <span className="font-semibold">Part 2 · Shift</span>
                    <span className="text-blue-400">|</span>
                    <span className="text-[10.5px] text-blue-700">
                      Reslot · Batch · Unload · Restock · Fix Printer · Dispatch
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onLaunchPractice}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 md:self-center"
            >
              <Play className="h-3.5 w-3.5" />
              Start Guided Practice
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative">
            {/* Animated Conveyor Flow Line behind cards on desktop */}
            <svg
              className="pointer-events-none absolute top-1/2 left-0 hidden h-6 w-full -translate-y-1/2 lg:block"
              viewBox="0 0 1000 24"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line
                x1="40"
                y1="12"
                x2="960"
                y2="12"
                stroke="#93C5FD"
                strokeWidth="2.5"
                strokeDasharray="8 8"
                className="anim-dash"
              />
            </svg>

            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {MISSIONS.map((m) => {
              const unlocked = isMissionUnlocked(progress, m.id);
              const record = progress.completed[m.id];

              const diffPill =
                m.difficulty === 'Boss' || m.difficulty === 'Very Hard'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : m.difficulty === 'Hard'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200';

              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 shadow-2xs transition-all ${
                    unlocked
                      ? 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm'
                      : 'border-slate-200 bg-slate-100/70 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        M{String(m.id).padStart(2, '0')}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${diffPill}`}
                      >
                        {m.difficulty}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-semibold text-slate-900">
                      {m.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">
                      {m.subtitle}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5">
                        {m.durationSec}s
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5">
                        {LAYOUT_META[m.layoutId].name}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    {record ? (
                      <div className="flex items-center gap-1.5">
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                          {record.bestRank}
                        </span>
                        <div className="flex items-center">
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`h-3 w-3 ${
                                n <= record.stars
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400">
                        {unlocked ? 'Not played' : 'Locked'}
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onLaunchMission(m.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        unlocked
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'cursor-not-allowed bg-slate-200 text-slate-500'
                      }`}
                    >
                      {unlocked ? (
                        <>
                          <Play className="h-3 w-3" />
                          Play
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          M{m.id - 1}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        </section>

        {/* Behind the Operations — Dual-Audience Process View */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600">
                <Cpu className="h-3.5 w-3.5" />
                Behind the Operations
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {processView === 'OPERATIONS'
                  ? 'How Real Warehouses Stay Fast & Reliable'
                  : 'From Simulation Mechanics to Production Enterprise WMS'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
                role="tablist"
                aria-label="Process detail level"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={processView === 'OPERATIONS'}
                  onClick={() => setProcessView('OPERATIONS')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    processView === 'OPERATIONS'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Operations Impact
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={processView === 'TECHNICAL'}
                  onClick={() => setProcessView('TECHNICAL')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    processView === 'TECHNICAL'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Technical View
                </button>
              </div>

              <a
                href="https://sujoncyb.gumroad.com/l/the-solution-architects-handbook"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                Learn More About My Book
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {processView === 'OPERATIONS' ? (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Database className="h-4 w-4 text-blue-600" />
                  Accurate Stock &amp; Zero Spoilage
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Every unit is reserved cleanly as pickers move through the
                  floor, so two workers never chase the same last box and older
                  or soon-to-expire goods ship first.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Resilient Under Surges &amp; Disruptions
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Built on real-world principles from my book{' '}
                  <em>Architecting for Scale &amp; Chaos</em>—when aisles block,
                  scanners slow down, or flash sales triple order volume,
                  operations adapt instead of stalling.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Layers className="h-4 w-4 text-teal-600" />
                  Live Control-Tower Visibility
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Track every worker, autonomous robot, rack shelf, and delivery
                  truck updating smoothly in real time right inside your
                  browser—with zero setup required.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Database className="h-4 w-4 text-blue-600" />
                  Transactional Lot Integrity
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Simulated <code>FIFO</code> &amp; <code>FEFO</code> bin
                  selection mirrors production <strong>Java Spring Boot</strong>{' '}
                  + <strong>PostgreSQL</strong> row-level reservation (
                  <code>SELECT FOR UPDATE SKIP LOCKED</code>) to prevent double
                  allocation under concurrent pickers.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Scale &amp; Chaos Patterns
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  <strong>Wave Backpressure</strong>,{' '}
                  <strong>Idempotent Retry + DLQ</strong>, and{' '}
                  <strong>Dynamic Rerouting</strong> come directly from my book{' '}
                  <em>Architecting for Scale &amp; Chaos</em>—turning Kafka
                  dead-letter events into self-healing workflows.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Layers className="h-4 w-4 text-teal-600" />
                  Zero-Latency 60fps Engine
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  A framework-agnostic 30Hz TypeScript discrete-event engine
                  drives a 60fps HiDPI HTML5 Canvas while React HUD snapshots
                  throttle cleanly—delivering smooth real-time floor telemetry
                  and instant browser responsiveness.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Bottom Call-to-Action Banner */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-linear-to-r from-blue-50 via-white to-teal-50 p-6 shadow-2xs sm:p-8">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Think You Can Keep On-Time SLA Above 90% Under Peak Chaos?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Launch Mission 1 for a guided {MISSIONS[0].durationSec}-second
              opening shift—or jump straight into any layout and stress-test the
              warehouse yourself.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onLaunchMission(nextMissionId)}
              className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 sm:text-sm"
            >
              <Play className="h-4 w-4" />
              {completedCount > 0
                ? `Continue Mission ${nextMissionId}`
                : 'Start Mission 1 Now'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={onLaunchSandbox}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              Explore Free Sandbox
            </button>
          </div>
        </section>
        {/* Version & Copyright Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 pb-4 text-xs text-slate-500">
          <span>
            Oscorp Logistics · Warehouse Operations Simulator &amp; Digital Twin
          </span>
          <span className="text-slate-400">
            © {new Date().getFullYear()} Created by{' '}
            <a
              href="https://sr-sujon.com"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-blue-600 hover:decoration-blue-400"
            >
              Saidur Rahman Sujon
            </a>
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            v1.4.0
          </span>
        </footer>
      </main>

      {tutorialLessonId !== null && (
        <Suspense fallback={null}>
          <LogisticsTutorialsModal
            open={tutorialLessonId !== null}
            initialLessonId={tutorialLessonId ?? 'receiving'}
            onClose={() => setTutorialLessonId(null)}
            onLaunchPractice={() => {
              setTutorialLessonId(null);
              onLaunchPractice();
            }}
            onLaunchMission={(missionNum) => {
              setTutorialLessonId(null);
              onLaunchMission(missionNum);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
