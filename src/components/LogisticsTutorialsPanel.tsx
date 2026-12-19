import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  Lightbulb,
  Pause,
  Play,
  Tag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  LOGISTICS_LESSONS,
  type LogisticsLessonId,
} from '../data/logisticsTutorials';

interface LogisticsTutorialsPanelProps {
  initialLessonId?: LogisticsLessonId;
  onLaunchMission?: (missionId: number) => void;
  onLaunchPractice?: () => void;
}

function LessonAnimation({
  lessonId,
  phase,
}: {
  lessonId: LogisticsLessonId;
  phase: 0 | 1 | 2;
}) {
  const ease = 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
      <svg
        viewBox="0 0 460 165"
        className="h-44 w-full rounded-lg border border-slate-200 bg-white"
        aria-label={`Animated visual tutorial for ${lessonId}`}
      >
        {/* Subtle blueprint grid */}
        <defs>
          <pattern
            id="tut-grid"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="#F1F5F9"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="460" height="165" fill="url(#tut-grid)" />

        {/* 1. RECEIVING & STAGING */}
        {lessonId === 'receiving' && (
          <>
            {/* Dock bay */}
            <rect x="132" y="34" width="64" height="96" rx="8" fill="#EEF2FF" stroke="#6366F1" strokeWidth="1.5" />
            <text x="164" y="52" textAnchor="middle" fontSize="9" fontWeight="700" fill="#3730A3">
              WEST DOCK
            </text>

            {/* Waiting Area */}
            <rect x="296" y="34" width="136" height="96" rx="8" fill="#F8FAFC" stroke="#94A3B8" strokeDasharray="4 3" strokeWidth="1.5" />
            <text x="364" y="52" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">
              WAITING AREA (STAGING)
            </text>

            {/* Delivery Truck */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translateX(0px)'
                    : phase === 1
                      ? 'translateX(14px)'
                      : 'translateX(-70px)',
                opacity: phase === 2 ? 0.45 : 1,
                transition: ease,
              }}
            >
              <rect x="20" y="64" width="84" height="44" rx="6" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2" />
              <rect x="104" y="69" width="22" height="34" rx="4" fill="#4F46E5" />
              <text x="62" y="84" textAnchor="middle" fontSize="9" fontWeight="700" fill="#312E81">
                DELIVERY
              </text>
              <text x="62" y="96" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#4F46E5">
                TRUCK
              </text>
            </g>

            {/* UNLOAD click badge */}
            {phase === 1 && (
              <g>
                <rect x="135" y="16" width="58" height="18" rx="9" fill="#4F46E5" />
                <text x="164" y="28" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  UNLOAD
                </text>
              </g>
            )}

            {/* Pallet Jack moving box to Waiting Area */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translateX(0px)'
                    : phase === 1
                      ? 'translateX(62px)'
                      : 'translateX(118px)',
                transition: ease,
              }}
            >
              <rect x="176" y="76" width="28" height="22" rx="4" fill="#4F46E5" />
              <circle cx="187" cy="87" r="4" fill="#FFFFFF" />
              {phase >= 1 && (
                <rect x="208" y="78" width="20" height="18" rx="3" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="1.2" />
              )}
              <text x="190" y="112" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#4338CA">
                Pallet Mover
              </text>
            </g>

            {/* Boxes stacked in waiting area */}
            <g
              style={{
                opacity: phase === 2 ? 1 : 0.25,
                transition: ease,
              }}
            >
              <rect x="318" y="72" width="38" height="34" rx="5" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="1.5" />
              <text x="337" y="92" textAnchor="middle" fontSize="9" fontWeight="700" fill="#312E81">
                +60u
              </text>
              <rect x="368" y="72" width="38" height="34" rx="5" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="1.5" />
              <text x="387" y="92" textAnchor="middle" fontSize="9" fontWeight="700" fill="#312E81">
                +60u
              </text>
            </g>
          </>
        )}

        {/* 2. RESTOCK & PUTAWAY */}
        {lessonId === 'restock' && (
          <>
            {/* Waiting Area */}
            <rect x="26" y="34" width="118" height="96" rx="8" fill="#EEF2FF" stroke="#6366F1" strokeWidth="1.5" />
            <text x="85" y="52" textAnchor="middle" fontSize="9" fontWeight="700" fill="#3730A3">
              WAITING AREA
            </text>
            <rect x="52" y="68" width="66" height="38" rx="5" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="1.3" />
            <text x="85" y="90" textAnchor="middle" fontSize="9" fontWeight="700" fill="#312E81">
              Ready Stock
            </text>

            {/* Target Storage Shelf */}
            <rect
              x="316"
              y="34"
              width="116"
              height="96"
              rx="8"
              fill={phase < 2 ? '#FFF1F2' : '#ECFDF5'}
              stroke={phase < 2 ? '#E11D48' : '#059669'}
              strokeWidth="2"
            />
            <text
              x="374"
              y="54"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill={phase < 2 ? '#BE123C' : '#065F46'}
            >
              STORAGE SHELF
            </text>
            <rect x="334" y="98" width="80" height="10" rx="5" fill="#E2E8F0" />
            <rect
              x="334"
              y="98"
              width={phase < 2 ? 14 : 74}
              height="10"
              rx="5"
              fill={phase < 2 ? '#E11D48' : '#10B981'}
              style={{ transition: 'width 500ms ease' }}
            />
            <text
              x="374"
              y="82"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill={phase < 2 ? '#E11D48' : '#059669'}
            >
              {phase < 2 ? 'Low: 3/42' : 'Full: 35/42'}
            </text>

            {/* RESTOCK button popup */}
            {phase >= 1 && phase < 2 && (
              <g>
                <rect x="340" y="14" width="68" height="18" rx="9" fill="#D97706" />
                <text x="374" y="26" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  RESTOCK
                </text>
              </g>
            )}

            {/* Reach Forklift */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translateX(0px)'
                    : phase === 1
                      ? 'translateX(75px)'
                      : 'translateX(142px)',
                transition: ease,
              }}
            >
              <rect x="150" y="72" width="32" height="24" rx="4" fill="#D97706" />
              <circle cx="162" cy="84" r="4.5" fill="#FFFFFF" />
              <line x1="182" y1="78" x2="198" y2="78" stroke="#475569" strokeWidth="2.5" />
              <line x1="182" y1="90" x2="198" y2="90" stroke="#475569" strokeWidth="2.5" />
              {phase >= 1 && (
                <rect x="184" y="74" width="16" height="20" rx="3" fill="#FDE68A" stroke="#D97706" strokeWidth="1.2" />
              )}
              <text x="168" y="112" textAnchor="middle" fontSize="8" fontWeight="600" fill="#B45309">
                Forklift
              </text>
            </g>
          </>
        )}

        {/* 3. SMART SHELF PLACEMENT (SLOTTING + FIFO/FEFO) */}
        {lessonId === 'slotting' && (
          <>
            <rect x="24" y="24" width="90" height="114" rx="8" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="69" y="42" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#64748B">
              BACK AISLES
            </text>

            <rect x="130" y="24" width="90" height="114" rx="8" fill="#F0FDFA" stroke="#99F6E4" />
            <text x="175" y="42" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F766E">
              MIDDLE AISLES
            </text>

            <rect x="236" y="24" width="90" height="114" rx="8" fill="#EFF6FF" stroke="#93C5FD" />
            <text x="281" y="42" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#1D4ED8">
              FRONT AISLES
            </text>

            {/* Packing Table */}
            <rect x="344" y="46" width="92" height="72" rx="8" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.8" />
            <text x="390" y="78" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400E">
              PACKING
            </text>
            <text x="390" y="92" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#B45309">
              TABLES
            </text>

            {/* Fast-selling item relocating from Back to Front */}
            <g
              style={{
                transform: phase >= 1 ? 'translateX(212px)' : 'translateX(0px)',
                transition: ease,
              }}
            >
              <rect x="38" y="60" width="62" height="36" rx="6" fill="#2563EB" />
              <text x="69" y="76" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                BEST SELLER
              </text>
              <text x="69" y="88" textAnchor="middle" fontSize="7.5" fill="#DBEAFE">
                {phase >= 1 ? 'Near Pack!' : 'Far Back'}
              </text>
            </g>

            {/* Lot order tag (phase 2) */}
            <g
              style={{
                opacity: phase === 2 ? 1 : 0.35,
                transition: ease,
              }}
            >
              <rect x="138" y="106" width="74" height="22" rx="5" fill="#0D9488" />
              <text x="175" y="120" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">
                Use Older First
              </text>
            </g>
          </>
        )}

        {/* 4. COLLECTING ORDERS (PICKING & ROUTING) */}
        {lessonId === 'picking' && (
          <>
            {/* Aisles & Crowded Block */}
            <rect x="44" y="28" width="90" height="42" rx="6" fill="#EFF6FF" stroke="#93C5FD" />
            <text x="89" y="52" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#1D4ED8">
              Shelf B1 (#1, #2)
            </text>
            <rect x="44" y="96" width="90" height="42" rx="6" fill="#F0FDFA" stroke="#5EEAD4" />
            <text x="89" y="120" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F766E">
              Shelf A2 (#3)
            </text>

            {/* Busy aisle crowd warning */}
            <rect x="190" y="66" width="84" height="32" rx="6" fill="#FEF3C7" stroke="#D97706" strokeDasharray="3 2" />
            <text x="232" y="85" textAnchor="middle" fontSize="8" fontWeight="700" fill="#92400E">
              Busy Aisle
            </text>

            {/* Detour path line */}
            <path
              d="M 134 49 L 232 34 L 336 82"
              fill="none"
              stroke="#0D9488"
              strokeWidth="2"
              strokeDasharray="5 4"
            />

            {/* Packing Drop-off */}
            <rect x="336" y="48" width="96" height="68" rx="8" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.8" />
            <text x="384" y="79" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400E">
              PACKING
            </text>
            <text x="384" y="92" textAnchor="middle" fontSize="8" fontWeight="600" fill="#B45309">
              {phase >= 2 ? '3 Orders Ready' : 'Waiting'}
            </text>

            {/* Helper Robot carrying 3 batched orders */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(130px, -28px)'
                      : 'translate(228px, 14px)',
                transition: ease,
              }}
            >
              <rect x="86" y="62" width="26" height="26" rx="6" fill="#0D9488" />
              <text x="99" y="78" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">
                BOT
              </text>
              {phase >= 1 && (
                <g>
                  <rect x="84" y="44" width="30" height="14" rx="7" fill="#2563EB" />
                  <text x="99" y="54" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FFFFFF">
                    3x Trip
                  </text>
                </g>
              )}
            </g>
          </>
        )}

        {/* 5. PACKING & CONVEYOR BELTS */}
        {lessonId === 'packing' && (
          <>
            {/* Packing Station */}
            <rect x="28" y="48" width="96" height="68" rx="8" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.8" />
            <text x="76" y="78" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400E">
              PACK TABLE
            </text>
            <text x="76" y="92" textAnchor="middle" fontSize="8" fontWeight="600" fill="#B45309">
              {phase === 0 ? 'Box & Label' : 'Label Printed'}
            </text>

            {/* Conveyor Belt */}
            <rect x="124" y="70" width="188" height="24" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
            <path d="M 148 76 L 156 82 L 148 88 M 188 76 L 196 82 L 188 88 M 228 76 L 236 82 L 228 88 M 268 76 L 276 82 L 268 88" fill="none" stroke="#475569" strokeWidth="1.6" />
            <text x="218" y="108" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#475569">
              Moving Conveyor Belt
            </text>

            {/* Express & Ground Lane Spurs */}
            <rect x="312" y="34" width="118" height="42" rx="7" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.5" />
            <text x="371" y="59" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1D4ED8">
              EXPRESS LANE
            </text>
            <rect x="312" y="88" width="118" height="42" rx="7" fill="#F0FDFA" stroke="#0D9488" strokeWidth="1.5" />
            <text x="371" y="113" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0F766E">
              GROUND LANE
            </text>

            {/* Parcel moving smoothly along belt */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(135px, 0px)'
                      : 'translate(226px, -27px)',
                transition: ease,
              }}
            >
              <rect x="108" y="72" width="22" height="20" rx="3" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
              <line x1="112" y1="82" x2="126" y2="82" stroke="#1D4ED8" strokeWidth="1.3" />
            </g>
          </>
        )}

        {/* 6. LOADING TRUCKS & CUTOFFS */}
        {lessonId === 'shipping' && (
          <>
            {/* Belt End Spur */}
            <rect x="26" y="68" width="84" height="28" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
            <text x="68" y="85" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#334155">
              BELT EXIT
            </text>

            {/* Outbound Truck */}
            <g
              style={{
                transform: phase === 2 ? 'translateX(44px)' : 'translateX(0px)',
                opacity: phase === 2 ? 0.55 : 1,
                transition: ease,
              }}
            >
              <rect x="268" y="54" width="116" height="56" rx="7" fill="#FFFFFF" stroke="#059669" strokeWidth="2" />
              <rect x="384" y="60" width="26" height="44" rx="4" fill="#059669" />
              <text x="326" y="76" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#065F46">
                DELIVERY TRUCK
              </text>
              <rect x="284" y="86" width="84" height="10" rx="5" fill="#E2E8F0" />
              <rect
                x="284"
                y="86"
                width={phase === 0 ? 48 : 84}
                height="10"
                rx="5"
                fill="#059669"
                style={{ transition: 'width 500ms ease' }}
              />
            </g>

            {/* DISPATCH badge */}
            {phase >= 1 && (
              <g>
                <rect x="290" y="24" width="76" height="20" rx="10" fill="#059669" />
                <text x="328" y="37" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  {phase === 1 ? 'DISPATCH 5/5' : 'DEPARTING!'}
                </text>
              </g>
            )}

            {/* Emerald Dock Loader */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translateX(0px)'
                    : phase === 1
                      ? 'translateX(96px)'
                      : 'translateX(40px)',
                transition: ease,
              }}
            >
              <rect x="130" y="68" width="30" height="26" rx="4" fill="#059669" />
              <circle cx="141" cy="81" r="4.5" fill="#FFFFFF" />
              {phase >= 1 && phase < 2 && (
                <rect x="164" y="71" width="16" height="20" rx="3" fill="#A7F3D0" stroke="#059669" strokeWidth="1.2" />
              )}
              <text x="145" y="110" textAnchor="middle" fontSize="8" fontWeight="600" fill="#047857">
                Dock Loader
              </text>
            </g>
          </>
        )}

        {/* 7. CHARGING & FIXING HICCUPS */}
        {lessonId === 'charging' && (
          <>
            {/* Charging Bay */}
            <rect x="30" y="36" width="128" height="92" rx="8" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.8" />
            <text x="94" y="54" textAnchor="middle" fontSize="9" fontWeight="700" fill="#065F46">
              CHARGING BAY
            </text>
            <rect x="52" y="102" width="84" height="10" rx="5" fill="#D1FAE5" />
            <rect
              x="52"
              y="102"
              width={phase === 0 ? 30 : 84}
              height="10"
              rx="5"
              fill="#10B981"
              style={{ transition: 'width 550ms ease' }}
            />

            {/* Robot docking at charging pad */}
            <g
              style={{
                transform: phase === 0 ? 'translateX(44px)' : 'translateX(0px)',
                transition: ease,
              }}
            >
              <rect x="81" y="66" width="26" height="26" rx="6" fill="#0D9488" />
              <text x="94" y="82" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">
                {phase === 0 ? '35%' : '100%'}
              </text>
            </g>

            {/* Real-World Hiccup & Fix Cooldown Card */}
            <rect
              x="220"
              y="36"
              width="210"
              height="92"
              rx="8"
              fill={phase < 2 ? '#FFF1F2' : '#F0FDF4'}
              stroke={phase < 2 ? '#E11D48' : '#16A34A'}
              strokeWidth="1.8"
            />
            <text
              x="325"
              y="56"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill={phase < 2 ? '#BE123C' : '#166534'}
            >
              {phase === 0
                ? 'HICCUP: PRINTER / WI-FI'
                : phase === 1
                  ? 'FIXING (6s REPAIR)...'
                  : 'BACK ONLINE!'}
            </text>

            {/* Action pill */}
            <rect
              x="265"
              y="70"
              width="120"
              height="24"
              rx="12"
              fill={phase === 0 ? '#E11D48' : phase === 1 ? '#1E293B' : '#059669'}
            />
            <text x="325" y="85" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF">
              {phase === 0
                ? 'CLICK TO FIX'
                : phase === 1
                  ? 'REPAIRING · 3s'
                  : 'RESOLVED'}
            </text>
            <rect x="255" y="104" width="140" height="8" rx="4" fill="#E2E8F0" />
            <rect
              x="255"
              y="104"
              width={phase === 0 ? 0 : phase === 1 ? 82 : 140}
              height="8"
              rx="4"
              fill={phase === 2 ? '#16A34A' : '#2563EB'}
              style={{ transition: 'width 550ms ease' }}
            />
          </>
        )}
      </svg>
    </div>
  );
}

export function LogisticsTutorialsPanel({
  initialLessonId = 'receiving',
  onLaunchMission,
  onLaunchPractice,
}: LogisticsTutorialsPanelProps) {
  const [activeId, setActiveId] = useState<LogisticsLessonId>(initialLessonId);
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    setActiveId(initialLessonId);
    setPhase(0);
  }, [initialLessonId]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPhase((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 2000);
    return () => window.clearInterval(id);
  }, [playing, activeId]);

  const currentIndex = Math.max(
    0,
    LOGISTICS_LESSONS.findIndex((l) => l.id === activeId)
  );
  const lesson = LOGISTICS_LESSONS[currentIndex] ?? LOGISTICS_LESSONS[0];

  const selectLesson = (id: LogisticsLessonId) => {
    setActiveId(id);
    setPhase(0);
    setPlaying(true);
  };

  return (
    <div className="space-y-4">
      {/* Horizontal Lesson Selector */}
      <div className="flex flex-wrap gap-1.5">
        {LOGISTICS_LESSONS.map((item) => {
          const selected = item.id === lesson.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectLesson(item.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                selected
                  ? 'border-blue-300 bg-blue-50 font-semibold text-blue-700 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="mr-1 font-mono text-[10px] opacity-70">
                {item.stepNumber}.
              </span>
              {item.simpleTitle}
            </button>
          );
        })}
      </div>

      {/* Main Lesson Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
                Lesson {lesson.stepNumber} of {LOGISTICS_LESSONS.length}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                <Tag className="h-3 w-3 text-slate-400" />
                Logistics term: <strong>{lesson.industryTerm}</strong>
              </span>
            </div>
            <h3 className="mt-1.5 text-base font-bold text-slate-900">
              {lesson.simpleTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {lesson.plainSummary}
            </p>
          </div>
        </div>

        {/* Animated Diagram */}
        <div className="mt-3">
          <LessonAnimation lessonId={lesson.id} phase={phase} />
        </div>

        {/* Interactive Play / Step Controls */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
            >
              {playing ? (
                <>
                  <Pause className="h-3 w-3" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  Play
                </>
              )}
            </button>

            <div className="flex items-center gap-1">
              {([0, 1, 2] as const).map((stepIdx) => (
                <button
                  key={stepIdx}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setPhase(stepIdx);
                  }}
                  className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                    phase === stepIdx
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Step {stepIdx + 1}
                </button>
              ))}
            </div>
          </div>

          <span className="text-[11px] font-medium text-slate-700">
            {lesson.steps[phase]}
          </span>
        </div>

        {/* 3 Plain-English Beginner Callouts */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
              <HelpCircle className="h-3.5 w-3.5 text-blue-600" />
              What happens here?
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              {lesson.whatHappens}
            </p>
          </div>

          <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-800">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
              What if we ignore it?
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-rose-700">
              {lesson.ifIgnored}
            </p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900">
              <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
              Everyday comparison
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
              {lesson.everydayAnalogy}
            </p>
          </div>
        </div>
      </div>

      {/* Prev / Next + Try in Simulator */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() =>
              selectLesson(LOGISTICS_LESSONS[Math.max(0, currentIndex - 1)].id)
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Prev Lesson
          </button>
          <button
            type="button"
            disabled={currentIndex === LOGISTICS_LESSONS.length - 1}
            onClick={() =>
              selectLesson(
                LOGISTICS_LESSONS[
                  Math.min(LOGISTICS_LESSONS.length - 1, currentIndex + 1)
                ].id
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next Lesson
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onLaunchPractice && (
            <button
              type="button"
              onClick={onLaunchPractice}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              <Play className="h-3.5 w-3.5" />
              Try Guided Practice
            </button>
          )}
          {onLaunchMission && (
            <button
              type="button"
              onClick={() => onLaunchMission(lesson.missionId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-blue-700"
            >
              <Play className="h-3.5 w-3.5" />
              Try in Mission {lesson.missionId}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
