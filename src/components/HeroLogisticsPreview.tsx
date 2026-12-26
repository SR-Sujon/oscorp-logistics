import { ArrowRight, Play } from 'lucide-react';
import { useInView } from '../utils/useInView';

interface HeroLogisticsPreviewProps {
  nextMissionId: number;
  onPlay: () => void;
}

export function HeroLogisticsPreview({
  nextMissionId,
  onPlay,
}: HeroLogisticsPreviewProps) {
  const { ref, inView } = useInView('80px');
  return (
    <div
      ref={ref}
      onClick={onPlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPlay();
        }
      }}
      className={`group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow-md focus:ring-2 focus:ring-blue-500 focus:outline-none ${inView ? '' : 'svg-anim-paused'}`}
    >
      {/* Top Preview Window Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="anim-ping-soft absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="font-mono text-[11px] font-semibold tracking-wide text-slate-700">
            LIVE OPERATIONS PREVIEW · 48×28 TWIN
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 transition-colors group-hover:bg-blue-600 group-hover:text-white">
          <Play className="h-3 w-3" />
          Take Command (M{nextMissionId})
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>

      {/* Animated SVG Warehouse Blueprint */}
      <div className="bg-slate-50/60 p-3">
        <svg
          viewBox="0 0 520 264"
          className="h-auto w-full rounded-xl border border-slate-200 bg-white"
          aria-label="Animated warehouse logistics simulation preview"
        >
          {/* West & East Truck Yards */}
          <rect x="0" y="0" width="68" height="264" fill="#EEF2F6" />
          <rect x="452" y="0" width="68" height="264" fill="#EEF2F6" />
          <line
            x1="34"
            y1="14"
            x2="34"
            y2="250"
            stroke="#CBD5E1"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <line
            x1="486"
            y1="14"
            x2="486"
            y2="250"
            stroke="#CBD5E1"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />

          {/* Warehouse Perimeter Slab */}
          <rect
            x="68"
            y="8"
            width="384"
            height="248"
            rx="6"
            fill="#F8FAFC"
            stroke="#94A3B8"
            strokeWidth="1.2"
          />

          {/* Zone Background Tints */}
          <rect x="74" y="24" width="46" height="222" fill="#EFF6FF" opacity="0.65" />
          <rect x="126" y="24" width="66" height="222" fill="#F8FAFC" />
          <rect x="198" y="24" width="84" height="222" fill="#F0FDFA" opacity="0.6" />
          <rect x="288" y="24" width="84" height="222" fill="#EFF6FF" opacity="0.65" />
          <rect x="378" y="24" width="66" height="222" fill="#FFFBEB" opacity="0.6" />

          {/* Zone Labels */}
          <g
            fontFamily="Inter, sans-serif"
            fontSize="8"
            fontWeight="700"
            fill="#64748B"
            textAnchor="middle"
          >
            <text x="34" y="16">INBOUND</text>
            <text x="159" y="19">ZONE C</text>
            <text x="240" y="19">ZONE B</text>
            <text x="330" y="19">ZONE A · FAST</text>
            <text x="411" y="19">PACK & DOCK</text>
            <text x="486" y="16">DISPATCH</text>
          </g>

          {/* Inbound Bays (West) */}
          <rect
            x="68"
            y="50"
            width="18"
            height="44"
            rx="4"
            fill="#EEF2FF"
            stroke="#6366F1"
            strokeWidth="1.2"
          />
          <text
            x="77"
            y="75"
            fontFamily="JetBrains Mono, monospace"
            fontSize="7"
            fontWeight="700"
            fill="#4338CA"
            textAnchor="middle"
          >
            INB1
          </text>
          <rect
            x="68"
            y="168"
            width="18"
            height="44"
            rx="4"
            fill="#EEF2FF"
            stroke="#6366F1"
            strokeWidth="1.2"
          />
          <text
            x="77"
            y="193"
            fontFamily="JetBrains Mono, monospace"
            fontSize="7"
            fontWeight="700"
            fill="#4338CA"
            textAnchor="middle"
          >
            INB2
          </text>

          {/* Storage Rack Blocks (Top & Bottom Wings) */}
          {[
            { x: 140, color: '#64748B' },
            { x: 162, color: '#64748B' },
            { x: 214, color: '#0D9488' },
            { x: 236, color: '#0D9488' },
            { x: 260, color: '#0D9488' },
            { x: 304, color: '#2563EB' },
            { x: 326, color: '#2563EB' },
            { x: 350, color: '#2563EB' },
          ].map((col, ci) => (
            <g key={col.x}>
              {[42, 60, 78, 96, 152, 170, 188, 206].map((ry, ri) => (
                <g key={`${ci}-${ri}`}>
                  <rect
                    x={col.x}
                    y={ry}
                    width="14"
                    height="13"
                    rx="2.5"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="0.9"
                  />
                  <rect
                    x={col.x + 1.5}
                    y={ry + 1.5}
                    width="11"
                    height="3"
                    rx="1"
                    fill={col.color}
                  />
                </g>
              ))}
            </g>
          ))}

          {/* Animated A* Route Trails */}
          <path
            d="M 382 72 L 270 72 L 270 116 L 382 116"
            fill="none"
            stroke="#2563EB"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeDasharray="5 4"
            className="anim-dash"
          />
          <path
            d="M 382 178 L 214 178 L 214 136 L 382 136"
            fill="none"
            stroke="#0D9488"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeDasharray="5 4"
            className="anim-dash"
          />

          {/* Pack Stations */}
          {[58, 108, 156, 204].map((py, idx) => (
            <g key={py}>
              <rect
                x="384"
                y={py}
                width="30"
                height="18"
                rx="4"
                fill="#FFFFFF"
                stroke="#D97706"
                strokeWidth="1.2"
              />
              <text
                x="399"
                y={py + 10.5}
                fontFamily="JetBrains Mono, monospace"
                fontSize="6.5"
                fontWeight="700"
                fill="#0F172A"
                textAnchor="middle"
              >
                PK{idx + 1}
              </text>
            </g>
          ))}

          {/* Outbound Docks (East) */}
          {[
            { y: 50, h: 42, label: 'EXP', color: '#2563EB' },
            { y: 112, h: 42, label: 'GND', color: '#0D9488' },
            { y: 174, h: 42, label: 'LTL', color: '#475569' },
          ].map((dock) => (
            <g key={dock.label}>
              <rect
                x="434"
                y={dock.y}
                width="18"
                height={dock.h}
                rx="4"
                fill="#FFFFFF"
                stroke={dock.color}
                strokeWidth="1.3"
              />
              <text
                x="443"
                y={dock.y + dock.h / 2 + 2.5}
                fontFamily="JetBrains Mono, monospace"
                fontSize="7"
                fontWeight="700"
                fill={dock.color}
                textAnchor="middle"
              >
                {dock.label}
              </text>
            </g>
          ))}

          {/* Animated Inbound Supply Semi (West Yard -> INB1) */}
          <g className="anim-truck-in">
            <rect
              x="12"
              y="58"
              width="38"
              height="24"
              rx="4"
              fill="#FFFFFF"
              stroke="#4F46E5"
              strokeWidth="1.4"
            />
            <rect x="50" y="60" width="12" height="20" rx="3" fill="#4F46E5" />
            <text
              x="31"
              y="72"
              fontFamily="JetBrains Mono, monospace"
              fontSize="7"
              fontWeight="700"
              fill="#3730A3"
              textAnchor="middle"
            >
              SUP-01
            </text>
          </g>

          {/* Animated Outbound Express Van (EXP -> East Yard) */}
          <g className="anim-truck-out">
            <rect x="458" y="60" width="11" height="20" rx="3" fill="#2563EB" />
            <rect
              x="469"
              y="58"
              width="36"
              height="24"
              rx="4"
              fill="#FFFFFF"
              stroke="#2563EB"
              strokeWidth="1.4"
            />
            <text
              x="487"
              y="72"
              fontFamily="JetBrains Mono, monospace"
              fontSize="7"
              fontWeight="700"
              fill="#1E40AF"
              textAnchor="middle"
            >
              EXP-02
            </text>
          </g>

          {/* Animated Outbound Ground Box Truck (GND -> East Yard) */}
          <g className="anim-truck-out-delay">
            <rect x="458" y="122" width="11" height="20" rx="3" fill="#0D9488" />
            <rect
              x="469"
              y="120"
              width="36"
              height="24"
              rx="4"
              fill="#FFFFFF"
              stroke="#0D9488"
              strokeWidth="1.4"
            />
            <text
              x="487"
              y="134"
              fontFamily="JetBrains Mono, monospace"
              fontSize="7"
              fontWeight="700"
              fill="#115E59"
              textAnchor="middle"
            >
              GND-04
            </text>
          </g>

          {/* Animated Fleet Workers */}
          <g className="anim-picker-a">
            <circle cx="378" cy="72" r="8" fill="#FFFFFF" />
            <circle cx="378" cy="72" r="6" fill="#2563EB" />
            <circle cx="383" cy="67" r="2.5" fill="#F59E0B" />
          </g>

          <g className="anim-amr-b">
            <rect
              x="372"
              y="170"
              width="15"
              height="15"
              rx="4"
              fill="#FFFFFF"
            />
            <rect
              x="374"
              y="172"
              width="11"
              height="11"
              rx="3"
              fill="#0D9488"
            />
          </g>

          <g className="anim-amr-c">
            <rect
              x="368"
              y="208"
              width="15"
              height="15"
              rx="4"
              fill="#FFFFFF"
            />
            <rect
              x="370"
              y="210"
              width="11"
              height="11"
              rx="3"
              fill="#0D9488"
            />
          </g>
        </svg>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="grid grid-cols-4 divide-x divide-slate-200 border-t border-slate-200 bg-white text-center">
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-blue-600">1,420+</div>
          <div className="text-[10px] font-medium text-slate-500">Target UPH</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-emerald-600">98.6%</div>
          <div className="text-[10px] font-medium text-slate-500">On-Time SLA</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-slate-800">5 Maps</div>
          <div className="text-[10px] font-medium text-slate-500">120–192 Bins</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-rose-600">10 Shifts</div>
          <div className="text-[10px] font-medium text-slate-500">90s → 300s</div>
        </div>
      </div>
    </div>
  );
}
