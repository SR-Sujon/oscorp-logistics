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
  GSE_CENTERLINE_Y,
  GSE_EAST_EXPRESS_Y,
  GSE_LOADER_BAY_Y,
  GSE_LOWER_LANE_Y,
  GSE_UPPER_LANE_Y,
  GSE_WEST_EXPRESS_Y,
  HOLD_LINE_Y,
  LANDSIDE_ROAD_Y,
  STAND_PARK_Y,
  TAXIWAY_Y,
  TDAS_GATE_Y,
  TRANSFER_DECK_Y,
  XRAY_CUSTOMS_Y,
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
  // Proportioned sleek modern widebody geometry that fits comfortably inside runway & stands
  const len = f.lengthCells * cell * 0.84;
  const span = f.wingspanCells * cell * 0.66;
  const fuseR = Math.max(4.5, cell * 0.42);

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

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.headingRad);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(2, 4, len * 0.44, fuseR * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();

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

      // 1. Spacious Airside Runway & Active Taxiway (y = 0 .. 7.2)
      ctx.fillStyle = '#334155';
      ctx.fillRect(px(0), py(0), AIR_GRID_WIDTH * cell, py(HOLD_LINE_Y - 0.15) - py(0));

      // Runway asphalt shoulder stripes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(0), py(0.55));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(0.55));
      ctx.moveTo(px(0), py(HOLD_LINE_Y - 0.55));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(HOLD_LINE_Y - 0.55));
      ctx.stroke();

      // Runway threshold piano-key markings on west end
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let k = 0; k < 5; k++) {
        ctx.fillRect(px(1.0), py(1.1 + k * 1.15), cell * 2.2, cell * 0.55);
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.font = `700 ${Math.max(8, cell * 0.58)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('09R · ACTIVE RUNWAY / TAXIWAY ▸', px(4.0), py(1.35));

      // Yellow dashed taxiway centerline
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = Math.max(1.6, cell * 0.09);
      ctx.setLineDash([cell * 1.1, cell * 0.8]);
      ctx.beginPath();
      ctx.moveTo(px(3.8), py(TAXIWAY_Y));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(TAXIWAY_Y));
      ctx.stroke();
      ctx.setLineDash([]);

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

      // 3. Wide 4-Lane Multi-Lane Airside GSE Highway (Port-style double-amber centerline)
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px(0), py(APRON_EDGE_Y), AIR_GRID_WIDTH * cell, py(CTB_TOP_Y) - py(APRON_EDGE_Y));
      // Darker asphalt multi-lane carriageway
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px(0), py(GSE_WEST_EXPRESS_Y - 0.55), AIR_GRID_WIDTH * cell, cell * 3.85);

      // Dashed intra-direction lane dividers (Westbound L1/L2 & Eastbound L3/L4)
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(px(0), py((GSE_WEST_EXPRESS_Y + GSE_UPPER_LANE_Y) / 2));
      ctx.lineTo(px(AIR_GRID_WIDTH), py((GSE_WEST_EXPRESS_Y + GSE_UPPER_LANE_Y) / 2));
      ctx.moveTo(px(0), py((GSE_LOWER_LANE_Y + GSE_EAST_EXPRESS_Y) / 2));
      ctx.lineTo(px(AIR_GRID_WIDTH), py((GSE_LOWER_LANE_Y + GSE_EAST_EXPRESS_Y) / 2));
      ctx.stroke();
      ctx.setLineDash([]);

      // Double-amber highway centerline separating Westbound vs Eastbound GSE traffic
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px(0), py(GSE_CENTERLINE_Y - 0.08));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(GSE_CENTERLINE_Y - 0.08));
      ctx.moveTo(px(0), py(GSE_CENTERLINE_Y + 0.08));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(GSE_CENTERLINE_Y + 0.08));
      ctx.stroke();

      // Roadway directional labels & Transfer Deck intake markers
      ctx.fillStyle = '#475569';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('◂ WESTBOUND GSE LANES (2-LANE)', px(1.2), py(GSE_LOADER_BAY_Y - 0.1));
      ctx.textAlign = 'right';
      ctx.fillText('EASTBOUND GSE LANES (2-LANE) ▸', px(AIR_GRID_WIDTH - 1.2), py(GSE_EAST_EXPRESS_Y + 0.85));
      ctx.textAlign = 'left';

      for (const slotX of [10, 18, 26, 34, 42, 50]) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(px(slotX - 0.9), py(CTB_TOP_Y - 0.32), cell * 1.8, cell * 0.28);
      }

      // 4. Cutaway Cargo Terminal Building (CTB)
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(
        px(2.4),
        py(CTB_TOP_Y),
        (AIR_GRID_WIDTH - 4.8) * cell,
        (CTB_BOTTOM_Y - CTB_TOP_Y) * cell,
        7
      );
      ctx.fill();
      ctx.stroke();

      // 4A. Airside Transfer Deck strip (Ball-Mat Rollers)
      ctx.fillStyle = '#F1F5F9';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px(3.6), py(CTB_TOP_Y + 0.45), (AIR_GRID_WIDTH - 7.2) * cell, cell * 1.55, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.font = `700 ${Math.max(7.5, cell * 0.4)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText('AIRSIDE TRANSFER DECK · BALL-MAT ROLLERS (RCF INTAKE)', px(4.4), py(TRANSFER_DECK_Y + 0.1));

      // 4B. Dynamically Computed Color-Coded Cargo Storage Zone Enclosures
      const zoneMeta: Record<
        'PHARMA_COLD' | 'DGR_VAULT' | 'GENERAL' | 'EXPORT_STAGE',
        { label: string; bg: string; border: string; headerBg: string; headerText: string }
      > = {
        PHARMA_COLD: {
          label: 'CEIV PHARMA COLD',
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
        ctx.fillStyle = zm.bg;
        ctx.strokeStyle = zm.border;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(x1, y1, x2 - x1, y2 - y1, 5);
        ctx.fill();
        ctx.stroke();

        // Crisp top zone header bar
        const hh = Math.max(13, cell * 0.92);
        ctx.fillStyle = zm.headerBg;
        ctx.beginPath();
        ctx.roundRect(x1, y1, x2 - x1, hh, [5, 5, 0, 0]);
        ctx.fill();
        ctx.fillStyle = zm.headerText;
        ctx.font = `700 ${Math.max(6.5, cell * 0.36)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(zm.label, (x1 + x2) / 2, y1 + hh / 2);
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

      // ETV Steel Rail Track
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px(4.2), py(ETV_RAIL_Y - 0.34), (AIR_GRID_WIDTH - 8.4) * cell, cell * 0.68);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px(4.4), py(ETV_RAIL_Y - 0.14));
      ctx.lineTo(px(AIR_GRID_WIDTH - 4.4), py(ETV_RAIL_Y - 0.14));
      ctx.moveTo(px(4.4), py(ETV_RAIL_Y + 0.14));
      ctx.lineTo(px(AIR_GRID_WIDTH - 4.4), py(ETV_RAIL_Y + 0.14));
      ctx.stroke();

      // 4C. BUP Breakdown & Build-Up Corridor
      ctx.fillStyle = 'rgba(240, 253, 250, 0.88)';
      ctx.strokeStyle = '#5EEAD4';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px(3.6), py(BUP_LANE_Y - 1.35), (AIR_GRID_WIDTH - 7.2) * cell, cell * 2.25, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F766E';
      ctx.font = `700 ${Math.max(7, cell * 0.38)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('BUP WORKSTATIONS · BREAKDOWN (BD) & BUILD-UP (BU)', px(4.4), py(BUP_LANE_Y - 0.68));

      for (const bup of state.bupStations) {
        const bw = cell * 3.2;
        const bh = cell * 1.1;
        ctx.fillStyle = bup.kind === 'BREAKDOWN' ? '#E0F2FE' : '#CCFBF1';
        ctx.strokeStyle = bup.kind === 'BREAKDOWN' ? '#0284C7' : '#0D9488';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(px(bup.x) - bw / 2, py(bup.y + 0.12) - bh / 2, bw, bh, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${Math.max(7, cell * 0.38)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bup.kind === 'BREAKDOWN' ? 'BREAKDOWN' : 'BUILD-UP', px(bup.x), py(bup.y + 0.12));
      }

      // 4D. Aviation Security (X-Ray / ETD) & e-AWB Customs Corridor
      ctx.fillStyle = 'rgba(245, 243, 255, 0.9)';
      ctx.strokeStyle = '#C4B5FD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px(3.6), py(XRAY_CUSTOMS_Y - 1.4), (AIR_GRID_WIDTH - 7.2) * cell, cell * 2.45, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5B21B6';
      ctx.font = `700 ${Math.max(7, cell * 0.38)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('AVIATION SECURITY (DUAL-VIEW X-RAY / ETD) & e-AWB CUSTOMS CLEARANCE', px(4.4), py(XRAY_CUSTOMS_Y - 0.72));

      // 5. Landside Forwarding Yard & Highway
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px(0), py(CTB_BOTTOM_Y), AIR_GRID_WIDTH * cell, py(AIR_GRID_HEIGHT) - py(CTB_BOTTOM_Y));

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

      // Landside Highway
      ctx.fillStyle = '#475569';
      ctx.fillRect(px(0), py(LANDSIDE_ROAD_Y - 1.1), AIR_GRID_WIDTH * cell, cell * 2.2);
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(px(0), py(LANDSIDE_ROAD_Y));
      ctx.lineTo(px(AIR_GRID_WIDTH), py(LANDSIDE_ROAD_Y));
      ctx.stroke();
      ctx.setLineDash([]);

      // Clean non-overlapping highway destination pill
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(px(AIR_GRID_WIDTH - 17.2), py(LANDSIDE_ROAD_Y - 0.65), cell * 16.0, cell * 1.3, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(7, cell * 0.4)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('→ TO OSCORP WAREHOUSES (WMS)', px(AIR_GRID_WIDTH - 9.2), py(LANDSIDE_ROAD_Y));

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

      const staticKey = `${state.layoutId}|${w}|${h}|${dpr}|${zoom}|${pan.x}|${pan.y}`;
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

      // X-Ray Tunnels (animated cyan scan beam / amber ETD alarm)
      for (const xr of state.xrayTunnels) {
        const bw = cell * 3.1;
        const bh = cell * 1.25;
        const x = px(xr.x) - bw / 2;
        const y = py(xr.y) - bh / 2;
        ctx.fillStyle =
          xr.state === 'FAULTED'
            ? '#FFE4E6'
            : xr.state === 'ETD_ALARM'
              ? '#FEF3C7'
              : '#F5F3FF';
        ctx.strokeStyle =
          xr.state === 'FAULTED'
            ? '#E11D48'
            : xr.state === 'ETD_ALARM'
              ? '#D97706'
              : '#7C3AED';
        ctx.lineWidth = selectedEntity?.kind === 'XRAY' && selectedEntity.id === xr.id ? 2.6 : 1.3;
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, 3);
        ctx.fill();
        ctx.stroke();

        if (xr.state === 'SCANNING') {
          const scanOffset = ((Math.sin(state.simSeconds * 6) + 1) / 2) * (bw - 6);
          ctx.fillStyle = 'rgba(6, 182, 212, 0.65)';
          ctx.fillRect(x + 2 + scanOffset, y + 2, 4, bh - 4);
        }

        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          xr.state === 'ETD_ALARM' ? 'ETD!' : xr.state === 'FAULTED' ? 'OFF' : `Q:${xr.queue.length}`,
          px(xr.x),
          py(xr.y)
        );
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

      // Articulated GSE Tow-Tractor + Linked Roller Dollies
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
        ctx.save();
        ctx.translate(px(dt.x), py(dt.y));
        ctx.rotate(dt.renderHeadingRad ?? dt.headingRad);

        // Towbar hitch connecting tractor to dolly
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-cell * 0.38, 0);
        ctx.lineTo(-cell * 0.64, 0);
        ctx.stroke();

        // Roller Dolly flatbed trailer
        ctx.fillStyle = '#E2E8F0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-cell * 1.48, -cell * 0.34, cell * 0.86, cell * 0.68, 2);
        ctx.fill();
        ctx.stroke();
        if (dt.carrying.length > 0) {
          ctx.fillStyle = uldColor(dt.carrying[0]);
          ctx.beginPath();
          ctx.roundRect(-cell * 1.42, -cell * 0.28, cell * 0.74, cell * 0.56, 1.5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }

        // Low-profile GSE Tow Tractor (white cab, cyan windshield, headlights, amber beacon)
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(-cell * 0.38, -cell * 0.32, cell * 0.92, cell * 0.64, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4F46E5';
        ctx.fillRect(-cell * 0.32, -cell * 0.24, cell * 0.36, cell * 0.48);
        // Windshield
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.roundRect(cell * 0.14, -cell * 0.22, cell * 0.26, cell * 0.44, 1.5);
        ctx.fill();
        // Amber roof beacon
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(cell * 0.02, 0, Math.max(1.5, cell * 0.1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Electric Cargo Hall Forklifts (Counterbalance chassis + ROPS cage + twin forks + pallet)
      for (const fl of state.forklifts) {
        ctx.save();
        ctx.translate(px(fl.x), py(fl.y));
        ctx.rotate(fl.headingRad);
        // Twin steel forks extending forward
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cell * 0.32, -cell * 0.16);
        ctx.lineTo(cell * 0.76, -cell * 0.16);
        ctx.moveTo(cell * 0.32, cell * 0.16);
        ctx.lineTo(cell * 0.76, cell * 0.16);
        ctx.stroke();
        // Carried AWB pallet on forks
        if (fl.carrying) {
          ctx.fillStyle = '#0D9488';
          ctx.strokeStyle = '#134E4A';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.roundRect(cell * 0.42, -cell * 0.26, cell * 0.48, cell * 0.52, 1.5);
          ctx.fill();
          ctx.stroke();
        }
        // Forklift body & rear counterweight
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-cell * 0.44, -cell * 0.28, cell * 0.78, cell * 0.56, 2.5);
        ctx.fill();
        ctx.stroke();
        // Dark overhead ROPS cage
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-cell * 0.2, -cell * 0.2, cell * 0.34, cell * 0.4);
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

      // Live Cold-Room badge neatly aligned inside the Pharma zone bottom-left (zero overlap with BUP)
      const coldBaysForBadge = state.rackBayList.filter((b) => b.zone === 'PHARMA_COLD');
      const coldCenterX =
        coldBaysForBadge.length > 0
          ? (Math.min(...coldBaysForBadge.map((b) => b.x)) +
              Math.max(...coldBaysForBadge.map((b) => b.x))) /
            2
          : 9.0;
      const crColor = state.chaos.chillerOutage ? '#E11D48' : '#0E7490';
      ctx.fillStyle = crColor;
      ctx.beginPath();
      ctx.roundRect(px(coldCenterX - 3.6), py(ETV_SOUTH_RACK_Y + 0.65), cell * 7.2, cell * 0.78, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.max(6.8, cell * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`LIVE ${state.coldRoomTempC.toFixed(1)}°C`, px(coldCenterX), py(ETV_SOUTH_RACK_Y + 1.04));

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
    const bay = !flight
      ? state.rackBayList.find((b) => Math.abs(b.x - g.x) < 1.0 && Math.abs(b.y - g.y) < 0.85)
      : null;
    const xr = !flight && !bay
      ? state.xrayTunnels.find((t) => Math.abs(t.x - g.x) < 1.7 && Math.abs(t.y - g.y) < 0.85)
      : null;

    if (flight) {
      tip.textContent = `${flight.callsign} (${flight.model}) · ${flight.phase} · Off ${flight.unloadedCount}/${flight.totalImportCount}`;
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

    // 2. Entity selection
    const f = state.freighters.find(
      (x) => Math.abs(x.x - g.x) < x.lengthCells * 0.55 && Math.abs(x.y - g.y) < 2.2
    );
    if (f) return onSelectEntity({ kind: 'FREIGHTER', id: f.id });

    const ldr = state.loaders.find(
      (x) => Math.abs(x.x - g.x) < 1.2 && Math.abs(x.y - g.y) < 1.0
    );
    if (ldr) return onSelectEntity({ kind: 'LOADER', id: ldr.id });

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
