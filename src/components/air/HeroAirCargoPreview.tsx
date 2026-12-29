import { ArrowRight, Play } from 'lucide-react';
import { useInView } from '../../utils/useInView';

interface HeroAirCargoPreviewProps {
  nextMissionId: number;
  onPlay: () => void;
}

/** Reusable sleek top-down widebody cargo jet (points East by default at origin 0,0) */
function WidebodyFreighterSvg({
  livery,
  fourEngine = false,
  scale = 1,
}: {
  livery: string;
  fourEngine?: boolean;
  scale?: number;
}) {
  return (
    <g transform={`scale(${scale})`}>
      {/* Soft shadow */}
      <ellipse cx="0" cy="3" rx="34" ry="5" fill="#0F172A" fillOpacity="0.14" />

      {/* Swept-back supercritical wings (sweeping BACK toward tail!) */}
      <path
        d="M10 -4 L-6 -26 L-12 -28 L-15 -26 L-5 -4 Z"
        fill="#E2E8F0"
        stroke="#334155"
        strokeWidth="0.9"
      />
      <path
        d="M10 4 L-6 26 L-12 28 L-15 26 L-5 4 Z"
        fill="#E2E8F0"
        stroke="#334155"
        strokeWidth="0.9"
      />
      {/* Colored raked winglet tips */}
      <circle cx="-12.5" cy="-27" r="1.4" fill={livery} />
      <circle cx="-12.5" cy="27" r="1.4" fill={livery} />

      {/* Swept horizontal tailplane */}
      <path
        d="M-24 -2 L-33 -11 L-37 -10.5 L-31 -1.5 Z"
        fill="#CBD5E1"
        stroke="#334155"
        strokeWidth="0.8"
      />
      <path
        d="M-24 2 L-33 11 L-37 10.5 L-31 1.5 Z"
        fill="#CBD5E1"
        stroke="#334155"
        strokeWidth="0.8"
      />

      {/* Turbofan engine pods */}
      <rect x="0" y="-14" width="8.5" height="3.6" rx="1.6" fill="#334155" />
      <rect x="0" y="10.4" width="8.5" height="3.6" rx="1.6" fill="#334155" />
      {fourEngine && (
        <>
          <rect x="-7" y="-21.5" width="7.5" height="3.2" rx="1.4" fill="#334155" />
          <rect x="-7" y="18.3" width="7.5" height="3.2" rx="1.4" fill="#334155" />
        </>
      )}

      {/* Aerodynamic tapered fuselage (pointed radome nose -> sleek tailcone) */}
      <path
        d="M36 0 Q31 -5.2 19 -5.2 L-19 -5.2 Q-31 -4.2 -38 0 Q-31 4.2 -19 5.2 L19 5.2 Q31 5.2 36 0 Z"
        fill="#FFFFFF"
        stroke="#1E293B"
        strokeWidth="1.1"
      />

      {/* Airline livery cheatline & vertical tailfin spine */}
      <rect x="-25" y="-1.6" width="45" height="3.2" rx="1.5" fill={livery} />
      <rect x="-36" y="-1" width="12" height="2" rx="1" fill={livery} />

      {/* Curved panoramic cockpit windshield */}
      <path
        d="M27 -2.6 Q31.5 0 27 2.6 L25 1.8 Q28 0 25 -1.8 Z"
        fill="#0F172A"
      />
      <path
        d="M27.2 -2.2 Q30.8 0 27.2 2.2"
        fill="none"
        stroke="#38BDF8"
        strokeWidth="0.9"
      />
    </g>
  );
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
            60×48 AIR CMS TWIN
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
          {/* Active One-Way Runway / Taxiway */}
          <rect x="0" y="0" width="520" height="36" fill="#334155" />
          {/* Threshold piano keys */}
          {[5, 11, 17, 23, 29].map((ky) => (
            <rect key={`key-${ky}`} x="6" y={ky} width="12" height="3" fill="#FFFFFF" fillOpacity="0.72" />
          ))}
          <line
            x1="24"
            y1="18"
            x2="520"
            y2="18"
            stroke="#FBBF24"
            strokeWidth="1.4"
            strokeDasharray="10 8"
            className="anim-dash"
          />
          <text
            x="26"
            y="10"
            fontSize="6.5"
            fontFamily="JetBrains Mono, monospace"
            fill="#FDE68A"
            fontWeight="700"
          >
            09R · ACTIVE RUNWAY / TAXIWAY ▸
          </text>

          {/* Moving Widebody Freighter Taxiing Smoothly East on Runway */}
          <g className="anim-plane-glide">
            <g transform="translate(0, 18)">
              <WidebodyFreighterSvg livery="#7C3AED" scale={0.54} />
            </g>
          </g>

          {/* Hold-Short Double Amber Line */}
          <line x1="0" y1="36" x2="520" y2="36" stroke="#F59E0B" strokeWidth="1.6" />

          {/* Apron Stands (Nose-In Parked Widebody Freighters — Rock Steady on Blocks!) */}
          <rect x="0" y="37" width="520" height="50" fill="#CBD5E1" />
          <rect
            x="24"
            y="40"
            width="218"
            height="44"
            rx="4"
            fill="#F8FAFC"
            fillOpacity="0.25"
            stroke="#F8FAFC"
            strokeWidth="1.1"
            strokeDasharray="5 4"
          />
          <rect
            x="278"
            y="40"
            width="218"
            height="44"
            rx="4"
            fill="#F8FAFC"
            fillOpacity="0.25"
            stroke="#F8FAFC"
            strokeWidth="1.1"
            strokeDasharray="5 4"
          />
          {/* Lead-in yellow centerlines */}
          <line x1="133" y1="37" x2="133" y2="79" stroke="#F59E0B" strokeWidth="1.2" />
          <line x1="387" y1="37" x2="387" y2="79" stroke="#F59E0B" strokeWidth="1.2" />
          <text x="32" y="49" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fill="#1E293B" fontWeight="700">
            STAND S1 · B777F
          </text>
          <text x="286" y="49" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fill="#1E293B" fontWeight="700">
            STAND S2 · B747-8F
          </text>

          {/* Parked Nose-In Freighter 1 (Rotated 90deg South) */}
          <g transform="translate(133, 62) rotate(90)">
            <WidebodyFreighterSvg livery="#4F46E5" scale={0.56} />
          </g>

          {/* Parked Nose-In Freighter 2 (4-Engine B747-8F, Rotated 90deg South) */}
          <g transform="translate(387, 62) rotate(90)">
            <WidebodyFreighterSvg livery="#0284C7" fourEngine scale={0.58} />
          </g>

          {/* MDL & LDL Loaders servicing parked stands */}
          <rect x="104" y="72" width="15" height="9" rx="2" fill="#EA580C" stroke="#7C2D12" strokeWidth="0.9" />
          <rect x="148" y="72" width="14" height="9" rx="2" fill="#D97706" stroke="#78350F" strokeWidth="0.9" />
          <rect x="358" y="72" width="15" height="9" rx="2" fill="#EA580C" stroke="#7C2D12" strokeWidth="0.9" />
          <rect x="402" y="72" width="14" height="9" rx="2" fill="#D97706" stroke="#78350F" strokeWidth="0.9" />

          {/* 4-Lane Airside GSE Highway */}
          <rect x="0" y="87" width="520" height="24" fill="#E2E8F0" />
          <line x1="0" y1="99" x2="520" y2="99" stroke="#F59E0B" strokeWidth="1.2" />
          <text x="10" y="95" fontSize="6.2" fontFamily="JetBrains Mono, monospace" fill="#475569" fontWeight="700">
            4-LANE GSE HIGHWAY · ULD DOLLY TRAINS
          </text>

          {/* Animated Articulated Dolly Train strictly inside GSE roadway */}
          <g className="anim-dolly-run">
            <rect x="0" y="90" width="12" height="7" rx="1.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.8" />
            <rect x="14" y="90" width="13" height="7" rx="1.2" fill="#0284C7" stroke="#0F172A" strokeWidth="0.6" />
            <rect x="29" y="90" width="13" height="7" rx="1.2" fill="#06B6D4" stroke="#0F172A" strokeWidth="0.6" />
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
