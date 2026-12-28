import { ArrowRight, Play } from 'lucide-react';
import { useInView } from '../../utils/useInView';

interface HeroAirCargoPreviewProps {
  nextMissionId: number;
  onPlay: () => void;
}

export function HeroAirCargoPreview({
  nextMissionId,
  onPlay,
}: HeroAirCargoPreviewProps) {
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
      className={`group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-indigo-400 hover:shadow-md focus:ring-2 focus:ring-indigo-500 focus:outline-none ${inView ? '' : 'svg-anim-paused'}`}
    >
      {/* Top Preview Window Bar (exact parity with HeroPortPreview) */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="anim-ping-soft absolute inline-flex h-full w-full rounded-full bg-indigo-400" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-indigo-600" />
          </span>
          <span className="font-mono text-[10.5px] font-semibold tracking-wide text-slate-700">
            60×38 AIR CMS TWIN
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-800 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
          <Play className="h-3 w-3" />
          Play A{nextMissionId}
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>

      {/* Animated SVG Air Cargo Terminal Blueprint (520x264 exact aspect parity) */}
      <div className="bg-slate-50/60 p-2.5">
        <svg
          viewBox="0 0 520 264"
          className="h-auto w-full rounded-xl border border-slate-200 bg-white"
          aria-label="Animated air cargo terminal simulation preview"
        >
          {/* Active One-Way Taxiway */}
          <rect x="0" y="0" width="520" height="30" fill="#475569" />
          <line
            x1="0"
            y1="15"
            x2="520"
            y2="15"
            stroke="#FBBF24"
            strokeWidth="1.4"
            strokeDasharray="10 8"
            className="anim-dash"
          />
          <text
            x="10"
            y="11"
            fontSize="6.8"
            fontFamily="JetBrains Mono, monospace"
            fill="#FDE68A"
            fontWeight="700"
          >
            ACTIVE TAXIWAY · ONE-WAY EAST ▸
          </text>

          {/* Hold-Short Line */}
          <line x1="0" y1="30" x2="520" y2="30" stroke="#F59E0B" strokeWidth="1.8" />

          {/* Apron Stands */}
          <rect x="0" y="31" width="520" height="54" fill="#CBD5E1" />
          <rect
            x="24"
            y="35"
            width="218"
            height="46"
            rx="4"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="1.1"
            strokeDasharray="5 4"
          />
          <rect
            x="278"
            y="35"
            width="218"
            height="46"
            rx="4"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="1.1"
            strokeDasharray="5 4"
          />
          <text x="32" y="44" fontSize="6.6" fontFamily="JetBrains Mono, monospace" fill="#334155" fontWeight="700">
            STAND S1 · B777F
          </text>
          <text x="286" y="44" fontSize="6.6" fontFamily="JetBrains Mono, monospace" fill="#334155" fontWeight="700">
            STAND S2 · B747-8F
          </text>

          {/* Freighter 1 (Stand S1) */}
          <g className="anim-plane-glide">
            <path d="M98 58 L138 38 L152 38 L128 58 L152 78 L138 78 Z" fill="#E2E8F0" stroke="#334155" strokeWidth="1" />
            <rect x="84" y="51" width="102" height="14" rx="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="92" y="55" width="60" height="5" rx="2" fill="#4F46E5" />
            <circle cx="179" cy="58" r="2.6" fill="#0EA5E9" />
            <rect x="130" y="41" width="12" height="4.5" rx="1.5" fill="#475569" />
            <rect x="130" y="70" width="12" height="4.5" rx="1.5" fill="#475569" />
          </g>

          {/* Freighter 2 (Stand S2) */}
          <g className="anim-vessel-float">
            <path d="M352 58 L394 37 L408 37 L384 58 L408 79 L394 79 Z" fill="#E2E8F0" stroke="#334155" strokeWidth="1" />
            <rect x="336" y="51" width="108" height="14" rx="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
            <rect x="344" y="55" width="64" height="5" rx="2" fill="#0284C7" />
            <circle cx="437" cy="58" r="2.6" fill="#0EA5E9" />
            <rect x="384" y="40" width="11" height="4" rx="1.5" fill="#475569" />
            <rect x="384" y="72" width="11" height="4" rx="1.5" fill="#475569" />
          </g>

          {/* MDL & LDL Loaders */}
          <rect x="104" y="71" width="16" height="11" rx="2" fill="#EA580C" stroke="#7C2D12" strokeWidth="0.9" />
          <rect x="156" y="71" width="14" height="11" rx="2" fill="#D97706" stroke="#78350F" strokeWidth="0.9" />
          <rect x="358" y="71" width="16" height="11" rx="2" fill="#EA580C" stroke="#7C2D12" strokeWidth="0.9" />
          <rect x="410" y="71" width="14" height="11" rx="2" fill="#D97706" stroke="#78350F" strokeWidth="0.9" />

          {/* Airside GSE Roadway */}
          <rect x="0" y="85" width="520" height="26" fill="#E2E8F0" />
          <line x1="0" y1="98" x2="520" y2="98" stroke="#94A3B8" strokeWidth="1" strokeDasharray="8 8" className="anim-dash" />
          <text x="12" y="94" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#475569" fontWeight="700">
            AIRSIDE GSE ROADWAY · ULD DOLLY TRAINS
          </text>

          {/* Animated Dolly Train */}
          <g className="anim-dolly-run">
            <rect x="18" y="12" width="14" height="9" rx="2" fill="#312E81" />
            <rect x="35" y="12" width="15" height="9" rx="1.5" fill="#0284C7" stroke="#0F172A" strokeWidth="0.7" />
            <rect x="53" y="12" width="15" height="9" rx="1.5" fill="#06B6D4" stroke="#0F172A" strokeWidth="0.7" />
          </g>

          {/* Cutaway Cargo Terminal Building (CTB) */}
          <rect x="16" y="113" width="488" height="106" rx="6" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.4" />

          {/* CEIV Pharma Cold Room */}
          <rect x="26" y="121" width="110" height="52" rx="4" fill="#ECFEFF" stroke="#0891B2" strokeWidth="1.2" />
          <text x="34" y="132" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#0E7490" fontWeight="700">
            CEIV PHARMA · +4.0°C
          </text>
          {[0, 1, 2].map((i) => (
            <rect key={`rkn-${i}`} x={34 + i * 32} y="138" width="24" height="13" rx="2" fill="#06B6D4" />
          ))}
          {[0, 1, 2].map((i) => (
            <rect key={`rkn2-${i}`} x={34 + i * 32} y="155" width="24" height="12" rx="2" fill="#0891B2" />
          ))}

          {/* Automated ETV Storage Hall */}
          <rect x="146" y="121" width="224" height="52" rx="4" fill="#EEF2FF" stroke="#A5B4FC" strokeWidth="1.2" />
          <text x="154" y="132" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#3730A3" fontWeight="700">
            ETV AUTOMATED ULD RACK · RANDOM ACCESS
          </text>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`bay-n-${i}`} x={154 + i * 34} y="136" width="26" height="10" rx="1.5" fill={i === 1 ? '#D97706' : '#4F46E5'} />
          ))}
          <line x1="154" y1="151" x2="362" y2="151" stroke="#334155" strokeWidth="2.5" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`bay-s-${i}`} x={154 + i * 34} y="156" width="26" height="10" rx="1.5" fill={i >= 4 ? '#0D9488' : '#0284C7'} />
          ))}
          <g className="anim-etv-shuttle">
            <rect x="242" y="143" width="20" height="16" rx="2.5" fill="#4F46E5" stroke="#1E1B4B" strokeWidth="1" />
            <rect x="246" y="146" width="12" height="10" rx="1" fill="#38BDF8" />
          </g>

          {/* X-Ray & Customs Zone */}
          <rect x="380" y="121" width="114" height="52" rx="4" fill="#F5F3FF" stroke="#7C3AED" strokeWidth="1.2" />
          <text x="388" y="132" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#5B21B6" fontWeight="700">
            X-RAY · SPX &amp; e-AWB
          </text>
          <rect x="392" y="140" width="90" height="22" rx="3" fill="#DDD6FE" stroke="#7C3AED" />
          <rect x="430" y="140" width="12" height="22" fill="#06B6D4" className="anim-xray-beam" />

          {/* BUP Breakdown / Build-Up Strip */}
          <rect x="26" y="181" width="468" height="30" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
          <text x="36" y="199" fontSize="6.8" fontFamily="JetBrains Mono, monospace" fill="#334155" fontWeight="700">
            BUP BREAKDOWN / BUILD-UP &amp; CUSTOMS RELEASE (NFD → DLV)
          </text>
          {[320, 380, 440].map((bx, i) => (
            <rect key={`bup-${bx}`} x={bx} y="187" width="42" height="18" rx="3" fill={i % 2 === 0 ? '#E0F2FE' : '#CCFBF1'} stroke={i % 2 === 0 ? '#0284C7' : '#0D9488'} />
          ))}

          {/* Landside TDAS Docks & Highway */}
          <rect x="0" y="220" width="520" height="44" fill="#E2E8F0" />
          <line x1="0" y1="248" x2="520" y2="248" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="8 8" />
          {[68, 168, 268, 368].map((dx, i) => (
            <g key={`dock-${dx}`}>
              <rect x={dx} y="224" width="44" height="13" rx="3" fill="#FFFFFF" stroke="#4F46E5" />
              <text x={dx + 22} y="233" textAnchor="middle" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fill="#312E81" fontWeight="700">
                D{i + 1} TDAS
              </text>
            </g>
          ))}
          <g className="anim-port-truck">
            <rect x="200" y="242" width="38" height="13" rx="2" fill="#FFFFFF" stroke="#334155" strokeWidth="1" />
            <rect x="238" y="243" width="13" height="11" rx="2" fill="#4F46E5" />
          </g>
        </svg>
      </div>

      {/* Bottom Telemetry Strip (exact parity with HeroLogisticsPreview) */}
      <div className="grid grid-cols-4 divide-x divide-slate-200 border-t border-slate-200 bg-white text-center">
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-indigo-700">850+</div>
          <div className="text-[10px] font-medium text-slate-500">Target ULD/h</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-cyan-700">96%+</div>
          <div className="text-[10px] font-medium text-slate-500">CEIV Cold SLA</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-slate-800">4 Maps</div>
          <div className="text-[10px] font-medium text-slate-500">24–44 ULD Bays</div>
        </div>
        <div className="px-2 py-2.5">
          <div className="font-mono text-xs font-bold text-indigo-700">6 Shifts</div>
          <div className="text-[10px] font-medium text-slate-500">110s → 240s</div>
        </div>
      </div>
    </div>
  );
}
