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
import { PORT_LESSONS, type PortLessonId } from '../../data/portTutorials';

interface PortTutorialsPanelProps {
  initialLessonId?: PortLessonId;
  onLaunchMission?: (missionId: number) => void;
  onLaunchSandbox?: () => void;
}

function PortLessonAnimation({
  lessonId,
  phase,
}: {
  lessonId: PortLessonId;
  phase: 0 | 1 | 2;
}) {
  const ease =
    'transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
      <svg
        viewBox="0 0 460 165"
        className="h-44 w-full rounded-lg border border-slate-200 bg-white"
        aria-label={`Animated visual tutorial for ${lessonId}`}
      >
        <defs>
          <pattern
            id="port-tut-grid"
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
        <rect width="460" height="165" fill="url(#port-tut-grid)" />

        {/* 1. FAIRWAY TRAFFIC & BERTHING */}
        {lessonId === 'berthing' && (
          <>
            {/* Outer Fairway */}
            <rect x="0" y="0" width="460" height="58" fill="#BAE6FD" />
            <text
              x="12"
              y="15"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#0369A1"
            >
              OUTER FAIRWAY · ONE-WAY EAST ▸
            </text>
            {/* Berth Pocket zone */}
            <rect x="0" y="58" width="460" height="64" fill="#E0F2FE" />
            <line
              x1="0"
              y1="58"
              x2="460"
              y2="58"
              stroke="#0284C7"
              strokeWidth="1.2"
              strokeDasharray="6 5"
            />
            <rect
              x="148"
              y="66"
              width="176"
              height="48"
              fill="none"
              stroke="#0284C7"
              strokeDasharray="4 3"
              strokeWidth="1.4"
            />
            <text
              x="236"
              y="77"
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#0C4A6E"
            >
              BERTH 1 POCKET
            </text>
            {/* Dock Wall & Bollards */}
            <rect x="0" y="122" width="460" height="43" fill="#CBD5E1" />
            {[155, 205, 265, 315].map((bx) => (
              <circle key={bx} cx={bx} cy="127" r="3" fill="#334155" />
            ))}
            <text
              x="230"
              y="148"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#334155"
            >
              QUAY WALL · MOORING BOLLARDS
            </text>

            {/* Mooring lines when berthed */}
            <g style={{ opacity: phase === 2 ? 1 : 0, transition: ease }}>
              <line
                x1="172"
                y1="112"
                x2="155"
                y2="127"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              <line
                x1="298"
                y1="112"
                x2="315"
                y2="127"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              <rect
                x="184"
                y="50"
                width="104"
                height="18"
                rx="9"
                fill="#059669"
              />
              <text
                x="236"
                y="62"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                BERTHED · READY
              </text>
            </g>

            {/* Animated Container Ship */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(132px, 0px)'
                      : 'translate(132px, 58px)',
                transition: ease,
              }}
            >
              <path
                d="M28 24 L162 24 L178 39 L162 54 L28 54 Z"
                fill="#0F172A"
              />
              <rect x="34" y="28" width="18" height="22" rx="2" fill="#FFFFFF" />
              <rect x="40" y="34" width="6" height="10" rx="1" fill="#D97706" />
              <rect x="58" y="29" width="22" height="9" rx="1" fill="#0284C7" />
              <rect x="84" y="29" width="22" height="9" rx="1" fill="#0891B2" />
              <rect x="110" y="29" width="22" height="9" rx="1" fill="#0284C7" />
              <rect x="136" y="29" width="20" height="9" rx="1" fill="#0D9488" />
              <rect x="58" y="40" width="22" height="9" rx="1" fill="#059669" />
              <rect x="84" y="40" width="22" height="9" rx="1" fill="#0D9488" />
              <rect x="110" y="40" width="22" height="9" rx="1" fill="#0284C7" />
              <rect x="136" y="40" width="20" height="9" rx="1" fill="#0891B2" />
            </g>
          </>
        )}

        {/* 2. STS QUAY CRANES */}
        {lessonId === 'sts_cranes' && (
          <>
            {/* Water + Ship Cross-Section */}
            <rect x="0" y="108" width="190" height="57" fill="#BAE6FD" />
            <rect x="190" y="108" width="270" height="57" fill="#E2E8F0" />
            <rect x="180" y="96" width="22" height="69" fill="#94A3B8" />
            <text
              x="345"
              y="148"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#475569"
            >
              QUAY TRANSFER APRON
            </text>

            {/* Ship side hull */}
            <path d="M22 104 L162 104 L152 134 L34 134 Z" fill="#0F172A" />
            <rect x="44" y="88" width="38" height="16" rx="2" fill="#0284C7" />
            <rect x="86" y="88" width="38" height="16" rx="2" fill="#0D9488" />

            {/* Tall Orange STS Lattice Crane */}
            <line
              x1="54"
              y1="30"
              x2="340"
              y2="30"
              stroke="#EA580C"
              strokeWidth="5"
            />
            <polygon
              points="196,30 226,30 244,108 178,108"
              fill="none"
              stroke="#EA580C"
              strokeWidth="4"
            />
            <line
              x1="211"
              y1="14"
              x2="211"
              y2="30"
              stroke="#EA580C"
              strokeWidth="3"
            />
            <line
              x1="60"
              y1="30"
              x2="211"
              y2="14"
              stroke="#C2410C"
              strokeWidth="1.5"
            />
            <line
              x1="336"
              y1="30"
              x2="211"
              y2="14"
              stroke="#C2410C"
              strokeWidth="1.5"
            />
            <text
              x="211"
              y="72"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="#9A3412"
            >
              STS-1
            </text>

            {/* Waiting ITV Tractor on Apron */}
            <g>
              <rect
                x="266"
                y="112"
                width="54"
                height="16"
                rx="3"
                fill="#334155"
              />
              <rect
                x="320"
                y="108"
                width="20"
                height="20"
                rx="3"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              <circle cx="278" cy="130" r="4" fill="#0F172A" />
              <circle cx="308" cy="130" r="4" fill="#0F172A" />
              <circle cx="330" cy="130" r="4" fill="#0F172A" />
              <text
                x="303"
                y="100"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#334155"
              >
                ITV Tractor
              </text>
            </g>

            {/* Moving Trolley + Spreader + Blue 40ft Container */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(92px, -26px)'
                      : 'translate(188px, 24px)',
                transition: ease,
              }}
            >
              <rect
                x="92"
                y="26"
                width="26"
                height="10"
                rx="2"
                fill="#0F172A"
              />
              <line
                x1="97"
                y1="36"
                x2="90"
                y2="66"
                stroke="#475569"
                strokeWidth="1.4"
              />
              <line
                x1="113"
                y1="36"
                x2="120"
                y2="66"
                stroke="#475569"
                strokeWidth="1.4"
              />
              <rect
                x="84"
                y="66"
                width="42"
                height="20"
                rx="3"
                fill="#0284C7"
                stroke="#0369A1"
                strokeWidth="1.4"
              />
              <text
                x="105"
                y="79"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#FFFFFF"
              >
                40FT
              </text>
            </g>
          </>
        )}

        {/* 3. ORTHOGONAL ROAD HAULAGE (ITV & AGV) */}
        {lessonId === 'haulage' && (
          <>
            {/* Painted Road Network */}
            <rect x="16" y="18" width="428" height="34" fill="#E2E8F0" />
            <line
              x1="16"
              y1="35"
              x2="444"
              y2="35"
              stroke="#94A3B8"
              strokeDasharray="6 6"
              strokeWidth="1.2"
            />
            <rect x="206" y="52" width="48" height="96" fill="#E2E8F0" />
            <line
              x1="230"
              y1="52"
              x2="230"
              y2="148"
              stroke="#94A3B8"
              strokeDasharray="5 5"
              strokeWidth="1.2"
            />
            <rect x="16" y="122" width="428" height="28" fill="#E2E8F0" />

            {/* Yard Blocks (never driven over!) */}
            <rect
              x="28"
              y="62"
              width="164"
              height="52"
              rx="6"
              fill="#EFF6FF"
              stroke="#93C5FD"
              strokeWidth="1.4"
            />
            <text
              x="110"
              y="84"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#1D4ED8"
            >
              IMPORT BLOCK
            </text>
            <text
              x="110"
              y="98"
              textAnchor="middle"
              fontSize="7.5"
              fill="#3B82F6"
            >
              (No cutting through!)
            </text>

            <rect
              x="268"
              y="62"
              width="164"
              height="52"
              rx="6"
              fill="#ECFDF5"
              stroke="#6EE7B7"
              strokeWidth="1.4"
            />
            <text
              x="350"
              y="84"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#047857"
            >
              EXPORT BLOCK
            </text>
            <text
              x="350"
              y="98"
              textAnchor="middle"
              fontSize="7.5"
              fill="#059669"
            >
              Target drop bay
            </text>

            {/* Target bay marker */}
            <rect
              x="332"
              y="112"
              width="36"
              height="8"
              rx="2"
              fill={phase === 2 ? '#059669' : '#A7F3D0'}
            />

            {/* Label */}
            <text
              x="74"
              y="14"
              fontSize="8"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#475569"
            >
              QUAY APRON LANE
            </text>

            {/* Animated White-Cab ITV Tractor following 90° path */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(162px, 50px) rotate(90deg)'
                      : 'translate(278px, 100px)',
                transition: ease,
              }}
            >
              <g transform="translate(68, 35)">
                <rect
                  x="-24"
                  y="-10"
                  width="34"
                  height="20"
                  rx="3"
                  fill="#0284C7"
                  stroke="#0F172A"
                  strokeWidth="1"
                />
                <rect
                  x="11"
                  y="-10"
                  width="14"
                  height="20"
                  rx="3"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="1.2"
                />
                <rect x="18" y="-7" width="4" height="14" fill="#38BDF8" />
                <circle cx="15" cy="0" r="2.2" fill="#F59E0B" />
              </g>
            </g>
          </>
        )}

        {/* 4. 3D STACKING & REHANDLE TRAP */}
        {lessonId === 'stacking' && (
          <>
            {/* Left: BAD Stack (Buried urgent box) */}
            <rect
              x="22"
              y="22"
              width="192"
              height="128"
              rx="8"
              fill="#FFF1F2"
              stroke="#FDA4AF"
              strokeWidth="1.5"
            />
            <text
              x="118"
              y="38"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="#BE123C"
            >
              BAD: URGENT BOX BURIED
            </text>
            {/* Bottom urgent box */}
            <rect
              x="54"
              y="112"
              width="62"
              height="24"
              rx="3"
              fill="#E11D48"
            />
            <text
              x="85"
              y="127"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#FFFFFF"
            >
              DUE NOW!
            </text>
            {/* Top 2 blocking boxes */}
            <g
              style={{
                transform:
                  phase >= 1 ? 'translate(76px, 0px)' : 'translate(0px, 0px)',
                transition: ease,
              }}
            >
              <rect
                x="54"
                y="84"
                width="62"
                height="24"
                rx="3"
                fill="#64748B"
              />
              <text
                x="85"
                y="99"
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                LATER #1
              </text>
              <rect
                x="54"
                y="56"
                width="62"
                height="24"
                rx="3"
                fill="#475569"
              />
              <text
                x="85"
                y="71"
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                LATER #2
              </text>
            </g>
            {phase >= 1 && (
              <g>
                <rect
                  x="130"
                  y="44"
                  width="74"
                  height="16"
                  rx="8"
                  fill="#E11D48"
                />
                <text
                  x="167"
                  y="55"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  REHANDLE +2
                </text>
              </g>
            )}

            {/* Right: GOOD Stack (Departure-Aware) */}
            <rect
              x="246"
              y="22"
              width="192"
              height="128"
              rx="8"
              fill="#ECFDF5"
              stroke="#6EE7B7"
              strokeWidth="1.5"
            />
            <text
              x="342"
              y="38"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="#047857"
            >
              GOOD: URGENT ON TOP
            </text>
            <rect
              x="311"
              y="112"
              width="62"
              height="24"
              rx="3"
              fill="#64748B"
            />
            <text
              x="342"
              y="127"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#FFFFFF"
            >
              LATER #2
            </text>
            <rect
              x="311"
              y="84"
              width="62"
              height="24"
              rx="3"
              fill="#475569"
            />
            <text
              x="342"
              y="99"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#FFFFFF"
            >
              LATER #1
            </text>
            <g
              style={{
                transform:
                  phase === 2 ? 'translateY(-14px)' : 'translateY(0px)',
                transition: ease,
              }}
            >
              <rect
                x="311"
                y="56"
                width="62"
                height="24"
                rx="3"
                fill="#059669"
              />
              <text
                x="342"
                y="71"
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                DUE NOW!
              </text>
            </g>
            {phase === 2 && (
              <g>
                <rect
                  x="292"
                  y="138"
                  width="100"
                  height="16"
                  rx="8"
                  fill="#059669"
                />
                <text
                  x="342"
                  y="149"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  0 WASTED LIFTS
                </text>
              </g>
            )}
          </>
        )}

        {/* 5. DUAL-CYCLING STS CRANES */}
        {lessonId === 'dual_cycling' && (
          <>
            <rect x="0" y="108" width="180" height="57" fill="#BAE6FD" />
            <rect x="180" y="108" width="280" height="57" fill="#E2E8F0" />
            <path d="M24 102 L156 102 L148 130 L32 130 Z" fill="#0F172A" />
            <line
              x1="60"
              y1="30"
              x2="380"
              y2="30"
              stroke="#0D9488"
              strokeWidth="5"
            />
            <polygon
              points="190,30 220,30 236,108 174,108"
              fill="none"
              stroke="#0D9488"
              strokeWidth="4"
            />

            {/* Import box (blue) descending */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(140px, 34px)'
                      : 'translate(220px, 34px)',
                transition: ease,
              }}
            >
              <rect
                x="76"
                y="62"
                width="48"
                height="22"
                rx="3"
                fill="#0284C7"
              />
              <text
                x="100"
                y="76"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#FFFFFF"
              >
                IMPORT
              </text>
            </g>

            {/* Export box (green) going BACK on the same swing */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translate(0px, 0px)'
                    : phase === 1
                      ? 'translate(-56px, -28px)'
                      : 'translate(-226px, -22px)',
                transition: ease,
              }}
            >
              <rect
                x="286"
                y="96"
                width="48"
                height="22"
                rx="3"
                fill="#059669"
              />
              <text
                x="310"
                y="110"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#FFFFFF"
              >
                EXPORT
              </text>
            </g>

            {/* Efficiency Badge */}
            <g style={{ opacity: phase === 2 ? 1 : 0.2, transition: ease }}>
              <rect
                x="148"
                y="132"
                width="164"
                height="22"
                rx="11"
                fill="#0D9488"
              />
              <text
                x="230"
                y="146"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#FFFFFF"
              >
                +2 MOVES / 1 SWING
              </text>
            </g>
          </>
        )}

        {/* 6. REEFERS, HAZMAT & CUSTOMS EDI DLQ */}
        {lessonId === 'reefer_customs' && (
          <>
            {/* Reefer Block */}
            <rect
              x="24"
              y="26"
              width="136"
              height="112"
              rx="8"
              fill={phase === 1 ? '#FFE4E6' : '#ECFEFF'}
              stroke={phase === 1 ? '#E11D48' : '#06B6D4'}
              strokeWidth="2"
            />
            <text
              x="92"
              y="46"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill={phase === 1 ? '#BE123C' : '#0E7490'}
            >
              {phase === 1 ? 'REEFER · PWR OFF' : 'REEFER · PWR ON'}
            </text>
            <rect
              x="44"
              y="62"
              width="96"
              height="34"
              rx="5"
              fill={phase === 1 ? '#E11D48' : '#0891B2'}
            />
            <text
              x="92"
              y="83"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#FFFFFF"
            >
              {phase === 1 ? '-11.2°C !' : '-18.5°C *'}
            </text>
            <text
              x="92"
              y="120"
              textAnchor="middle"
              fontSize="8"
              fontWeight="600"
              fill={phase === 1 ? '#BE123C' : '#0E7490'}
            >
              {phase === 1 ? 'Alarm! Click RESTORE' : 'Cold Chain Safe'}
            </text>

            {/* Hazmat Block */}
            <rect
              x="176"
              y="26"
              width="108"
              height="112"
              rx="8"
              fill="#FFFBEB"
              stroke="#F59E0B"
              strokeWidth="1.5"
            />
            <text
              x="230"
              y="46"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="#B45309"
            >
              HAZMAT ZONE
            </text>
            <rect
              x="194"
              y="64"
              width="72"
              height="30"
              rx="4"
              fill="#D97706"
            />
            <text
              x="230"
              y="82"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#FFFFFF"
            >
              ! ISOLATED
            </text>
            <text
              x="230"
              y="118"
              textAnchor="middle"
              fontSize="7.5"
              fill="#92400E"
            >
              Safe separation
            </text>

            {/* Customs EDI Hub */}
            <rect
              x="300"
              y="26"
              width="136"
              height="112"
              rx="8"
              fill={phase === 1 ? '#FFF1F2' : '#EEF2FF'}
              stroke={phase === 1 ? '#E11D48' : '#6366F1'}
              strokeWidth="2"
            />
            <text
              x="368"
              y="46"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill={phase === 1 ? '#BE123C' : '#3730A3'}
            >
              {phase === 1 ? 'EDI OFFLINE' : 'CUSTOMS EDI HUB'}
            </text>
            <rect
              x="318"
              y="64"
              width="100"
              height="28"
              rx="5"
              fill={phase === 1 ? '#E11D48' : '#059669'}
            />
            <text
              x="368"
              y="81"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {phase === 1
                ? 'QUEUED → DLQ'
                : phase === 2
                  ? 'RECOVERED ✓'
                  : 'CLEARED LIVE'}
            </text>
            <text
              x="368"
              y="118"
              textAnchor="middle"
              fontSize="7.5"
              fill="#475569"
            >
              {phase === 2 ? '0 lost clearances' : 'Idempotent Retry'}
            </text>
          </>
        )}

        {/* 7. GATEHOUSE OCR, DRAYAGE & INTERMODAL RAIL */}
        {lessonId === 'gate_rail' && (
          <>
            {/* Rail Spur */}
            <rect x="0" y="24" width="460" height="36" fill="#CBD5E1" />
            <line
              x1="0"
              y1="36"
              x2="460"
              y2="36"
              stroke="#475569"
              strokeWidth="1.4"
            />
            <line
              x1="0"
              y1="48"
              x2="460"
              y2="48"
              stroke="#475569"
              strokeWidth="1.4"
            />
            <text
              x="12"
              y="18"
              fontSize="7.8"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#334155"
            >
              INTERMODAL RAIL SPUR
            </text>
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translateX(-40px)'
                    : phase === 1
                      ? 'translateX(40px)'
                      : 'translateX(210px)',
                transition: ease,
              }}
            >
              <rect
                x="70"
                y="29"
                width="124"
                height="26"
                rx="3"
                fill="#334155"
              />
              <rect
                x="76"
                y="33"
                width="26"
                height="18"
                rx="2"
                fill="#0284C7"
              />
              <rect
                x="106"
                y="33"
                width="26"
                height="18"
                rx="2"
                fill="#0D9488"
              />
              <rect
                x="136"
                y="33"
                width="26"
                height="18"
                rx="2"
                fill="#F59E0B"
              />
              <rect
                x="166"
                y="31"
                width="24"
                height="22"
                rx="2"
                fill="#0F172A"
              />
            </g>

            {/* OCR Gatehouse */}
            <rect x="0" y="92" width="460" height="73" fill="#E2E8F0" />
            <line
              x1="0"
              y1="142"
              x2="460"
              y2="142"
              stroke="#FFFFFF"
              strokeDasharray="8 6"
              strokeWidth="1.6"
            />
            {[100, 220, 340].map((gx, idx) => (
              <g key={gx}>
                <rect
                  x={gx}
                  y="78"
                  width="54"
                  height="28"
                  rx="4"
                  fill="#FFFFFF"
                  stroke="#64748B"
                  strokeWidth="1.5"
                />
                <circle
                  cx={gx + 10}
                  cy="92"
                  r="3"
                  fill={phase === 1 && idx === 1 ? '#10B981' : '#94A3B8'}
                />
                <text
                  x={gx + 32}
                  y="95"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#1E293B"
                >
                  G{idx + 1} OCR
                </text>
              </g>
            ))}

            {/* Animated Drayage Semi-Truck */}
            <g
              style={{
                transform:
                  phase === 0
                    ? 'translateX(0px)'
                    : phase === 1
                      ? 'translateX(160px)'
                      : 'translateX(330px)',
                transition: ease,
              }}
            >
              <rect
                x="24"
                y="124"
                width="48"
                height="20"
                rx="3"
                fill="#0D9488"
                stroke="#0F172A"
                strokeWidth="1"
              />
              <rect
                x="73"
                y="126"
                width="18"
                height="16"
                rx="3"
                fill="#0F172A"
              />
            </g>

            {/* TAS badge */}
            <rect
              x="348"
              y="112"
              width="98"
              height="18"
              rx="9"
              fill={phase === 2 ? '#059669' : '#4F46E5'}
            />
            <text
              x="397"
              y="124"
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {phase === 2 ? 'FLOW SMOOTH ✓' : 'TAS SLOTS: ON'}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

export function PortTutorialsPanel({
  initialLessonId = 'berthing',
  onLaunchMission,
  onLaunchSandbox,
}: PortTutorialsPanelProps) {
  const [selectedId, setSelectedId] = useState<PortLessonId>(initialLessonId);
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    setSelectedId(initialLessonId);
    setPhase(0);
    setPlaying(true);
  }, [initialLessonId]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPhase((p) => ((p + 1) % 3) as 0 | 1 | 2);
    }, 2700);
    return () => window.clearInterval(id);
  }, [playing, selectedId]);

  const currentIndex = Math.max(
    0,
    PORT_LESSONS.findIndex((l) => l.id === selectedId)
  );
  const lesson = PORT_LESSONS[currentIndex];

  const selectLesson = (id: PortLessonId) => {
    setSelectedId(id);
    setPhase(0);
    setPlaying(true);
  };

  return (
    <div className="space-y-4">
      {/* Horizontal 7-Step Lesson Selector */}
      <div className="flex flex-wrap gap-1.5">
        {PORT_LESSONS.map((l) => {
          const active = l.id === lesson.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => selectLesson(l.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? 'border-cyan-600 bg-cyan-600 text-white shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-cyan-300 hover:text-cyan-800'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9.5px] font-bold ${
                  active
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {l.stepNumber}
              </span>
              <span className="truncate">{l.simpleTitle.split(' ').slice(0, 2).join(' ')}</span>
            </button>
          );
        })}
      </div>

      {/* Main Lesson Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10.5px] font-bold text-cyan-700">
                STEP {lesson.stepNumber} OF {PORT_LESSONS.length}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                <Tag className="h-2.5 w-2.5 text-cyan-600" />
                Industry term: {lesson.industryTerm}
              </span>
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900">
              {lesson.simpleTitle}
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
              {lesson.plainSummary}
            </p>
          </div>
        </div>

        {/* Animated SVG Stage */}
        <div className="mt-3">
          <PortLessonAnimation lessonId={lesson.id} phase={phase} />
        </div>

        {/* Playback & Step Caption Bar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              {playing ? (
                <>
                  <Pause className="h-3 w-3" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" /> Play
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
                      ? 'bg-cyan-600 text-white'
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
              <HelpCircle className="h-3.5 w-3.5 text-cyan-600" />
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

      {/* Prev / Next + Launch CTAs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() =>
              selectLesson(PORT_LESSONS[Math.max(0, currentIndex - 1)].id)
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Prev Lesson
          </button>
          <button
            type="button"
            disabled={currentIndex === PORT_LESSONS.length - 1}
            onClick={() =>
              selectLesson(
                PORT_LESSONS[
                  Math.min(PORT_LESSONS.length - 1, currentIndex + 1)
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
          {onLaunchSandbox && (
            <button
              type="button"
              onClick={onLaunchSandbox}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Open Port Sandbox
            </button>
          )}
          {onLaunchMission && (
            <button
              type="button"
              onClick={() => onLaunchMission(lesson.missionId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-cyan-700"
            >
              <Play className="h-3.5 w-3.5" />
              Try in Port Mission P{lesson.missionId}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
