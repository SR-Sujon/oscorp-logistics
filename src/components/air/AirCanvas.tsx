import { Info, Maximize2, Minus, Plus, X } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import {
  AIR_GRID_HEIGHT,
  AIR_GRID_WIDTH,
  APRON_EDGE_Y,
  BUP_LANE_Y,
  CTB_BOTTOM_Y,
  CTB_TOP_Y,
  DOCK_BAY_Y,
  ETV_NORTH_RACK_Y,
  ETV_RAIL_Y,
  ETV_SOUTH_RACK_Y,
  ANNEX_LEFT_X,
  ANNEX_RIGHT_X,
  GSE_CENTER_BYPASS_Y,
  GSE_EAST_EXPRESS_Y,
  GSE_LOADER_BAY_Y,
  GSE_LOWER_LANE_Y,
  GSE_UPPER_LANE_Y,
  GSE_WEST_EXPRESS_Y,
  HALL_AISLE_EAST_Y,
  HALL_AISLE_WEST_Y,
  HOLD_LINE_Y,
  LANDING_RUNWAY_Y,
  LANDSIDE_IN_1_Y,
  LANDSIDE_IN_2_Y,
  LANDSIDE_MEDIAN_Y,
  LANDSIDE_OUT_1_Y,
  LANDSIDE_OUT_2_Y,
  MAIN_HALL_LEFT_X,
  MAIN_HALL_RIGHT_X,
  MEDIAN_1_Y,
  MEDIAN_2_Y,
  RETURN_TAXIWAY_Y,
  STAND_PARK_Y,
  TAKEOFF_RUNWAY_Y,
  TAXIWAY_Y,
  TDAS_GATE_Y,
  XRAY_CUSTOMS_Y,
  YARD_MANEUVER_Y,
} from '../../engine/air/layout';
import type {
  AirManualActionKind,
  AirSelectedEntity,
  AirSimulationState,
  AirVisualOverlays,
  Freighter,
  Uld,
} from '../../engine/air/types';

export interface AirLocatePing {
  x: number;
  y: number;
  color: string;
  triggeredAt: number;
}

export interface AirSafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const DEFAULT_INSETS: AirSafeInsets = {
  top: 16,
  right: 16,
  bottom: 20,
  left: 16,
};

interface AirCanvasProps {
  simRef: MutableRefObject<AirSimulationState>;
  overlays: AirVisualOverlays;
  selectedEntity: AirSelectedEntity;
  onSelectEntity: (entity: AirSelectedEntity) => void;
  onExecuteManualAction?: (kind: AirManualActionKind, targetId: string) => void;
  safeInsets?: AirSafeInsets;
  locatePing?: AirLocatePing | null;
  resetViewSignal?: number;
  isPlaying?: boolean;
  maxDpr?: number;
}

function uldColor(u: Uld): string {
  if (u.type === 'RKN') return u.tempAlarm ? '#E11D48' : '#06B6D4';
  if (u.type === 'DGR') return '#D97706';
  if (u.type === 'VAL') return '#7C3AED';
  if (u.type === 'AKE') return '#0284C7';
  return '#4F46E5';
}

function drawFreighter(
  ctx: CanvasRenderingContext2D,
  f: Freighter,
  simSeconds: number,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number,
  isSelected: boolean
) {
  const cx = px(f.x);
  const cy = py(f.y);
  const alt = Math.max(0, f.altitude ?? 0);
  const altScale = 1 + alt * 0.22; // 2.5D altitude perspective scale on landing approach & takeoff climb!
  // Proportioned sleek modern widebody geometry
  const len = f.lengthCells * cell * 0.78 * altScale;
  const span = f.wingspanCells * cell * 0.55 * altScale;
  const fuseR = Math.max(4.0, cell * 0.38) * altScale;

  // Livery accent per airline code
  const livery = f.callsign.startsWith('FX')
    ? '#4F46E5'
    : f.callsign.startsWith('QR')
      ? '#7C3AED'
      : f.callsign.startsWith('LH')
        ? '#0284C7'
        : f.callsign.startsWith('KE')
          ? '#0891B2'
          : '#EA580C';

  // Touchdown tire smoke puffs right after wheels hit 09L
  if (f.touchdownSmokeSec && f.touchdownSmokeSec > 0) {
    const a = Math.min(1, f.touchdownSmokeSec / 1.4);
    ctx.fillStyle = `rgba(248, 250, 252, ${0.72 * a})`;
    const r = cell * (0.55 + (1 - a) * 1.1);
    ctx.beginPath();
    ctx.arc(cx - cell * 0.8, cy - cell * 0.45, r, 0, Math.PI * 2);
    ctx.arc(cx - cell * 0.8, cy + cell * 0.45, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Separated 2.5D Ground Shadow (drops downward & softens as altitude increases!)
  ctx.save();
  ctx.translate(cx + alt * cell * 0.6, cy + cell * (0.25 + alt * 1.9));
  ctx.rotate(f.renderHeadingRad ?? f.headingRad);
  ctx.fillStyle = `rgba(15, 23, 42, ${Math.max(0.06, 0.18 - alt * 0.1)})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.42, fuseR * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.renderHeadingRad ?? f.headingRad);

  // Subtle jet-blast wake streaks during takeoff acceleration / climb
  if (f.phase === 'TAXIING_OUT' && f.x > 48) {
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-len * 0.3, -span * 0.23);
    ctx.lineTo(-len * 0.85, -span * 0.23);
    ctx.moveTo(-len * 0.3, span * 0.23);
    ctx.lineTo(-len * 0.85, span * 0.23);
    ctx.stroke();
  }

  // Selection outline
  if (isSelected) {
    ctx.strokeStyle = '#6366F1';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-len * 0.56, -span * 0.54, len * 1.12, span * 1.08);
    ctx.setLineDash([]);
  }

  // Swept supercritical wings with raked winglets
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -fuseR * 0.65);
  ctx.lineTo(-len * 0.09, -span * 0.46);
  ctx.lineTo(-len * 0.17, -span * 0.5); // raked wingtip
  ctx.lineTo(-len * 0.22, -span * 0.47);
  ctx.lineTo(-len * 0.12, -fuseR * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(len * 0.14, fuseR * 0.65);
  ctx.lineTo(-len * 0.09, span * 0.46);
  ctx.lineTo(-len * 0.17, span * 0.5);
  ctx.lineTo(-len * 0.22, span * 0.47);
  ctx.lineTo(-len * 0.12, fuseR * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle wing flap / spar panel lines
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.35)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(len * 0.02, -fuseR * 0.8);
  ctx.lineTo(-len * 0.15, -span * 0.44);
  ctx.moveTo(len * 0.02, fuseR * 0.8);
  ctx.lineTo(-len * 0.15, span * 0.44);
  ctx.stroke();

  // Colored raked winglet tips
  ctx.fillStyle = livery;
  ctx.beginPath();
  ctx.arc(-len * 0.17, -span * 0.49, 2.2, 0, Math.PI * 2);
  ctx.arc(-len * 0.17, span * 0.49, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Swept horizontal tailplane
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-len * 0.33, 0);
  ctx.lineTo(-len * 0.45, -span * 0.19);
  ctx.lineTo(-len * 0.51, -span * 0.18);
  ctx.lineTo(-len * 0.43, 0);
  ctx.lineTo(-len * 0.51, span * 0.18);
  ctx.lineTo(-len * 0.45, span * 0.19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Modern high-bypass turbofan engine pods (2 or 4)
  const engines = f.model === 'B747-8F' ? [-0.23, -0.37, 0.23, 0.37] : [-0.23, 0.23];
  for (const frac of engines) {
    const ey = frac * span;
    const ex = Math.abs(frac) > 0.3 ? -len * 0.05 : len * 0.03;
    const engL = Math.max(7, cell * 0.65);
    const engW = Math.max(4, cell * 0.34);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(ex - engL * 0.45, ey - engW / 2, engL, engW, engW * 0.4);
    ctx.fill();
    // Metallic intake ring
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(ex + engL * 0.38, ey - engW * 0.4, 2, engW * 0.8);
  }

  // Tapered aerodynamic fuselage (radome nose + sleek tailcone)
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0); // radome nose tip
  ctx.quadraticCurveTo(len * 0.44, -fuseR, len * 0.26, -fuseR);
  ctx.lineTo(-len * 0.24, -fuseR);
  ctx.quadraticCurveTo(-len * 0.42, -fuseR * 0.72, -len * 0.52, 0); // tailcone
  ctx.quadraticCurveTo(-len * 0.42, fuseR * 0.72, -len * 0.24, fuseR);
  ctx.lineTo(len * 0.26, fuseR);
  ctx.quadraticCurveTo(len * 0.44, fuseR, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fuselage airline livery cheatline & vertical tailfin stabilizer
  ctx.fillStyle = livery;
  ctx.beginPath();
  ctx.roundRect(-len * 0.34, -fuseR * 0.26, len * 0.62, fuseR * 0.52, 2);
  ctx.fill();
  // Vertical stabilizer fin spine
  ctx.fillStyle = livery;
  ctx.beginPath();
  ctx.roundRect(-len * 0.5, -fuseR * 0.16, len * 0.18, fuseR * 0.32, 1.5);
  ctx.fill();

  // Modern curved panoramic cockpit windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(len * 0.36, 0, fuseR * 0.68, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.lineTo(len * 0.36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(len * 0.36, 0, fuseR * 0.68, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();

  // Open main-deck cargo door glow when parked ON_STAND
  if (f.phase === 'ON_STAND') {
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(len * 0.16, fuseR * 0.78, len * 0.11, 2.2);
  }

  // Yellow Pushback Tug on nose gear during PUSHBACK
  if (f.phase === 'PUSHBACK') {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.lineTo(len * 0.6, 0);
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(len * 0.6, -fuseR * 0.55, cell * 0.85, fuseR * 1.1, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Flashing wingtip nav lights (red port / green starboard)
  if (Math.sin(simSeconds * 6 + f.x) > 0.25) {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-len * 0.17, -span * 0.49, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(-len * 0.17, span * 0.49, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // High-contrast callsign badge cleanly positioned below tail/nose without clipping top edge
  const label = `${f.callsign} · ${f.model.split('-')[0]}`;
  ctx.font = `600 ${Math.max(8, Math.min(10, cell * 0.52))}px "JetBrains Mono", monospace`;
  const tw = ctx.measureText(label).width;
  const bw = tw + 10;
  const bh = Math.max(13, cell * 0.8);
  const bx = cx - bw / 2;
  const by =
    f.phase === 'TAXIING_IN' || f.phase === 'TAXIING_OUT'
      ? Math.max(4, cy - span * 0.52 - bh - 2)
      : cy - len * 0.52 - bh - 3;

  ctx.fillStyle = f.phase === 'ON_STAND' ? '#1E1B4B' : '#0F172A';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 4);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, by + bh / 2);
}

export const AirCanvas = memo(function AirCanvas({
  simRef,
  overlays,
  selectedEntity,
  onSelectEntity,
  onExecuteManualAction,
  safeInsets = DEFAULT_INSETS,
  locatePing = null,
  resetViewSignal = 0,
  isPlaying = true,
  maxDpr = 2,
}: AirCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const dirtyRef = useRef(true);
  const lastStaticKeyRef = useRef('');
  const lastRackRevRef = useRef(-1);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [legendOpen, setLegendOpen] = useState(true);
  const sizeRef = useRef({ w: 960, h: 600 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    dirtyRef.current = true;
  }, [resetViewSignal]);

  useEffect(() => {
    dirtyRef.current = true;
  }, [overlays, selectedEntity, isPlaying, locatePing]);

  const computeTransform = useCallback(
    (w: number, h: number) => {
      const availW = Math.max(200, w - safeInsets.left - safeInsets.right);
      const availH = Math.max(160, h - safeInsets.top - safeInsets.bottom);
      const baseCell = Math.min(availW / AIR_GRID_WIDTH, availH / AIR_GRID_HEIGHT);
      const cell = baseCell * zoom;
      const gridW = AIR_GRID_WIDTH * cell;
      const gridH = AIR_GRID_HEIGHT * cell;
      const ox = safeInsets.left + (availW - gridW) / 2 + pan.x;
      const oy = safeInsets.top + (availH - gridH) / 2 + pan.y;
      return { cell, ox, oy, gridW, gridH };
    },
    [pan.x, pan.y, safeInsets.bottom, safeInsets.left, safeInsets.right, safeInsets.top, zoom]
  );

  // ResizeObserver (zero forced sync layouts in rAF)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      sizeRef.current = { w: Math.max(300, rect.width), h: Math.max(240, rect.height) };
      lastStaticKeyRef.current = '';
      lastRackRevRef.current = -1;
      dirtyRef.current = true;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const renderStaticLayer = useCallback(
    (
      state: AirSimulationState,
      w: number,
      h: number,
      dpr: number,
      cell: number,
      ox: number,
      oy: number
    ) => {
      if (!staticCanvasRef.current) {
        staticCanvasRef.current = document.createElement('canvas');
      }
      const off = staticCanvasRef.current;
      off.width = Math.round(w * dpr);
      off.height = Math.round(h * dpr);
      const ctx = off.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const px = (x: number) => ox + x * cell;
      const py = (y: number) => oy + y * cell;

      // Subtle terminal canvas backdrop
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(px(0), py(0), AIR_GRID_WIDTH * cell, AIR_GRID_HEIGHT * cell);

      // 1. 3-Lane International Airfield (Lane 1 Landing 09L -> East U-Turn -> Lane 2 Return West -> Lane 3 Takeoff 09R)
      // 1A. LANE 1: 09L Landing Runway (Eastbound Arrivals)
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px(0), py(0), AIR_GRID_WIDTH * cell, py(MEDIAN_1_Y - 0.35) - py(0));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (let k = 0; k < 4; k++) {
        ctx.fillRect(px(1.0), py(0.9 + k * 1.55), cell * 2.1, cell * 0.5);
      }
      ctx.fillRect(px(13.5), py(1.35), cell * 2.8, cell * 0.6);
      ctx.fillRect(px(13.5), py(5.45), cell * 2.8, cell * 0.6);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(1.4, cell * 0.08);
      ctx.setLineDash([cell * 1.4, cell * 1.0]);
      ctx.beginPath();
      ctx.moveTo(px(4.0), py(LANDING_RUNWAY_Y));
      ctx.lineTo(px(71.5), py(LANDING_RUNWAY_Y));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#38BDF8';
      ctx.font = `700 ${Math.max(7.2, cell * 0.44)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('LANE 1 · 09L LANDING RUNWAY (ARRIVALS ▸)', px(4.0), py(1.15));

      // Median 1 (Grass between Lane 1 and Lane 2)
      ctx.fillStyle = '#3F6212';
      ctx.fillRect(px(0), py(MEDIAN_1_Y - 0.35), px(69.0) - px(0), cell * 0.75);

      // 1B. LANE 2: Middle Return & U-Turn Taxiway Bravo (Westbound <-)
      ctx.fillStyle = '#273449';
      ctx.fillRect(px(0), py(MEDIAN_1_Y + 0.4), AIR_GRID_WIDTH * cell, py(MEDIAN_2_Y - 0.35) - py(MEDIAN_1_Y + 0.4));
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(1.4, cell * 0.08);
      ctx.setLineDash([cell * 1.0, cell * 0.8]);
      ctx.beginPath();
      ctx.moveTo(px(4.0), py(RETURN_TAXIWAY_Y));
      ctx.lineTo(px(71.5), py(RETURN_TAXIWAY_Y));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `700 ${Math.max(7.2, cell * 0.44)}px "JetBrains Mono", monospace`;
      ctx.fillText('◂ LANE 2 · TAXIWAY BRAVO (U-TURN RETURN TO STANDS)', px(4.0), py(MEDIAN_1_Y + 1.45));

      // Paved East 180-Degree U-Turn Turnaround Pad connecting Lane 1 -> Lane 2
      const uCy = py((LANDING_RUNWAY_Y + RETURN_TAXIWAY_Y) / 2);
      const uR = ((RETURN_TAXIWAY_Y - LANDING_RUNWAY_Y) / 2) * cell;
      ctx.fillStyle = '#273449';
      ctx.fillRect(px(69.0), py(0), px(AIR_GRID_WIDTH) - px(69.0), py(MEDIAN_2_Y - 0.35) - py(0));
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = Math.max(1.6, cell * 0.09);
      ctx.setLineDash([cell * 0.9, cell * 0.7]);
      ctx.beginPath();
      ctx.arc(px(71.5), uCy, uR, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 ${Math.max(6.8, cell * 0.38)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('U-TURN PAD', px(75.8), uCy);
      ctx.textAlign = 'left';

      // Median 2 (Grass between Lane 2 and Lane 3 with stand crossing spurs)
      ctx.fillStyle = '#3F6212';
      ctx.fillRect(px(0), py(MEDIAN_2_Y - 0.35), AIR_GRID_WIDTH * cell, cell * 0.75);
      ctx.fillStyle = '#334155';
      for (const s of state.stands) {
        ctx.fillRect(px(s.xCenter - 2.2), py(MEDIAN_2_Y - 0.35), cell * 4.4, cell * 0.75);
      }

      // 1C. LANE 3: 09R Cargo Load & Takeoff Runway (Eastbound Departures ->)
      ctx.fillStyle = '#334155';
      ctx.fillRect(px(0), py(MEDIAN_2_Y + 0.4), AIR_GRID_WIDTH * cell, py(HOLD_LINE_Y - 0.15) - py(MEDIAN_2_Y + 0.4));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let k = 0; k < 4; k++) {
        ctx.fillRect(px(1.0), py(MEDIAN_2_Y + 1.05 + k * 1.55), cell * 2.1, cell * 0.5);
      }
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = Math.max(1.6, cell * 0.09);
      ctx.setLineDash([cell * 1.1, cell * 0.8]);
      ctx.beginPath();
      ctx.moveTo(px(3.8), py(TAKEOFF_RUNWAY_Y));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(TAKEOFF_RUNWAY_Y));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 ${Math.max(7.2, cell * 0.44)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('LANE 3 · 09R CARGO DEPARTURE & TAKEOFF RUNWAY ▸', px(4.0), py(MEDIAN_2_Y + 1.45));
      ctx.textAlign = 'right';
      ctx.fillText('▸ 27R CLIMB-OUT HORIZON', px(AIR_GRID_WIDTH - 1.5), py(MEDIAN_2_Y + 1.45));
      ctx.textAlign = 'left';

      // Hold-short double amber safety bar
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = Math.max(1.6, cell * 0.09);
      ctx.beginPath();
      ctx.moveTo(px(0), py(HOLD_LINE_Y - 0.08));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(HOLD_LINE_Y - 0.08));
      ctx.stroke();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(px(0), py(HOLD_LINE_Y + 0.14));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(HOLD_LINE_Y + 0.14));
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Spacious Freighter Apron Concrete
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px(0), py(HOLD_LINE_Y + 0.2), AIR_GRID_WIDTH * cell, py(APRON_EDGE_Y) - py(HOLD_LINE_Y + 0.2));

      for (const s of state.stands) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
        ctx.fillRect(
          px(s.xStart + 0.5),
          py(HOLD_LINE_Y + 0.5),
          (s.xEnd - s.xStart - 1.0) * cell,
          (APRON_EDGE_Y - HOLD_LINE_Y - 0.9) * cell
        );
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(
          px(s.xStart + 0.5),
          py(HOLD_LINE_Y + 0.5),
          (s.xEnd - s.xStart - 1.0) * cell,
          (APRON_EDGE_Y - HOLD_LINE_Y - 0.9) * cell
        );
        ctx.setLineDash([]);
        // Taxi lead-in centerline & nose-wheel stop T-bar
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px(s.xCenter), py(TAXIWAY_Y));
        ctx.lineTo(px(s.xCenter), py(STAND_PARK_Y + 2.4));
        ctx.moveTo(px(s.xCenter - 1.0), py(STAND_PARK_Y + 2.4));
        ctx.lineTo(px(s.xCenter + 1.0), py(STAND_PARK_Y + 2.4));
        ctx.stroke();
        // Stand label
        ctx.fillStyle = '#1E293B';
        ctx.font = `700 ${Math.max(8, cell * 0.48)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(s.label.toUpperCase(), px(s.xStart + 0.9), py(HOLD_LINE_Y + 1.25));
      }

      // East Wing Remote Apron / ATC Control Tower & Secondary Landing Zone (L-Shaped Airport Wing)
      ctx.fillStyle = '#B8C4D4';
      ctx.fillRect(px(ANNEX_LEFT_X), py(HOLD_LINE_Y + 0.5), (ANNEX_RIGHT_X - ANNEX_LEFT_X) * cell, (APRON_EDGE_Y - HOLD_LINE_Y - 0.9) * cell);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(px(ANNEX_LEFT_X), py(HOLD_LINE_Y + 0.5), (ANNEX_RIGHT_X - ANNEX_LEFT_X) * cell, (APRON_EDGE_Y - HOLD_LINE_Y - 0.9) * cell);
      ctx.setLineDash([]);
      ctx.fillStyle = '#1E293B';
      ctx.font = `700 ${Math.max(7.2, cell * 0.42)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('EAST APRON · 09R REMOTE PAD', px(ANNEX_LEFT_X + 0.7), py(HOLD_LINE_Y + 1.35));

      // Octagonal ATC Control Tower & Radar Dish in East Apron corner
      const atcX = px(ANNEX_RIGHT_X - 3.6);
      const atcY = py(HOLD_LINE_Y + 4.3);
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(atcX, atcY, cell * 1.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.arc(atcX, atcY, cell * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(6.5, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ATC', atcX, atcY);

      // Remote Helipad / Express Feeder Pad (H)
      const hpX = px(ANNEX_LEFT_X + 4.6);
      const hpY = py(HOLD_LINE_Y + 4.3);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hpX, hpY, cell * 1.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.font = `700 ${Math.max(8, cell * 0.65)}px "JetBrains Mono", monospace`;
      ctx.fillText('H', hpX, hpY);
      ctx.textBaseline = 'alphabetic';

      // 3. Extra-Wide 5-Lane Multi-Lane Airside GSE Highway + Dedicated Loader Corridors
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px(0), py(APRON_EDGE_Y), AIR_GRID_WIDTH * cell, py(CTB_TOP_Y) - py(APRON_EDGE_Y));
      // Darker asphalt 5-lane carriageway
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px(0), py(GSE_WEST_EXPRESS_Y - 0.7), AIR_GRID_WIDTH * cell, cell * 7.0);

      // Dashed lane dividers separating all 5 GSE lanes
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      for (const divY of [
        (GSE_WEST_EXPRESS_Y + GSE_UPPER_LANE_Y) / 2,
        (GSE_UPPER_LANE_Y + GSE_CENTER_BYPASS_Y) / 2,
        (GSE_CENTER_BYPASS_Y + GSE_LOWER_LANE_Y) / 2,
        (GSE_LOWER_LANE_Y + GSE_EAST_EXPRESS_Y) / 2,
      ]) {
        ctx.moveTo(px(0), py(divY));
        ctx.lineTo(px(AIR_GRID_WIDTH), py(divY));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle amber borders flanking the center bypass/staging lane (Lane 3)
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(px(0), py(GSE_CENTER_BYPASS_Y - 0.65));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(GSE_CENTER_BYPASS_Y - 0.65));
      ctx.moveTo(px(0), py(GSE_CENTER_BYPASS_Y + 0.65));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(GSE_CENTER_BYPASS_Y + 0.65));
      ctx.stroke();

      // Roadway directional labels & dedicated Transfer Deck intake markers aligned under every loader
      ctx.fillStyle = '#475569';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('◂ 5-LANE AIRSIDE GSE CORRIDOR · DEDICATED LOADER TUGS', px(1.2), py(GSE_LOADER_BAY_Y - 0.1));
      ctx.textAlign = 'right';
      ctx.fillText('CENTER BYPASS + 2-WAY EXPRESS LANES ▸', px(AIR_GRID_WIDTH - 1.2), py(GSE_EAST_EXPRESS_Y + 0.85));
      ctx.textAlign = 'left';

      for (const ldr of state.loaders) {
        const slotX = Math.max(5.0, Math.min(57.8, ldr.x));
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(px(slotX - 0.95), py(CTB_TOP_Y - 0.34), cell * 1.9, cell * 0.3);
      }

      // 4. L-Shaped Multi-Building Cargo Complex
      // 4-MAIN: Hall A — Main Cargo Terminal Building (CTB-1)
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(
        px(MAIN_HALL_LEFT_X),
        py(CTB_TOP_Y),
        (MAIN_HALL_RIGHT_X - MAIN_HALL_LEFT_X) * cell,
        (CTB_BOTTOM_Y - CTB_TOP_Y) * cell,
        7
      );
      ctx.fill();
      ctx.stroke();

      // 4-ANNEX: Hall B — East L-Wing Express & Bonded Storage House (CTB-2)
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#4F46E5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(
        px(ANNEX_LEFT_X),
        py(CTB_TOP_Y),
        (ANNEX_RIGHT_X - ANNEX_LEFT_X) * cell,
        (YARD_MANEUVER_Y - CTB_TOP_Y) * cell,
        7
      );
      ctx.fill();
      ctx.stroke();

      // Covered Sky-Bridge Conveyor connecting Hall A -> Hall B (forming the L-shaped complex!)
      ctx.fillStyle = '#E0E7FF';
      ctx.strokeStyle = '#6366F1';
      ctx.lineWidth = 1.4;
      ctx.fillRect(px(MAIN_HALL_RIGHT_X - 0.1), py(ETV_RAIL_Y - 1.1), (ANNEX_LEFT_X - MAIN_HALL_RIGHT_X + 0.2) * cell, cell * 2.2);
      ctx.strokeRect(px(MAIN_HALL_RIGHT_X - 0.1), py(ETV_RAIL_Y - 1.1), (ANNEX_LEFT_X - MAIN_HALL_RIGHT_X + 0.2) * cell, cell * 2.2);

      // Hall B Internal Sub-Zones (Express Sortation, Bonded Customs Vault, Remote ULD Park)
      const annW = (ANNEX_RIGHT_X - ANNEX_LEFT_X - 1.6) * cell;
      const annX = px(ANNEX_LEFT_X + 0.8);
      // Hall B Header
      ctx.fillStyle = '#312E81';
      ctx.beginPath();
      ctx.roundRect(px(ANNEX_LEFT_X), py(CTB_TOP_Y), (ANNEX_RIGHT_X - ANNEX_LEFT_X) * cell, cell * 1.55, [7, 7, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(7.2, cell * 0.4)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HALL B · EXPRESS ANNEX (CTB-2)', px((ANNEX_LEFT_X + ANNEX_RIGHT_X) / 2), py(CTB_TOP_Y + 0.78));

      // Sub-zone B1: Express Cross-Belt Sortation Loop
      ctx.fillStyle = '#EEF2FF';
      ctx.strokeStyle = '#818CF8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(annX, py(CTB_TOP_Y + 2.0), annW, cell * 5.8, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3730A3';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.fillText('EXPRESS SORTATION LOOP', px((ANNEX_LEFT_X + ANNEX_RIGHT_X) / 2), py(CTB_TOP_Y + 2.85));
      // Outer & dashed inner conveyor belt track
      const loopX = annX + cell * 1.3;
      const loopY = py(CTB_TOP_Y + 3.65);
      const loopW = annW - cell * 2.6;
      const loopH = cell * 3.15;
      ctx.fillStyle = '#E0E7FF';
      ctx.strokeStyle = '#6366F1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(loopX, loopY, loopW, loopH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#818CF8';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.roundRect(loopX + cell * 0.65, loopY + cell * 0.65, loopW - cell * 1.3, loopH - cell * 1.3, 5);
      ctx.stroke();
      ctx.setLineDash([]);
      // Center conveyor direction & express parcels on belt
      ctx.fillStyle = '#4338CA';
      ctx.font = `700 ${Math.max(6.2, cell * 0.3)}px "JetBrains Mono", monospace`;
      ctx.fillText('▸ CROSS-BELT SORTER ◂', loopX + loopW / 2, loopY + loopH / 2);
      for (const [pxOff, pyOff, col] of [
        [0.18, 0.08, '#4F46E5'],
        [0.62, 0.08, '#0891B2'],
        [0.34, 0.78, '#D97706'],
        [0.74, 0.78, '#0D9488'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.fillRect(loopX + loopW * pxOff, loopY + loopH * pyOff, cell * 0.9, cell * 0.42);
      }

      // Sub-zone B2: Bonded Customs & High-Value Warehouse
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(annX, py(CTB_TOP_Y + 8.5), annW, cell * 5.8, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.fillText('BONDED CUSTOMS WAREHOUSE', px((ANNEX_LEFT_X + ANNEX_RIGHT_X) / 2), py(CTB_TOP_Y + 9.35));
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const bx = annX + cell * (0.9 + c * 3.6);
          const by = py(CTB_TOP_Y + 10.25 + r * 1.85);
          ctx.fillStyle = '#FEF3C7';
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 0.9;
          ctx.fillRect(bx, by, cell * 2.8, cell * 1.3);
          ctx.strokeRect(bx, by, cell * 2.8, cell * 1.3);
          ctx.fillStyle = '#B45309';
          ctx.font = `700 ${Math.max(6, cell * 0.28)}px "JetBrains Mono", monospace`;
          ctx.fillText(`B${r * 4 + c + 1}`, bx + cell * 1.4, by + cell * 0.65);
        }
      }

      // Sub-zone B3: Remote ULD Staging & Courier Dispatch Wing (bottom of L-shape)
      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(annX, py(CTB_TOP_Y + 15.0), annW, cell * 6.4, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#065F46';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.fillText('COURIER & ULD BUFFER HOUSE', px((ANNEX_LEFT_X + ANNEX_RIGHT_X) / 2), py(CTB_TOP_Y + 15.95));
      for (let c = 0; c < 4; c++) {
        const cx = annX + cell * (0.9 + c * 3.6);
        const cy = py(CTB_TOP_Y + 17.15);
        ctx.fillStyle = '#D1FAE5';
        ctx.strokeStyle = '#34D399';
        ctx.fillRect(cx, cy, cell * 2.8, cell * 3.25);
        ctx.strokeRect(cx, cy, cell * 2.8, cell * 3.25);
        ctx.fillStyle = '#047857';
        ctx.font = `700 ${Math.max(6.2, cell * 0.3)}px "JetBrains Mono", monospace`;
        ctx.fillText(`C${c + 1}`, cx + cell * 1.4, cy + cell * 1.62);
      }
      ctx.textBaseline = 'alphabetic';

      // 4A. Airside Transfer Deck strip (Ball-Mat Rollers inside Hall A)
      ctx.fillStyle = '#F1F5F9';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px(3.6), py(CTB_TOP_Y + 0.45), (MAIN_HALL_RIGHT_X - 4.6) * cell, cell * 1.55, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.font = `700 ${Math.max(7.2, cell * 0.39)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('HALL A (CTB-1) · AIRSIDE TRANSFER DECK (BALL-MAT ROLLERS)', px(4.4), py(CTB_TOP_Y + 1.22));
      ctx.fillStyle = '#475569';
      ctx.font = `700 ${Math.max(6.5, cell * 0.34)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.fillText('↓ AIRSIDE ULD INTAKE', px(MAIN_HALL_RIGHT_X - 1.8), py(CTB_TOP_Y + 1.22));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // 4B. Dynamically Computed Color-Coded Cargo Storage Zone Enclosures
      const zoneMeta: Record<
        'PHARMA_COLD' | 'DGR_VAULT' | 'GENERAL' | 'EXPORT_STAGE',
        { label: string; bg: string; border: string; headerBg: string; headerText: string }
      > = {
        PHARMA_COLD: {
          label: 'PHARMA COLD',
          bg: 'rgba(236, 254, 255, 0.92)',
          border: '#06B6D4',
          headerBg: '#0E7490',
          headerText: '#FFFFFF',
        },
        DGR_VAULT: {
          label: 'DGR / VAL VAULT',
          bg: 'rgba(255, 251, 235, 0.95)',
          border: '#F59E0B',
          headerBg: '#B45309',
          headerText: '#FFFFFF',
        },
        GENERAL: {
          label: 'GENERAL IMPORT RACKS',
          bg: 'rgba(240, 249, 255, 0.92)',
          border: '#38BDF8',
          headerBg: '#0369A1',
          headerText: '#FFFFFF',
        },
        EXPORT_STAGE: {
          label: 'EXPORT STAGING (SPX)',
          bg: 'rgba(238, 242, 255, 0.94)',
          border: '#6366F1',
          headerBg: '#4338CA',
          headerText: '#FFFFFF',
        },
      };

      const zoneBounds = new Map<string, { minX: number; maxX: number }>();
      for (const bay of state.rackBayList) {
        const cur = zoneBounds.get(bay.zone);
        if (!cur) zoneBounds.set(bay.zone, { minX: bay.x, maxX: bay.x });
        else {
          cur.minX = Math.min(cur.minX, bay.x);
          cur.maxX = Math.max(cur.maxX, bay.x);
        }
      }

      const zoneTopY = ETV_NORTH_RACK_Y - 2.1;
      const zoneBotY = ETV_SOUTH_RACK_Y + 1.15;
      for (const [zoneKey, b] of zoneBounds.entries()) {
        const zm = zoneMeta[zoneKey as keyof typeof zoneMeta];
        if (!zm) continue;
        const x1 = px(b.minX - 1.15);
        const x2 = px(b.maxX + 1.15);
        const y1 = py(zoneTopY);
        const y2 = py(zoneBotY);
        const zoneW = x2 - x1;
        ctx.fillStyle = zm.bg;
        ctx.strokeStyle = zm.border;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(x1, y1, zoneW, y2 - y1, 5);
        ctx.fill();
        ctx.stroke();

        // Crisp top zone header bar (auto-fitted font & left-aligned Pharma to leave room for live temp badge)
        const hh = Math.max(14, cell * 0.98);
        ctx.fillStyle = zm.headerBg;
        ctx.beginPath();
        ctx.roundRect(x1, y1, zoneW, hh, [5, 5, 0, 0]);
        ctx.fill();
        ctx.fillStyle = zm.headerText;
        ctx.textBaseline = 'middle';
        if (zoneKey === 'PHARMA_COLD') {
          const availW = Math.max(36, zoneW - Math.max(38, cell * 4.2));
          const fSize = Math.max(6.2, Math.min(cell * 0.35, availW / (zm.label.length * 0.62)));
          ctx.font = `700 ${fSize}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.fillText(zm.label, x1 + 6, y1 + hh / 2);
        } else {
          const availW = Math.max(36, zoneW - 10);
          const fSize = Math.max(6.2, Math.min(cell * 0.36, availW / (zm.label.length * 0.62)));
          ctx.font = `700 ${fSize}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(zm.label, (x1 + x2) / 2, y1 + hh / 2);
        }
      }

      // Individual ULD Rack Bay outlines inside their color-coded zones
      for (const bay of state.rackBayList) {
        const bw = Math.max(cell * 1.55, 14);
        const bh = cell * 1.3;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle =
          bay.zone === 'PHARMA_COLD'
            ? '#22D3EE'
            : bay.zone === 'DGR_VAULT'
              ? '#FBBF24'
              : bay.zone === 'EXPORT_STAGE'
                ? '#818CF8'
                : '#7DD3FC';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(px(bay.x) - bw / 2, py(bay.y) - bh / 2, bw, bh, 3);
        ctx.fill();
        ctx.stroke();
      }

      // ETV Steel Rail Track inside Hall A
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px(4.0), py(ETV_RAIL_Y - 0.34), (MAIN_HALL_RIGHT_X - 5.2) * cell, cell * 0.68);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px(4.2), py(ETV_RAIL_Y - 0.14));
      ctx.lineTo(px(MAIN_HALL_RIGHT_X - 1.4), py(ETV_RAIL_Y - 0.14));
      ctx.moveTo(px(4.2), py(ETV_RAIL_Y + 0.14));
      ctx.lineTo(px(MAIN_HALL_RIGHT_X - 1.4), py(ETV_RAIL_Y + 0.14));
      ctx.stroke();

      // 4C. BUP Breakdown & Build-Up Corridor (inside Hall A — spacious header strip + generous station cards)
      const bupBoxTop = py(BUP_LANE_Y - 1.25);
      const bupBoxH = cell * 2.45;
      const bupBoxW = (MAIN_HALL_RIGHT_X - 4.6) * cell;
      ctx.fillStyle = 'rgba(240, 253, 250, 0.92)';
      ctx.strokeStyle = '#5EEAD4';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px(3.6), bupBoxTop, bupBoxW, bupBoxH, 4);
      ctx.fill();
      ctx.stroke();
      // Subtle top label strip
      const bupHeaderH = Math.max(11, cell * 0.72);
      ctx.fillStyle = 'rgba(204, 251, 241, 0.85)';
      ctx.beginPath();
      ctx.roundRect(px(3.6), bupBoxTop, bupBoxW, bupHeaderH, [4, 4, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#0F766E';
      ctx.font = `700 ${Math.max(6.6, cell * 0.34)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('BUP WORKSTATIONS · BREAKDOWN (IMPORT) & BUILD-UP (EXPORT)', px(4.3), bupBoxTop + bupHeaderH / 2);

      for (const bup of state.bupStations) {
        const bw = cell * 6.0;
        const bh = cell * 1.15;
        const byCenter = bupBoxTop + bupHeaderH + (bupBoxH - bupHeaderH) / 2;
        ctx.fillStyle = bup.kind === 'BREAKDOWN' ? '#E0F2FE' : '#CCFBF1';
        ctx.strokeStyle = bup.kind === 'BREAKDOWN' ? '#0284C7' : '#0D9488';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(px(bup.x) - bw / 2, byCenter - bh / 2, bw, bh, 3.5);
        ctx.fill();
        ctx.stroke();
        const label = bup.kind === 'BREAKDOWN' ? 'BD · BREAKDOWN' : 'BU · BUILD-UP';
        const fSize = Math.max(6.2, Math.min(cell * 0.33, (bw - 10) / (label.length * 0.62)));
        ctx.fillStyle = bup.kind === 'BREAKDOWN' ? '#075985' : '#115E59';
        ctx.font = `700 ${fSize}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px(bup.x), byCenter);
      }

      // 4C-2. Dedicated 2-Lane Indoor Electric Forklift Aisle (between BUP and X-Ray inside Hall A)
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(px(3.6), py(HALL_AISLE_WEST_Y - 0.62), (MAIN_HALL_RIGHT_X - 4.6) * cell, cell * 2.24);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(px(3.6), py(HALL_AISLE_WEST_Y - 0.62));
      ctx.lineTo(px(MAIN_HALL_RIGHT_X - 1.0), py(HALL_AISLE_WEST_Y - 0.62));
      ctx.moveTo(px(3.6), py(HALL_AISLE_EAST_Y + 0.62));
      ctx.lineTo(px(MAIN_HALL_RIGHT_X - 1.0), py(HALL_AISLE_EAST_Y + 0.62));
      ctx.stroke();
      ctx.strokeStyle = '#94A3B8';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(px(3.6), py((HALL_AISLE_WEST_Y + HALL_AISLE_EAST_Y) / 2));
      ctx.lineTo(px(MAIN_HALL_RIGHT_X - 1.0), py((HALL_AISLE_WEST_Y + HALL_AISLE_EAST_Y) / 2));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(100, 116, 139, 0.72)';
      ctx.font = `700 ${Math.max(6.2, cell * 0.3)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('INDOOR MHE FORKLIFT CORRIDOR (2-LANE)', px(MAIN_HALL_RIGHT_X - 1.6), py((HALL_AISLE_WEST_Y + HALL_AISLE_EAST_Y) / 2));
      ctx.textAlign = 'left';

      // 4D. Aviation Security (X-Ray / ETD) & e-AWB Customs Corridor (inside Hall A — clean header strip + readable tunnels)
      const xrBoxTop = py(XRAY_CUSTOMS_Y - 1.32);
      const xrBoxH = cell * 2.55;
      const xrBoxW = (MAIN_HALL_RIGHT_X - 4.6) * cell;
      ctx.fillStyle = 'rgba(245, 243, 255, 0.92)';
      ctx.strokeStyle = '#C4B5FD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px(3.6), xrBoxTop, xrBoxW, xrBoxH, 4);
      ctx.fill();
      ctx.stroke();
      const xrHeaderH = Math.max(11, cell * 0.72);
      ctx.fillStyle = 'rgba(237, 233, 254, 0.92)';
      ctx.beginPath();
      ctx.roundRect(px(3.6), xrBoxTop, xrBoxW, xrHeaderH, [4, 4, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#5B21B6';
      ctx.font = `700 ${Math.max(6.6, cell * 0.34)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('AVIATION SECURITY · DUAL-VIEW X-RAY / ETD & e-AWB CUSTOMS CLEARANCE', px(4.3), xrBoxTop + xrHeaderH / 2);
      ctx.textBaseline = 'alphabetic';

      // 5. Landside Forwarding Yard & Highway (drawn ONLY under West Hall A so Hall B L-wing is NEVER cut off!)
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px(0), py(CTB_BOTTOM_Y), px(ANNEX_LEFT_X - 0.6) - px(0), py(AIR_GRID_HEIGHT) - py(CTB_BOTTOM_Y));
      ctx.fillRect(px(ANNEX_LEFT_X - 0.6), py(YARD_MANEUVER_Y + 0.3), px(AIR_GRID_WIDTH) - px(ANNEX_LEFT_X - 0.6), py(AIR_GRID_HEIGHT) - py(YARD_MANEUVER_Y + 0.3));

      // Dock Seals
      for (const dock of state.docks) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(px(dock.x - 1.1), py(CTB_BOTTOM_Y - 0.1), cell * 2.2, cell * 0.45);
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${Math.max(7.5, cell * 0.4)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(dock.id, px(dock.x), py(DOCK_BAY_Y + 0.95));
      }

      // TDAS Gate line
      ctx.strokeStyle = '#4F46E5';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(px(0), py(TDAS_GATE_Y));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(TDAS_GATE_Y));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#4338CA';
      ctx.font = `700 ${Math.max(7, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('TDAS APPOINTMENT GATE', px(1.2), py(TDAS_GATE_Y - 0.35));

      // Wide 4-Lane Outer Landside Truck Highway (2 Inbound Lanes + Double-Amber Median + 2 Outbound Lanes)
      ctx.fillStyle = '#334155';
      ctx.fillRect(px(0), py(LANDSIDE_IN_1_Y - 0.9), AIR_GRID_WIDTH * cell, py(LANDSIDE_OUT_2_Y + 1.1) - py(LANDSIDE_IN_1_Y - 0.9));

      // Dashed lane dividers within Inbound (L1/L2) and Outbound (L3/L4)
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(px(0), py((LANDSIDE_IN_1_Y + LANDSIDE_IN_2_Y) / 2));
      ctx.lineTo(px(AIR_GRID_WIDTH), py((LANDSIDE_IN_1_Y + LANDSIDE_IN_2_Y) / 2));
      ctx.moveTo(px(0), py((LANDSIDE_OUT_1_Y + LANDSIDE_OUT_2_Y) / 2));
      ctx.lineTo(px(AIR_GRID_WIDTH), py((LANDSIDE_OUT_1_Y + LANDSIDE_OUT_2_Y) / 2));
      ctx.stroke();
      ctx.setLineDash([]);

      // Double-amber highway median separating Inbound vs Outbound Truck Lanes
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(0), py(LANDSIDE_MEDIAN_Y - 0.08));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(LANDSIDE_MEDIAN_Y - 0.08));
      ctx.moveTo(px(0), py(LANDSIDE_MEDIAN_Y + 0.08));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(LANDSIDE_MEDIAN_Y + 0.08));
      ctx.stroke();

      // Highway direction stencils & Warehouse Destination Pill
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('INBOUND FREIGHTER TRUCK LANES (2-LANE) ▸', px(1.5), py(LANDSIDE_IN_1_Y - 0.3));
      ctx.fillText('OUTBOUND DISPATCH EXPRESS LANES (2-LANE) ▸', px(1.5), py(LANDSIDE_OUT_2_Y + 0.7));

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(px(AIR_GRID_WIDTH - 18.2), py(LANDSIDE_OUT_1_Y - 0.45), cell * 17.0, cell * 1.4, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(7, cell * 0.4)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('→ TO OSCORP WAREHOUSES (WMS)', px(AIR_GRID_WIDTH - 9.7), py(LANDSIDE_OUT_1_Y + 0.25));

      // Border frame
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.strokeRect(px(0), py(0), AIR_GRID_WIDTH * cell, AIR_GRID_HEIGHT * cell);
    },
    []
  );

  const renderRackLayer = useCallback(
    (
      state: AirSimulationState,
      w: number,
      h: number,
      dpr: number,
      cell: number,
      ox: number,
      oy: number
    ) => {
      if (!rackCanvasRef.current) {
        rackCanvasRef.current = document.createElement('canvas');
      }
      const off = rackCanvasRef.current;
      off.width = Math.round(w * dpr);
      off.height = Math.round(h * dpr);
      const ctx = off.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const px = (x: number) => ox + x * cell;
      const py = (y: number) => oy + y * cell;

      for (const bay of state.rackBayList) {
        if (!bay.uld) continue;
        const bw = Math.max(cell * 1.25, 11);
        const bh = cell * 0.95;
        ctx.fillStyle = uldColor(bay.uld);
        ctx.beginPath();
        ctx.roundRect(px(bay.x) - bw / 2, py(bay.y) - bh / 2, bw, bh, 2.5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.max(6.5, cell * 0.34)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const sym =
          bay.uld.type === 'RKN'
            ? bay.uld.tempAlarm
              ? '!'
              : '*'
            : bay.uld.type === 'DGR'
              ? 'DG'
              : bay.uld.type === 'VAL'
                ? 'V'
                : bay.uld.flow === 'EXPORT'
                  ? 'E'
                  : 'I';
        ctx.fillText(sym, px(bay.x), py(bay.y));
      }
    },
    []
  );

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      if (!isPlaying && !dirtyRef.current) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      dirtyRef.current = false;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const { w, h } = sizeRef.current;
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const state = simRef.current;
      const { cell, ox, oy } = computeTransform(w, h);
      const px = (x: number) => ox + x * cell;
      const py = (y: number) => oy + y * cell;

      const staticKey = `${state.layoutId}|${state.rackBayList[0]?.y ?? 0}|${w}|${h}|${dpr}|${zoom}|${pan.x}|${pan.y}`;
      if (staticKey !== lastStaticKeyRef.current) {
        renderStaticLayer(state, w, h, dpr, cell, ox, oy);
        lastStaticKeyRef.current = staticKey;
        lastRackRevRef.current = -1;
      }

      if (state.rackRevision !== lastRackRevRef.current) {
        renderRackLayer(state, w, h, dpr, cell, ox, oy);
        lastRackRevRef.current = state.rackRevision;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (staticCanvasRef.current) {
        ctx.drawImage(staticCanvasRef.current, 0, 0, w, h);
      }
      if (rackCanvasRef.current) {
        ctx.drawImage(rackCanvasRef.current, 0, 0, w, h);
      }

      // Overlays (exact Pharma Cold bounds so it never bleeds into DGR Vault)
      if (overlays.coldChainHeatmap) {
        const coldBays = state.rackBayList.filter((b) => b.zone === 'PHARMA_COLD');
        if (coldBays.length > 0) {
          const minX = Math.min(...coldBays.map((b) => b.x)) - 1.15;
          const maxX = Math.max(...coldBays.map((b) => b.x)) + 1.15;
          ctx.fillStyle = state.chaos.chillerOutage
            ? 'rgba(225, 29, 72, 0.16)'
            : 'rgba(6, 182, 212, 0.10)';
          ctx.fillRect(
            px(minX),
            py(ETV_NORTH_RACK_Y - 2.1),
            (maxX - minX) * cell,
            (ETV_SOUTH_RACK_Y - ETV_NORTH_RACK_Y + 3.25) * cell
          );
        }
      }
      if (overlays.gseLanes) {
        ctx.strokeStyle = 'rgba(79, 70, 229, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px(1), py(GSE_UPPER_LANE_Y));
        ctx.lineTo(px(AIR_GRID_WIDTH - 1), py(GSE_UPPER_LANE_Y));
        ctx.moveTo(px(1), py(GSE_LOWER_LANE_Y));
        ctx.lineTo(px(AIR_GRID_WIDTH - 1), py(GSE_LOWER_LANE_Y));
        ctx.stroke();
      }

      // X-Ray Tunnels (wide, readable Dual-View X-Ray scanners with animated cyan scan beam / ETD alarm)
      const xrBoxTopDyn = py(XRAY_CUSTOMS_Y - 1.32);
      const xrHeaderHDyn = Math.max(11, cell * 0.72);
      const xrCenterY = xrBoxTopDyn + xrHeaderHDyn + (cell * 2.55 - xrHeaderHDyn) / 2;
      for (const xr of state.xrayTunnels) {
        const bw = cell * 6.0;
        const bh = cell * 1.22;
        const x = px(xr.x) - bw / 2;
        const y = xrCenterY - bh / 2;
        // Side conveyor roller rollers
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(x - cell * 0.45, y + bh * 0.22, cell * 0.45, bh * 0.56);
        ctx.fillRect(x + bw, y + bh * 0.22, cell * 0.45, bh * 0.56);

        ctx.fillStyle =
          xr.state === 'FAULTED'
            ? '#FFE4E6'
            : xr.state === 'ETD_ALARM'
              ? '#FEF3C7'
              : '#FFFFFF';
        ctx.strokeStyle =
          xr.state === 'FAULTED'
            ? '#E11D48'
            : xr.state === 'ETD_ALARM'
              ? '#D97706'
              : '#7C3AED';
        ctx.lineWidth = selectedEntity?.kind === 'XRAY' && selectedEntity.id === xr.id ? 2.6 : 1.3;
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, 3.5);
        ctx.fill();
        ctx.stroke();

        if (xr.state === 'SCANNING') {
          const scanOffset = ((Math.sin(state.simSeconds * 6) + 1) / 2) * (bw - 6);
          ctx.fillStyle = 'rgba(6, 182, 212, 0.5)';
          ctx.fillRect(x + 2 + scanOffset, y + 2, 4, bh - 4);
        }

        const shortId = xr.id.replace('XRAY-', 'XR-');
        const statusText =
          xr.state === 'ETD_ALARM'
            ? `${shortId} · ETD HOLD`
            : xr.state === 'FAULTED'
              ? `${shortId} · FAULT`
              : xr.state === 'SCANNING'
                ? `${shortId} · SCAN (${xr.queue.length})`
                : `${shortId} · Q:${xr.queue.length}`;
        const fSize = Math.max(6.2, Math.min(cell * 0.33, (bw - 10) / (statusText.length * 0.62)));
        ctx.fillStyle =
          xr.state === 'FAULTED'
            ? '#9F1239'
            : xr.state === 'ETD_ALARM'
              ? '#92400E'
              : '#3B0764';
        ctx.font = `700 ${fSize}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(statusText, px(xr.x), xrCenterY);
      }

      // ETV Shuttles (detailed rail-guided transfer vehicle with bogies & roller bridge)
      for (const etv of state.etvs) {
        const ew = cell * 1.9;
        const eh = cell * 1.45;
        const ex = px(etv.x);
        const ey = py(etv.y);
        // Steel rail bogie wheels
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(ex - ew * 0.48, ey - eh * 0.56, ew * 0.24, eh * 0.16);
        ctx.fillRect(ex + ew * 0.24, ey - eh * 0.56, ew * 0.24, eh * 0.16);
        ctx.fillRect(ex - ew * 0.48, ey + eh * 0.4, ew * 0.24, eh * 0.16);
        ctx.fillRect(ex + ew * 0.24, ey + eh * 0.4, ew * 0.24, eh * 0.16);
        // Main ETV bridge chassis
        ctx.fillStyle = '#4F46E5';
        ctx.strokeStyle = '#1E1B4B';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(ex - ew / 2, ey - eh / 2, ew, eh, 3);
        ctx.fill();
        ctx.stroke();
        // Safety yellow end bumpers
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(ex - ew / 2 + 1, ey - eh * 0.38, 2.5, eh * 0.76);
        ctx.fillRect(ex + ew / 2 - 3.5, ey - eh * 0.38, 2.5, eh * 0.76);
        if (etv.activeUld) {
          ctx.fillStyle = uldColor(etv.activeUld);
          ctx.beginPath();
          ctx.roundRect(ex - ew * 0.3, ey - eh * 0.32, ew * 0.6, eh * 0.64, 2);
          ctx.fill();
        }
      }

      // Aircraft Loaders (Detailed Scissor-Platform MDL & LDL with cab, rollers & beacon)
      for (const l of state.loaders) {
        const lw = cell * 1.75;
        const lh = cell * 1.15;
        const lx = px(l.x);
        const ly = py(l.y);
        // Rubber tires
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(lx - lw * 0.44, ly - lh * 0.58, lw * 0.22, lh * 0.16);
        ctx.fillRect(lx + lw * 0.22, ly - lh * 0.58, lw * 0.22, lh * 0.16);
        ctx.fillRect(lx - lw * 0.44, ly + lh * 0.42, lw * 0.22, lh * 0.16);
        ctx.fillRect(lx + lw * 0.22, ly + lh * 0.42, lw * 0.22, lh * 0.16);
        // Elevating roller deck chassis
        ctx.fillStyle =
          l.state === 'FAULTED'
            ? '#E11D48'
            : l.state === 'REPAIRING'
              ? '#F59E0B'
              : l.kind === 'MDL'
                ? '#EA580C'
                : '#D97706';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = selectedEntity?.kind === 'LOADER' && selectedEntity.id === l.id ? 2.4 : 1.1;
        ctx.beginPath();
        ctx.roundRect(lx - lw / 2, ly - lh / 2, lw, lh, 2.5);
        ctx.fill();
        ctx.stroke();
        // Metallic roller bed inset
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(lx - lw * 0.36, ly - lh * 0.34, lw * 0.56, lh * 0.68);
        // Operator cab on side
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(lx + lw * 0.24, ly - lh * 0.32, lw * 0.2, lh * 0.64);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(lx + lw * 0.28, ly - lh * 0.24, lw * 0.12, lh * 0.48);
        if (l.activeUld) {
          ctx.fillStyle = uldColor(l.activeUld);
          ctx.beginPath();
          ctx.roundRect(lx - lw * 0.34, ly - lh * 0.3, lw * 0.52, lh * 0.6, 1.5);
          ctx.fill();
        }
      }

      // Bigger, Modernized Electric GSE Tow-Tractor + Linked Roller Dollies + ID Tag
      for (const dt of state.dollyTrains) {
        if (overlays.flowVectors && dt.trail.length > 2) {
          ctx.strokeStyle = 'rgba(79, 70, 229, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          dt.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(px(pt.x), py(pt.y));
            else ctx.lineTo(px(pt.x), py(pt.y));
          });
          ctx.stroke();
        }
        const isSelDolly = selectedEntity?.kind === 'DOLLY' && selectedEntity.id === dt.id;
        ctx.save();
        ctx.translate(px(dt.x), py(dt.y));
        ctx.rotate(dt.renderHeadingRad ?? dt.headingRad);

        if (isSelDolly) {
          ctx.strokeStyle = '#4F46E5';
          ctx.lineWidth = 2;
          ctx.strokeRect(-cell * 2.1, -cell * 0.62, cell * 2.95, cell * 1.24);
        }

        if (dt.vehicleKind === 'HEAVY_TRANSPORTER') {
          // Modern Self-Propelled Wide-Deck Main-Deck Cargo Transporter (carries up to 3 ULDs!)
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-cell * 1.5, -cell * 0.56, cell * 0.34, cell * 0.14);
          ctx.fillRect(-cell * 1.5, cell * 0.42, cell * 0.34, cell * 0.14);
          ctx.fillRect(cell * 0.65, -cell * 0.56, cell * 0.34, cell * 0.14);
          ctx.fillRect(cell * 0.65, cell * 0.42, cell * 0.34, cell * 0.14);

          // Wide flatbed roller chassis
          ctx.fillStyle = '#F8FAFC';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(-cell * 1.65, -cell * 0.5, cell * 2.75, cell * 1.0, 4);
          ctx.fill();
          ctx.stroke();
          // High-vis amber side rails
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(-cell * 1.55, -cell * 0.46, cell * 1.85, cell * 0.1);
          ctx.fillRect(-cell * 1.55, cell * 0.36, cell * 1.85, cell * 0.1);
          // Metallic roller bed inset
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(-cell * 1.5, -cell * 0.32, cell * 1.75, cell * 0.64);
          // Carried ULD(s) on deck
          if (dt.carrying.length > 0) {
            ctx.fillStyle = uldColor(dt.carrying[0]);
            ctx.beginPath();
            ctx.roundRect(-cell * 1.38, -cell * 0.3, cell * 1.52, cell * 0.6, 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.55)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
          // Sleek low-slung forward glass cockpit cab
          ctx.fillStyle = '#312E81';
          ctx.beginPath();
          ctx.roundRect(cell * 0.38, -cell * 0.44, cell * 0.68, cell * 0.88, 3);
          ctx.fill();
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.roundRect(cell * 0.68, -cell * 0.34, cell * 0.3, cell * 0.68, 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(cell * 1.04, -cell * 0.34, 2.2, cell * 0.18);
          ctx.fillRect(cell * 1.04, cell * 0.16, 2.2, cell * 0.18);
        } else {
          // Heavy-duty towbar hitch connecting tractor to dolly
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(-cell * 0.48, 0);
          ctx.lineTo(-cell * 0.82, 0);
          ctx.stroke();

          // Larger Steel Roller Dolly Flatbed Trailer with Corner Tires
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-cell * 1.85, -cell * 0.54, cell * 0.26, cell * 0.12);
          ctx.fillRect(-cell * 1.85, cell * 0.42, cell * 0.26, cell * 0.12);
          ctx.fillRect(-cell * 1.08, -cell * 0.54, cell * 0.26, cell * 0.12);
          ctx.fillRect(-cell * 1.08, cell * 0.42, cell * 0.26, cell * 0.12);

          ctx.fillStyle = '#E2E8F0';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(-cell * 1.98, -cell * 0.46, cell * 1.18, cell * 0.92, 2.5);
          ctx.fill();
          ctx.stroke();
          if (dt.carrying.length > 0) {
            ctx.fillStyle = uldColor(dt.carrying[0]);
            ctx.beginPath();
            ctx.roundRect(-cell * 1.88, -cell * 0.38, cell * 0.98, cell * 0.76, 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.5)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          // Modern Electric Aviation Tug Tractor (larger 1.4x, curved cab, headlights, beacon)
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-cell * 0.42, -cell * 0.5, cell * 0.26, cell * 0.12);
          ctx.fillRect(-cell * 0.42, cell * 0.38, cell * 0.26, cell * 0.12);
          ctx.fillRect(cell * 0.28, -cell * 0.5, cell * 0.26, cell * 0.12);
          ctx.fillRect(cell * 0.28, cell * 0.38, cell * 0.26, cell * 0.12);

          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(-cell * 0.52, -cell * 0.44, cell * 1.24, cell * 0.88, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#4F46E5';
          ctx.fillRect(-cell * 0.42, -cell * 0.34, cell * 0.5, cell * 0.68);
          // Panoramic cyan windshield
          ctx.fillStyle = '#0EA5E9';
          ctx.beginPath();
          ctx.roundRect(cell * 0.22, -cell * 0.3, cell * 0.34, cell * 0.6, 2);
          ctx.fill();
          // LED headlights
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(cell * 0.66, -cell * 0.32, 2.2, cell * 0.18);
          ctx.fillRect(cell * 0.66, cell * 0.14, 2.2, cell * 0.18);
          // Flashing amber roof beacon
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(cell * 0.04, 0, Math.max(1.8, cell * 0.13), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Crisp mini vehicle ID pill above each tug
        ctx.fillStyle = isSelDolly ? '#4F46E5' : 'rgba(15, 23, 42, 0.82)';
        ctx.beginPath();
        ctx.roundRect(px(dt.x) - 13, py(dt.y) - cell * 0.92 - 7, 26, 11, 3);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.max(6.5, cell * 0.34)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dt.label, px(dt.x), py(dt.y) - cell * 0.92 - 1.5);
      }

      // Modern Larger Electric Counterbalance Forklifts (2-Lane MHE Corridor)
      for (const fl of state.forklifts) {
        ctx.save();
        ctx.translate(px(fl.x), py(fl.y));
        ctx.rotate(fl.renderHeadingRad ?? fl.headingRad);

        // Soft shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.beginPath();
        ctx.roundRect(-cell * 0.62, -cell * 0.38, cell * 1.4, cell * 0.84, 3);
        ctx.fill();

        // Twin steel mast forks extending forward
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cell * 0.44, -cell * 0.22);
        ctx.lineTo(cell * 1.05, -cell * 0.22);
        ctx.moveTo(cell * 0.44, cell * 0.22);
        ctx.lineTo(cell * 1.05, cell * 0.22);
        ctx.stroke();

        // Hydraulic mast crossbar
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(cell * 0.4, -cell * 0.32, cell * 0.14, cell * 0.64);

        // Carried AWB cargo pallet with shrink-wrap bands
        if (fl.carrying) {
          ctx.fillStyle = fl.carrying.flow === 'EXPORT' ? '#4F46E5' : '#0D9488';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.roundRect(cell * 0.56, -cell * 0.34, cell * 0.62, cell * 0.68, 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(cell * 0.74, -cell * 0.32);
          ctx.lineTo(cell * 0.74, cell * 0.32);
          ctx.moveTo(cell * 1.0, -cell * 0.32);
          ctx.lineTo(cell * 1.0, cell * 0.32);
          ctx.stroke();
        }

        // Rubber tires
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-cell * 0.44, -cell * 0.44, cell * 0.28, cell * 0.12);
        ctx.fillRect(-cell * 0.44, cell * 0.32, cell * 0.28, cell * 0.12);
        ctx.fillRect(cell * 0.14, -cell * 0.44, cell * 0.26, cell * 0.12);
        ctx.fillRect(cell * 0.14, cell * 0.32, cell * 0.26, cell * 0.12);

        // Curved lithium-ion counterbalance chassis
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(-cell * 0.6, -cell * 0.38, cell * 1.04, cell * 0.76, 4);
        ctx.fill();
        ctx.stroke();

        // Dark rear counterweight & overhead ROPS safety cabin
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(-cell * 0.56, -cell * 0.3, cell * 0.26, cell * 0.6, 2.5);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(-cell * 0.24, -cell * 0.28, cell * 0.54, cell * 0.56, 2);
        ctx.fill();

        // Blue LED safety spotter beam
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(cell * 0.26, 0, Math.max(1.5, cell * 0.1), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Landside Forwarder Box Trucks & Air-Ride Reefer Semis (Port-grade articulated semi art)
      for (const trk of state.trucks) {
        ctx.save();
        ctx.translate(px(trk.x), py(trk.y));
        ctx.rotate(trk.renderHeadingRad ?? trk.headingRad);

        // Shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.beginPath();
        ctx.roundRect(-cell * 1.48, -cell * 0.42, cell * 2.8, cell * 0.96, 3);
        ctx.fill();

        // Long Cargo Trailer
        ctx.fillStyle = trk.customsBlocked
          ? '#FFE4E6'
          : trk.kind === 'REEFER_SEMI'
            ? '#F0FDFA'
            : '#FFFFFF';
        ctx.strokeStyle = trk.customsBlocked ? '#E11D48' : '#334155';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(-cell * 1.45, -cell * 0.45, cell * 2.05, cell * 0.9, 2.5);
        ctx.fill();
        ctx.stroke();

        // Trailer livery stripe & reefer unit
        ctx.fillStyle = trk.flow === 'PICKUP_IMPORT' ? '#0284C7' : '#4F46E5';
        ctx.fillRect(-cell * 1.32, -cell * 0.14, cell * 1.78, cell * 0.28);
        if (trk.kind === 'REEFER_SEMI') {
          ctx.fillStyle = '#0891B2';
          ctx.fillRect(cell * 0.46, -cell * 0.36, cell * 0.14, cell * 0.72);
        }

        // Tractor Cab (aerodynamic nose, dark curved windshield, headlights)
        ctx.fillStyle = trk.flow === 'PICKUP_IMPORT' ? '#0369A1' : '#3730A3';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cell * 0.66, -cell * 0.4, cell * 0.66, cell * 0.8, 3);
        ctx.fill();
        ctx.stroke();
        // Windshield
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(cell * 1.0, -cell * 0.3, cell * 0.22, cell * 0.6, 1.5);
        ctx.fill();
        // Headlights
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(cell * 1.28, -cell * 0.32, 2, cell * 0.16);
        ctx.fillRect(cell * 1.28, cell * 0.16, 2, cell * 0.16);
        ctx.restore();
      }

      // Live ATC Runway Status Signal Lights (RWSL) for 09L Landing & 09R Takeoff + Hold-Short Stop Bars
      const landingActive = state.freighters.some(
        (f) => f.phase === 'TAXIING_IN' && (f.arrivalStage ?? 'LANDING') === 'LANDING'
      );
      const takeoffActive = state.freighters.some(
        (f) =>
          f.phase === 'TAXIING_OUT' ||
          (f.phase === 'PUSHBACK' && f.y <= HOLD_LINE_Y + 0.5)
      );
      const sigPulse = Math.sin(state.simSeconds * 8) > 0;

      // 09L Landing Signal Pillar (top-right of Lane 1)
      const drawRunwaySignal = (
        gx: number,
        gy: number,
        active: boolean,
        activeText: string,
        clearText: string
      ) => {
        const sx = px(gx);
        const sy = py(gy);
        const bw = cell * 11.2;
        const bh = Math.max(14, cell * 1.15);
        ctx.fillStyle = active ? '#7F1D1D' : '#064E3B';
        ctx.strokeStyle = active ? (sigPulse ? '#FB7185' : '#EF4444') : '#34D399';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(sx - bw / 2, sy - bh / 2, bw, bh, 4);
        ctx.fill();
        ctx.stroke();
        // Glowing beacon dot
        ctx.fillStyle = active ? (sigPulse ? '#F43F5E' : '#FCA5A5') : '#10B981';
        ctx.beginPath();
        ctx.arc(sx - bw / 2 + 8, sy, Math.max(2.5, cell * 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.max(6.8, cell * 0.38)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(active ? activeText : clearText, sx - bw / 2 + 15, sy);
      };

      drawRunwaySignal(62.5, LANDING_RUNWAY_Y - 1.5, landingActive, '09L LANDING ACTIVE', '09L CLEAR');
      drawRunwaySignal(62.5, TAKEOFF_RUNWAY_Y - 1.6, takeoffActive, '09R TAKEOFF ACTIVE', '09R CLEAR');

      // Illuminated Red Stop-Bar Lights across Stand Hold-Short crossings whenever 09R Takeoff is active!
      if (takeoffActive) {
        ctx.fillStyle = sigPulse ? '#EF4444' : '#FCA5A5';
        for (const s of state.stands) {
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.arc(px(s.xCenter + k * 0.8), py(HOLD_LINE_Y), Math.max(2, cell * 0.16), 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(px(s.xCenter + k * 0.8), py(MEDIAN_2_Y + 0.2), Math.max(2, cell * 0.16), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Freighters (drawn last so wings clear apron markings crisply)
      for (const f of state.freighters) {
        drawFreighter(
          ctx,
          f,
          state.simSeconds,
          px,
          py,
          cell,
          selectedEntity?.kind === 'FREIGHTER' && selectedEntity.id === f.id
        );
      }

      // Live Cold-Room temp pill neatly right-aligned inside Pharma Cold header (zero text overlap!)
      const coldBaysForBadge = state.rackBayList.filter((b) => b.zone === 'PHARMA_COLD');
      const coldRightX =
        coldBaysForBadge.length > 0
          ? Math.max(...coldBaysForBadge.map((b) => b.x)) + 1.15
          : 12.0;
      const pharmaHeaderH = Math.max(14, cell * 0.98);
      const pharmaHeaderY = py(ETV_NORTH_RACK_Y - 2.1);
      const pillW = Math.max(30, cell * 3.4);
      const pillH = Math.max(10, pharmaHeaderH - 4);
      const pillX = px(coldRightX) - pillW - 3;
      const pillY = pharmaHeaderY + (pharmaHeaderH - pillH) / 2;
      ctx.fillStyle = state.chaos.chillerOutage ? '#E11D48' : '#0891B2';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 3);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(6.2, cell * 0.32)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${state.coldRoomTempC.toFixed(1)}°C`, pillX + pillW / 2, pillY + pillH / 2);

      // Fog weather veil
      if (state.chaos.fogGroundStop) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
        ctx.fillRect(px(0), py(0), AIR_GRID_WIDTH * cell, py(APRON_EDGE_Y) - py(0));
      }

      // Locate Ping
      if (locatePing && Date.now() - locatePing.triggeredAt < 2500) {
        const age = (Date.now() - locatePing.triggeredAt) / 2500;
        const radius = cell * (1 + age * 4.5);
        ctx.strokeStyle = locatePing.color;
        ctx.globalAlpha = 1 - age;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px(locatePing.x), py(locatePing.y), radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Clickable Map Action Prompts
      for (const p of state.manualPrompts) {
        const sx = px(p.x);
        const sy = py(p.y);
        ctx.font = `700 ${Math.max(8, cell * 0.46)}px "Inter", sans-serif`;
        const wText = ctx.measureText(p.label).width;
        const pw = wText + 16;
        const ph = 20;
        ctx.fillStyle =
          p.severity === 'critical'
            ? '#E11D48'
            : p.severity === 'warn'
              ? '#D97706'
              : '#4F46E5';
        ctx.beginPath();
        ctx.roundRect(sx - pw / 2, sy - ph / 2, pw, ph, 10);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, sx, sy);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [computeTransform, isPlaying, locatePing, maxDpr, overlays, pan.x, pan.y, renderRackLayer, renderStaticLayer, selectedEntity, simRef, zoom]);

  const toGrid = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const { cell, ox, oy } = computeTransform(sizeRef.current.w, sizeRef.current.h);
    return {
      x: (clientX - rect.left - ox) / cell,
      y: (clientY - rect.top - oy) / cell,
      sx: clientX - rect.left,
      sy: clientY - rect.top,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
      setPan({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy });
      return;
    }

    const tip = tooltipRef.current;
    const g = toGrid(e.clientX, e.clientY);
    if (!tip || !g) return;
    const state = simRef.current;

    const flight = state.freighters.find(
      (f) => Math.abs(f.x - g.x) < f.lengthCells * 0.5 && Math.abs(f.y - g.y) < 1.8
    );
    const dolly = !flight
      ? state.dollyTrains.find((d) => Math.abs(d.x - g.x) < 1.8 && Math.abs(d.y - g.y) < 1.2)
      : null;
    const fl = !flight && !dolly
      ? state.forklifts.find((x) => Math.abs(x.x - g.x) < 1.4 && Math.abs(x.y - g.y) < 1.0)
      : null;
    const trk = !flight && !dolly && !fl
      ? state.trucks.find((t) => Math.abs(t.x - g.x) < 2.0 && Math.abs(t.y - g.y) < 1.2)
      : null;
    const ldr = !flight && !dolly && !fl && !trk
      ? state.loaders.find((l) => Math.abs(l.x - g.x) < 1.3 && Math.abs(l.y - g.y) < 1.0)
      : null;
    const etv = !flight && !dolly && !fl && !trk && !ldr
      ? state.etvs.find((e2) => Math.abs(e2.x - g.x) < 1.4 && Math.abs(e2.y - g.y) < 1.1)
      : null;
    const bay = !flight && !dolly && !fl && !trk && !ldr && !etv
      ? state.rackBayList.find((b) => Math.abs(b.x - g.x) < 1.0 && Math.abs(b.y - g.y) < 0.85)
      : null;
    const xr = !flight && !dolly && !fl && !trk && !ldr && !etv && !bay
      ? state.xrayTunnels.find((t) => Math.abs(t.x - g.x) < 3.1 && Math.abs(t.y + 0.3 - g.y) < 1.1)
      : null;

    if (flight) {
      tip.textContent = `${flight.callsign} (${flight.model}) · ${flight.phase} · Off ${flight.unloadedCount}/${flight.totalImportCount}`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (dolly) {
      tip.textContent = `${dolly.label} GSE Tug · ${dolly.state} · Carrying ${dolly.carrying.length > 0 ? dolly.carrying[0].id : 'Empty'} · ${dolly.tripsCompleted} trips`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (fl) {
      tip.textContent = `${fl.label} Electric Forklift · ${fl.state} · ${fl.carrying ? fl.carrying.awbId : 'Unloaded'}`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (trk) {
      tip.textContent = `${trk.label} (${trk.kind}) · ${trk.flow} · ${trk.phase}`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (ldr) {
      tip.textContent = `${ldr.label} (${ldr.kind}) · ${ldr.state} · ${ldr.movesCompleted} moves`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (etv) {
      tip.textContent = `${etv.label} Rail Shuttle · ${etv.state} · ${etv.movesCompleted} moves`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (bay) {
      tip.textContent = bay.uld
        ? `${bay.code} · ${bay.uld.type} (${bay.uld.awbId}) · ${bay.uld.tempC.toFixed(1)}°C`
        : `${bay.code} · ${bay.zone} (Empty)`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else if (xr) {
      tip.textContent = `${xr.label} · ${xr.state} · Queue ${xr.queue.length}`;
      tip.style.opacity = '1';
      tip.style.transform = `translate3d(${g.sx + 12}px, ${g.sy + 12}px, 0)`;
    } else {
      tip.style.opacity = '0';
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragRef.current.moved) return;
    const g = toGrid(e.clientX, e.clientY);
    if (!g) return;
    const state = simRef.current;

    // 1. Check clickable manual action popups first
    const prompt = state.manualPrompts.find(
      (p) => Math.abs(p.x - g.x) < 3.4 && Math.abs(p.y - g.y) < 1.2
    );
    if (prompt && onExecuteManualAction) {
      onExecuteManualAction(prompt.kind, prompt.targetId);
      dirtyRef.current = true;
      return;
    }

    // 2. Entity selection (all vehicles, loaders, ETVs, bays, X-Rays, docks)
    const f = state.freighters.find(
      (x) => Math.abs(x.x - g.x) < x.lengthCells * 0.55 && Math.abs(x.y - g.y) < 2.2
    );
    if (f) return onSelectEntity({ kind: 'FREIGHTER', id: f.id });

    const dolly = state.dollyTrains.find(
      (x) => Math.abs(x.x - g.x) < 1.9 && Math.abs(x.y - g.y) < 1.3
    );
    if (dolly) return onSelectEntity({ kind: 'DOLLY', id: dolly.id });

    const ldr = state.loaders.find(
      (x) => Math.abs(x.x - g.x) < 1.4 && Math.abs(x.y - g.y) < 1.1
    );
    if (ldr) return onSelectEntity({ kind: 'LOADER', id: ldr.id });

    const etv = state.etvs.find(
      (x) => Math.abs(x.x - g.x) < 1.5 && Math.abs(x.y - g.y) < 1.2
    );
    if (etv) return onSelectEntity({ kind: 'ETV', id: etv.id });

    const fl = state.forklifts.find(
      (x) => Math.abs(x.x - g.x) < 1.4 && Math.abs(x.y - g.y) < 1.1
    );
    if (fl) return onSelectEntity({ kind: 'FORKLIFT', id: fl.id });

    const trk = state.trucks.find(
      (x) => Math.abs(x.x - g.x) < 2.1 && Math.abs(x.y - g.y) < 1.3
    );
    if (trk) return onSelectEntity({ kind: 'TRUCK', id: trk.id });

    const bay = state.rackBayList.find(
      (x) => Math.abs(x.x - g.x) < 1.1 && Math.abs(x.y - g.y) < 0.9
    );
    if (bay) return onSelectEntity({ kind: 'BAY', id: bay.id });

    const xr = state.xrayTunnels.find(
      (x) => Math.abs(x.x - g.x) < 1.8 && Math.abs(x.y - g.y) < 0.95
    );
    if (xr) return onSelectEntity({ kind: 'XRAY', id: xr.id });

    const dock = state.docks.find(
      (x) => Math.abs(x.x - g.x) < 1.5 && Math.abs(x.y - g.y) < 1.1
    );
    if (dock) return onSelectEntity({ kind: 'DOCK', id: dock.id });

    onSelectEntity(null);
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-slate-100 select-none"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: pan.x,
            origY: pan.y,
            moved: false,
          };
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
          if (tooltipRef.current) tooltipRef.current.style.opacity = '0';
        }}
        onPointerMove={handlePointerMove}
        onClick={handleClick}
      />

      {/* Zero-re-render GPU hover tooltip */}
      <div
        ref={tooltipRef}
        className="pointer-events-none fixed top-0 left-0 z-50 rounded-md bg-slate-900 px-2 py-1 font-mono text-[10px] font-medium text-white opacity-0 shadow-md transition-opacity duration-100"
        style={{ transform: 'translate3d(-999px,-999px,0)' }}
      />

      {/* Zoom controls */}
      <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          title="Zoom out"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[40px] text-center font-mono text-[10px] font-semibold text-slate-700 tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          title="Zoom in"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          title="Fit terminal"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Collapsible Bottom-Left Legend */}
      <div className="absolute bottom-3 left-3 z-20">
        {legendOpen ? (
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Air Cargo Legend
              </span>
              <button
                type="button"
                onClick={() => setLegendOpen(false)}
                className="text-slate-400 hover:text-slate-700"
                title="Hide legend"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> PMC
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-sky-600" /> AKE
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-cyan-500" /> RKN Pharma
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-amber-600" /> DGR
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-violet-600" /> VAL / X-Ray
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLegendOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Info className="h-3.5 w-3.5 text-indigo-600" />
            Legend
          </button>
        )}
      </div>
    </div>
  );
});
