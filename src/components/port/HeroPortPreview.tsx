import { ArrowRight, Play } from 'lucide-react';
import { useInView } from '../../utils/useInView';

interface HeroPortPreviewProps {
  nextMissionId: number;
  onPlay: () => void;
}

export function HeroPortPreview({
  nextMissionId,
  onPlay,
}: HeroPortPreviewProps) {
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
      className={`group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-cyan-400 hover:shadow-md focus:ring-2 focus:ring-cyan-500 focus:outline-none ${inView ? '' : 'svg-anim-paused'}`}
    >
      {/* Top Preview Window Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="anim-ping-soft absolute inline-flex h-full w-full rounded-full bg-cyan-400" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-600" />
          </span>
          <span className="font-mono text-[10.5px] font-semibold tracking-wide text-slate-700">
            56×36 PORT TOS TWIN
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[10.5px] font-semibold text-cyan-800 transition-colors group-hover:bg-cyan-600 group-hover:text-white">
          <Play className="h-3 w-3" />
          Play P{nextMissionId}
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>

      {/* Animated SVG Container Port Blueprint (Two-Lane Fairway + Berth Pockets) */}
      <div className="bg-slate-50/60 p-2.5">
        <svg
          viewBox="0 0 520 264"
          className="h-auto w-full rounded-xl border border-slate-200 bg-white"
          aria-label="Animated container port terminal simulation preview"
        >
          {/* Outer One-Way Fairway */}
          <rect x="0" y="0" width="520" height="32" fill="#BAE6FD" />
          <line x1="0" y1="32" x2="520" y2="32" stroke="#0284C7" strokeWidth="1" strokeDasharray="8 6" className="anim-dash" />
          <text x="10" y="13" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#0369A1" fontWeight="700">
            OUTER FAIRWAY · ONE-WAY EAST ▸
          </text>

          {/* Berth Pockets */}
          <rect x="0" y="32" width="520" height="38" fill="#E0F2FE" />
          <rect x="26" y="36" width="212" height="30" fill="none" stroke="#38BDF8" strokeWidth="1" />
          <rect x="282" y="36" width="212" height="30" fill="none" stroke="#38BDF8" strokeWidth="1" />

          {/* Moving Ship in Fairway (never collides with berthed ships!) */}
          <g className="anim-port-truck">
            <path d="M180 12 L252 12 L262 19 L252 26 L180 26 Z" fill="#0F172A" />
            <rect x="184" y="15" width="12" height="8" rx="1" fill="#FFFFFF" />
            <rect x="200" y="15" width="14" height="8" rx="1" fill="#0284C7" />
            <rect x="218" y="15" width="14" height="8" rx="1" fill="#0D9488" />
            <rect x="236" y="15" width="12" height="8" rx="1" fill="#F59E0B" />
          </g>

          {/* Berthed Ship 1 */}
          <g className="anim-vessel-float">
            <path d="M40 40 L206 40 L220 51 L206 62 L40 62 Z" fill="#0F172A" />
            <rect x="46" y="43" width="18" height="16" rx="2" fill="#FFFFFF" />
            <rect x="70" y="43" width="18" height="7" rx="1" fill="#0284C7" />
            <rect x="91" y="43" width="18" height="7" rx="1" fill="#0891B2" />
            <rect x="112" y="43" width="18" height="7" rx="1" fill="#0284C7" />
            <rect x="133" y="43" width="18" height="7" rx="1" fill="#0891B2" />
            <rect x="70" y="52" width="18" height="7" rx="1" fill="#059669" />
            <rect x="91" y="52" width="18" height="7" rx="1" fill="#0D9488" />
            <rect x="112" y="52" width="18" height="7" rx="1" fill="#059669" />
            <rect x="133" y="52" width="18" height="7" rx="1" fill="#0D9488" />
          </g>

          {/* Berthed Ship 2 */}
          <g className="anim-vessel-float">
            <path d="M298 40 L464 40 L478 51 L464 62 L298 62 Z" fill="#0F172A" />
            <rect x="304" y="43" width="18" height="16" rx="2" fill="#FFFFFF" />
            <rect x="328" y="43" width="18" height="7" rx="1" fill="#0284C7" />
            <rect x="349" y="43" width="18" height="7" rx="1" fill="#0D9488" />
            <rect x="370" y="43" width="18" height="7" rx="1" fill="#0891B2" />
            <rect x="391" y="43" width="18" height="7" rx="1" fill="#0284C7" />
            <rect x="328" y="52" width="18" height="7" rx="1" fill="#0D9488" />
            <rect x="349" y="52" width="18" height="7" rx="1" fill="#059669" />
            <rect x="370" y="52" width="18" height="7" rx="1" fill="#0D9488" />
            <rect x="391" y="52" width="18" height="7" rx="1" fill="#059669" />
          </g>

          {/* Quay Wall & Apron Road */}
          <rect x="0" y="70" width="520" height="10" fill="#CBD5E1" />
          <rect x="0" y="80" width="520" height="28" fill="#E2E8F0" />
          <line x1="0" y1="94" x2="520" y2="94" stroke="#94A3B8" strokeWidth="1" strokeDasharray="8 8" className="anim-dash" />
          <text x="12" y="89" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#475569" fontWeight="700">
            QUAY APRON · ITV / AGV LANE
          </text>

          {/* STS Cranes (Lattice Style) */}
          <g className="anim-sts-crane">
            <rect x="108" y="34" width="8" height="52" fill="#FFFFFF" fillOpacity="0.65" stroke="#EA580C" strokeWidth="1.6" />
            <rect x="103" y="70" width="18" height="9" rx="2" fill="#EA580C" />
          </g>
          <g className="anim-sts-crane">
            <rect x="366" y="34" width="8" height="52" fill="#FFFFFF" fillOpacity="0.65" stroke="#EA580C" strokeWidth="1.6" />
            <rect x="361" y="70" width="18" height="9" rx="2" fill="#EA580C" />
          </g>

          {/* Container Yard, Perimeter Road, Mid-Yard Boulevard & Vertical Cross-Avenue */}
          <rect x="0" y="108" width="520" height="94" fill="#F8FAFC" />
          <rect x="4" y="108" width="16" height="94" fill="#E2E8F0" />
          <rect x="4" y="150" width="512" height="10" fill="#E2E8F0" />
          <rect x="249" y="108" width="22" height="94" fill="#E2E8F0" />
          <line x1="260" y1="108" x2="260" y2="202" stroke="#94A3B8" strokeWidth="1" strokeDasharray="5 5" />

          {/* Import Block */}
          <rect x="24" y="114" width="214" height="36" rx="4" fill="#EFF6FF" stroke="#93C5FD" />
          <text x="32" y="124" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#1D4ED8" fontWeight="700">
            IMPORT BLOCK · T1–T4
          </text>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`imp-${i}`} x={32 + i * 32} y="129" width="25" height="14" rx="2" fill={i % 2 === 0 ? '#0284C7' : '#2563EB'} />
          ))}

          {/* Export Block */}
          <rect x="282" y="114" width="214" height="36" rx="4" fill="#ECFDF5" stroke="#6EE7B7" />
          <text x="290" y="124" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#047857" fontWeight="700">
            EXPORT BLOCK · DUAL-CYCLE
          </text>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`exp-${i}`} x={290 + i * 32} y="129" width="25" height="14" rx="2" fill={i % 2 === 0 ? '#0D9488' : '#059669'} />
          ))}

          {/* Reefer & Hazmat Blocks */}
          <rect x="24" y="160" width="214" height="34" rx="4" fill="#ECFEFF" stroke="#67E8F9" />
          <text x="32" y="170" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#0E7490" fontWeight="700">
            REEFER YARD · -18°C PWR ON
          </text>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`rf-${i}`} x={32 + i * 32} y="175" width="25" height="12" rx="2" fill="#0891B2" />
          ))}

          <rect x="282" y="160" width="214" height="34" rx="4" fill="#FFFBEB" stroke="#FCD34D" />
          <text x="290" y="170" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#B45309" fontWeight="700">
            HAZMAT &amp; INTERMODAL BUFFER
          </text>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={`hz-${i}`} x={290 + i * 38} y="175" width="30" height="12" rx="2" fill="#D97706" />
          ))}

          {/* ITV Tractor centered at (0,0) so cab always leads forward around turns */}
          <g className="anim-itv-loop">
            <rect x="-13" y="-5" width="12" height="10" rx="2" fill="#334155" />
            <rect x="-12" y="-3.5" width="10" height="7" rx="1" fill="#0284C7" />
            <rect x="0" y="-5" width="8" height="10" rx="2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
            <rect x="4" y="-3" width="3" height="6" rx="0.6" fill="#38BDF8" />
          </g>

          {/* Rail Spur */}
          <rect x="0" y="202" width="520" height="18" fill="#CBD5E1" />
          <line x1="0" y1="208" x2="520" y2="208" stroke="#475569" strokeWidth="1.2" />
          <line x1="0" y1="214" x2="520" y2="214" stroke="#475569" strokeWidth="1.2" />
          <rect x="190" y="205" width="128" height="12" rx="2" fill="#334155" />
          <rect x="196" y="207" width="22" height="8" rx="1" fill="#0284C7" />
          <rect x="222" y="207" width="22" height="8" rx="1" fill="#0D9488" />
          <rect x="248" y="207" width="22" height="8" rx="1" fill="#F59E0B" />
          <rect x="294" y="206" width="22" height="10" rx="2" fill="#0F172A" />

          {/* Gatehouse & Drayage Highway */}
          <rect x="0" y="220" width="520" height="44" fill="#E2E8F0" />
          <line x1="0" y1="248" x2="520" y2="248" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="8 8" />
          {[68, 160, 252, 344].map((gx, i) => (
            <g key={`gate-${gx}`}>
              <rect x={gx} y="225" width="40" height="13" rx="3" fill="#FFFFFF" stroke="#64748B" />
              <text x={gx + 20} y="234" textAnchor="middle" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fill="#334155" fontWeight="700">
                G{i + 1} OCR
              </text>
            </g>
          ))}
          <rect x="434" y="224" width="70" height="16" rx="3" fill="#EEF2FF" stroke="#6366F1" />
          <text x="469" y="234.5" textAnchor="middle" fontSize="6.4" fontFamily="JetBrains Mono, monospace" fill="#3730A3" fontWeight="700">
            EDI HUB
          </text>
        </svg>
      </div>

      {/* Bottom Telemetry Strip (exact parity with HeroLogisticsPreview) */}
      <div className="grid grid-cols-4 divide-x divide-slate-200 border-t border-slate-200 bg-white text-center">
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-cyan-700">60+</div>
          <div className="text-[10px] font-medium text-slate-500">Target GMPH</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-emerald-600">95%+</div>
          <div className="text-[10px] font-medium text-slate-500">Berth SLA</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-slate-800">4 Maps</div>
          <div className="text-[10px] font-medium text-slate-500">4–5 Tier Stacks</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-cyan-700">6 Shifts</div>
          <div className="text-[10px] font-medium text-slate-500">110s → 240s</div>
        </div>
      </div>
    </div>
  );
}
