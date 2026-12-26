import {
  Maximize2,
  Minus,
  Plus,
} from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import type {
  DeliveryTruck,
  ManualActionKind,
  ManualActionPrompt,
  RackBin,
  SelectedEntity,
  SimulationState,
  VisualOverlays,
  Worker,
} from '../engine/types';

export interface CanvasSafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CanvasLocatePing {
  x: number;
  y: number;
  color: string;
  triggeredAt: number;
}

const DEFAULT_INSETS: CanvasSafeInsets = {
  top: 16,
  right: 16,
  bottom: 48,
  left: 16,
};

interface WarehouseCanvasProps {
  simRef: MutableRefObject<SimulationState>;
  overlays: VisualOverlays;
  selectedEntity: SelectedEntity;
  onSelectEntity: (entity: SelectedEntity) => void;
  blockAisleMode: boolean;
  safeInsets?: CanvasSafeInsets;
  onToggleAisleBlock: (x: number, y: number) => void;
  onExecuteManualAction?: (kind: ManualActionKind, targetId: string) => void;
  practiceHighlightKind?: ManualActionKind | null;
  locatePing?: CanvasLocatePing | null;
  resetViewSignal?: number;
  isPlaying?: boolean;
  maxDpr?: number;
}

interface HoverInfo {
  x: number;
  y: number;
  kind: 'BIN' | 'WORKER';
  bin?: RackBin;
  skuName?: string;
  abcClass?: string;
  worker?: Worker;
}

const ZONE_BANDS = [
  { label: 'INBOUND YARD', x: 0.2, w: 4.6, tint: 'rgba(226, 232, 240, 0.45)' },
  { label: 'RECEIVING', x: 5.1, w: 2.8, tint: 'rgba(241, 245, 249, 0.7)' },
  { label: 'TEMP STAGING', x: 8.1, w: 3.7, tint: 'rgba(238, 242, 255, 0.45)' },
  { label: 'ZONE C · BULK', x: 12.0, w: 6.8, tint: 'rgba(248, 250, 252, 0.85)' },
  { label: 'ZONE B · STANDARD', x: 19.0, w: 7.4, tint: 'rgba(240, 253, 250, 0.45)' },
  { label: 'ZONE A · FAST MOVERS', x: 26.6, w: 8.2, tint: 'rgba(239, 246, 255, 0.55)' },
  { label: 'PACK & IT', x: 35.0, w: 5.6, tint: 'rgba(255, 251, 235, 0.45)' },
  { label: 'DISPATCH YARD', x: 43.2, w: 4.6, tint: 'rgba(226, 232, 240, 0.45)' },
];

function heatColor(value: number): string | null {
  if (value <= 0.12) return null;
  const norm = Math.min(1, value / 4.0);
  if (norm < 0.4) {
    const alpha = 0.14 + norm * 0.35;
    return `rgba(16, 185, 129, ${alpha.toFixed(2)})`;
  }
  if (norm < 0.75) {
    const alpha = 0.24 + (norm - 0.4) * 0.4;
    return `rgba(245, 158, 11, ${alpha.toFixed(2)})`;
  }
  const alpha = 0.36 + (norm - 0.75) * 0.5;
  return `rgba(225, 29, 72, ${Math.min(0.65, alpha).toFixed(2)})`;
}

function drawTruck(
  ctx: CanvasRenderingContext2D,
  truck: DeliveryTruck,
  originX: number,
  originY: number,
  cellSize: number
) {
  const tx = originX + truck.x * cellSize;
  const ty = originY + truck.y * cellSize;
  const tw = cellSize * 2.85;
  const th = cellSize * 1.45;
  const topY = ty - th / 2;

  const isInbound = truck.direction === 'INBOUND';
  const accent = truck.delayed
    ? '#E11D48'
    : truck.vehicleType === 'SUPPLY_SEMI'
      ? '#4F46E5'
      : truck.vehicleType === 'EXPRESS_VAN'
        ? '#2563EB'
        : truck.vehicleType === 'GROUND_BOX'
          ? '#0D9488'
          : '#475569';

  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.beginPath();
  ctx.roundRect(tx + 1, topY + 2, tw, th, 4);
  ctx.fill();

  const cabW = tw * 0.24;
  const trailerW = tw - cabW - 2;
  // Trailer doors face the loading dock wall; tractor cab faces the road
  const cabX = isInbound ? tx : tx + trailerW + 2;
  const trailerX = isInbound ? tx + cabW + 2 : tx;

  // Trailer body
  ctx.fillStyle = truck.delayed ? '#FFF1F2' : '#FFFFFF';
  ctx.strokeStyle = accent;
  ctx.lineWidth = truck.delayed ? 1.6 : 1.1;
  ctx.beginPath();
  ctx.roundRect(trailerX, topY, trailerW, th, 3.5);
  ctx.fill();
  ctx.stroke();

  // Subtle dock-door bumper strip on dock-facing end of trailer
  const bumperX = isInbound ? trailerX + trailerW - 2.2 : trailerX + 0.6;
  ctx.fillStyle = '#475569';
  ctx.fillRect(bumperX, topY + 2, 1.6, th - 4);

  // Cab
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(cabX, topY + 1.5, cabW, th - 3, 3);
  ctx.fill();

  // Dark tinted windshield on road-facing front of cab
  const windshieldX = isInbound ? cabX + 1.8 : cabX + cabW - 4.0;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(windshieldX, topY + 4, 2.2, th - 8, 1);
  ctx.fill();

  // Twin headlights on road-facing nose edge
  const headlightX = isInbound ? cabX + 0.2 : cabX + cabW - 1.4;
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(headlightX, topY + 3.2, 1.2, 2.4);
  ctx.fillRect(headlightX, topY + th - 5.6, 1.2, 2.4);

  // Truck label (include cargo ratio for docked outbound trucks filling toward capacity)
  const labelText =
    !isInbound && truck.phase === 'DOCKED' && truck.cargoCapacity > 0
      ? `${truck.label} ${truck.cargoCount}/${truck.cargoCapacity}`
      : truck.label;
  ctx.fillStyle = truck.delayed ? '#BE123C' : '#0F172A';
  ctx.font = `700 ${Math.max(7, Math.round(cellSize * 0.31))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, trailerX + trailerW / 2, topY + th * 0.4);

  // Cargo / Unload progress bar inside trailer
  const ratio =
    truck.cargoCapacity > 0
      ? Math.max(0, Math.min(1, truck.cargoCount / truck.cargoCapacity))
      : 0;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(trailerX + 3, topY + th - 5.5, trailerW - 6, 3);
  if (ratio > 0) {
    ctx.fillStyle = accent;
    ctx.fillRect(trailerX + 3, topY + th - 5.5, (trailerW - 6) * ratio, 3);
  }
}

export const WarehouseCanvas = memo(function WarehouseCanvas({
  simRef,
  overlays,
  selectedEntity,
  onSelectEntity,
  blockAisleMode,
  safeInsets = DEFAULT_INSETS,
  onToggleAisleBlock,
  onExecuteManualAction,
  practiceHighlightKind = null,
  locatePing = null,
  resetViewSignal = 0,
  isPlaying = true,
  maxDpr = 2,
}: WarehouseCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticKeyRef = useRef<string>('');
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const lastHoverKeyRef = useRef<string | null>(null);
  const dirtyRef = useRef<boolean>(true);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const maxDprRef = useRef<number>(maxDpr);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const targetInsetsRef = useRef<CanvasSafeInsets>({ ...safeInsets });
  const currInsetsRef = useRef<CanvasSafeInsets>({ ...safeInsets });
  const pillWidthCacheRef = useRef<Map<string, number>>(new Map());

  const overlaysRef = useRef(overlays);
  const selectedRef = useRef(selectedEntity);
  const blockModeRef = useRef(blockAisleMode);
  const practiceHighlightRef = useRef<ManualActionKind | null>(practiceHighlightKind);
  const locatePingRef = useRef<CanvasLocatePing | null>(locatePing);
  overlaysRef.current = overlays;
  selectedRef.current = selectedEntity;
  blockModeRef.current = blockAisleMode;
  practiceHighlightRef.current = practiceHighlightKind;
  locatePingRef.current = locatePing;
  targetInsetsRef.current = safeInsets;
  isPlayingRef.current = isPlaying;
  maxDprRef.current = maxDpr;
  dirtyRef.current = true;

  const viewRef = useRef({
    zoom: 1,
    panX: 0,
    panY: 0,
    dragging: false,
    downX: 0,
    downY: 0,
    lastMouseX: 0,
    lastMouseY: 0,
  });

  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [hoverPrompt, setHoverPrompt] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const rect = container.getBoundingClientRect();
      sizeRef.current = { width: rect.width, height: rect.height };
      dirtyRef.current = true;
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          sizeRef.current = {
            width: entry.contentRect.width,
            height: entry.contentRect.height,
          };
          dirtyRef.current = true;
        }
      });
      ro.observe(container);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const getTransform = useCallback(
    (width: number, height: number) => {
      const state = simRef.current;
      const ins = currInsetsRef.current;
      const availW = Math.max(220, width - ins.left - ins.right);
      const availH = Math.max(160, height - ins.top - ins.bottom);
      const baseCell = Math.min(availW / state.width, availH / state.height);
      const cellSize = baseCell * viewRef.current.zoom;
      const boardW = cellSize * state.width;
      const boardH = cellSize * state.height;
      const originX = ins.left + (availW - boardW) / 2 + viewRef.current.panX;
      const originY = ins.top + (availH - boardH) / 2 + viewRef.current.panY;
      return { cellSize, originX, originY, boardW, boardH };
    },
    [simRef]
  );

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || document.hidden) return;

    const w = sizeRef.current.width;
    const h = sizeRef.current.height;
    if (w <= 0 || h <= 0) return;

    // Smoothly lerp safe insets so collapsing/retrieving HUDs glides cleanly
    const target = targetInsetsRef.current;
    const curr = currInsetsRef.current;
    const lerp = (a: number, b: number) =>
      Math.abs(a - b) < 0.4 ? b : a + (b - a) * 0.24;
    const prevTop = curr.top;
    const prevRight = curr.right;
    const prevBottom = curr.bottom;
    const prevLeft = curr.left;
    curr.top = lerp(curr.top, target.top);
    curr.right = lerp(curr.right, target.right);
    curr.bottom = lerp(curr.bottom, target.bottom);
    curr.left = lerp(curr.left, target.left);
    const insetsLerping =
      curr.top !== prevTop ||
      curr.right !== prevRight ||
      curr.bottom !== prevBottom ||
      curr.left !== prevLeft;

    const ping = locatePingRef.current;
    const hasActivePing = Boolean(ping && performance.now() - ping.triggeredAt < 1850);

    if (!isPlayingRef.current && !dirtyRef.current && !insetsLerping && !hasActivePing) {
      return;
    }
    dirtyRef.current = false;

    const dpr = Math.min(maxDprRef.current, window.devicePixelRatio || 1);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = simRef.current;
    const activeOverlays = overlaysRef.current;
    const activeSelected = selectedRef.current;
    const { cellSize, originX, originY, boardW, boardH } = getTransform(w, h);

    // Offscreen cache for static background, truck yards, zone bands, and grid tiles
    const staticKey = `${state.layoutId}|${w.toFixed(0)}|${h.toFixed(0)}|${dpr.toFixed(2)}|${cellSize.toFixed(2)}|${originX.toFixed(1)}|${originY.toFixed(1)}`;
    if (!staticCanvasRef.current) {
      staticCanvasRef.current = document.createElement('canvas');
    }
    const staticCanvas = staticCanvasRef.current;
    if (staticKeyRef.current !== staticKey) {
      staticCanvas.width = targetW;
      staticCanvas.height = targetH;
      const sctx = staticCanvas.getContext('2d');
      if (sctx) {
        sctx.save();
        sctx.scale(dpr, dpr);

        // Backdrop
        sctx.fillStyle = '#F1F5F9';
        sctx.fillRect(0, 0, w, h);

        // Outer site boundary
        sctx.fillStyle = '#F8FAFC';
        sctx.strokeStyle = '#CBD5E1';
        sctx.lineWidth = 1;
        sctx.beginPath();
        sctx.roundRect(originX, originY, boardW, boardH, 10);
        sctx.fill();
        sctx.stroke();

        // West & East Truck Yards asphalt tint + dashed road stripe
        sctx.fillStyle = '#EEF2F6';
        sctx.fillRect(originX, originY, 5 * cellSize, boardH);
        sctx.fillRect(originX + 43 * cellSize, originY, 5 * cellSize, boardH);

        sctx.save();
        sctx.strokeStyle = '#CBD5E1';
        sctx.lineWidth = 1;
        sctx.setLineDash([5, 5]);
        sctx.beginPath();
        sctx.moveTo(originX + 2.5 * cellSize, originY + cellSize);
        sctx.lineTo(originX + 2.5 * cellSize, originY + boardH - cellSize);
        sctx.moveTo(originX + 45.5 * cellSize, originY + cellSize);
        sctx.lineTo(originX + 45.5 * cellSize, originY + boardH - cellSize);
        sctx.stroke();
        sctx.restore();

        // Inner Warehouse envelope (x: 5..43), starting cleanly below zone header row
        sctx.fillStyle = '#F8FAFC';
        sctx.strokeStyle = '#94A3B8';
        sctx.lineWidth = 1.2;
        sctx.strokeRect(
          originX + 5 * cellSize,
          originY + 0.92 * cellSize,
          38 * cellSize,
          boardH - 1.42 * cellSize
        );

        // Zone background bands + headers above the wall line
        sctx.font = `600 ${Math.max(7, Math.min(9, Math.round(cellSize * 0.36)))}px Inter, sans-serif`;
        sctx.textBaseline = 'middle';
        for (const band of ZONE_BANDS) {
          const bx = originX + band.x * cellSize;
          const bw = band.w * cellSize;
          sctx.fillStyle = band.tint;
          sctx.fillRect(
            bx,
            originY + cellSize * 0.95,
            bw,
            boardH - cellSize * 1.48
          );

          sctx.fillStyle = '#475569';
          sctx.textAlign = 'center';
          sctx.fillText(band.label, bx + bw / 2, originY + cellSize * 0.44);
        }

        // Static grid cells (FLOOR / AISLE / PUTAWAY / WALL)
        sctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
        sctx.lineWidth = 0.65;
        for (let y = 1; y < state.height - 1; y++) {
          for (let x = 6; x < 42; x++) {
            const cell = state.grid[y][x];
            const cx = originX + x * cellSize;
            const cy = originY + y * cellSize;

            if (cell.type === 'WALL') {
              sctx.fillStyle = '#CBD5E1';
              sctx.fillRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1);
              sctx.fillStyle = '#94A3B8';
              sctx.fillRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
            } else if (
              cell.type === 'AISLE' ||
              cell.type === 'FLOOR' ||
              cell.type === 'PUTAWAY' ||
              cell.type === 'BLOCKED'
            ) {
              sctx.fillStyle =
                cell.type === 'PUTAWAY'
                  ? '#EFF6FF'
                  : cell.type === 'AISLE'
                    ? '#F1F5F9'
                    : '#F8FAFC';
              sctx.fillRect(cx, cy, cellSize, cellSize);
              sctx.strokeRect(cx, cy, cellSize, cellSize);
            }
          }
        }

        sctx.restore();
        staticKeyRef.current = staticKey;
      }
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Blit cached static warehouse layer in a single drawImage call
    ctx.drawImage(staticCanvas, 0, 0, w, h);

    // Dynamic overlays: live traffic heatmap (when enabled) + blocked aisle hazards
    if (activeOverlays.heatmap) {
      for (let y = 1; y < state.height - 1; y++) {
        const heatRow = state.heatmap[y];
        const cy = originY + y * cellSize;
        for (let x = 6; x < 42; x++) {
          if (heatRow[x] <= 0.12) continue;
          const cell = state.grid[y][x];
          if (
            cell.type !== 'AISLE' &&
            cell.type !== 'FLOOR' &&
            cell.type !== 'PUTAWAY'
          ) {
            continue;
          }
          const hColor = heatColor(heatRow[x]);
          if (hColor) {
            ctx.fillStyle = hColor;
            ctx.fillRect(
              originX + x * cellSize + 0.5,
              cy + 0.5,
              cellSize - 1,
              cellSize - 1
            );
          }
        }
      }
    }

    for (const pt of state.chaos.blockedCells) {
      const cx = originX + pt.x * cellSize;
      const cy = originY + pt.y * cellSize;
      ctx.fillStyle = '#FFE4E6';
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 1.4;
      ctx.fillRect(cx + 1.5, cy + 1.5, cellSize - 3, cellSize - 3);
      ctx.strokeRect(cx + 1.5, cy + 1.5, cellSize - 3, cellSize - 3);

      ctx.beginPath();
      ctx.moveTo(cx + 4, cy + 4);
      ctx.lineTo(cx + cellSize - 4, cy + cellSize - 4);
      ctx.moveTo(cx + cellSize - 4, cy + 4);
      ctx.lineTo(cx + 4, cy + cellSize - 4);
      ctx.stroke();
    }

    // Inbound Receiving Docks (dynamic)
    for (const dock of state.inboundDocks) {
      const dx = originX + dock.x * cellSize + 1.5;
      const dy = originY + dock.yStart * cellSize + 2;
      const dw = cellSize * 1.85 - 3;
      const dh = (dock.yEnd - dock.yStart + 1) * cellSize - 4;
      ctx.fillStyle = '#EEF2FF';
      ctx.strokeStyle = '#6366F1';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#3730A3';
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(dock.id, dx + dw / 2, dy + dh * 0.38);

      ctx.fillStyle = '#4F46E5';
      ctx.font = `600 ${Math.max(6.5, Math.min(8, Math.round(cellSize * 0.32)))}px "JetBrains Mono", monospace`;
      ctx.fillText(`${dock.trucksReceived} trk`, dx + dw / 2, dy + dh * 0.68);

      // Exterior dock bay bumper cushions (West apron edge at x = 5)
      ctx.fillStyle = '#475569';
      ctx.fillRect(dx - 2.5, dy + dh * 0.16, 2.5, 4);
      ctx.fillRect(dx - 2.5, dy + dh * 0.84 - 4, 2.5, 4);
    }

    // Temporary Putaway Staging Pallet Slots (STG-1..8)
    for (const slot of state.stagingSlots) {
      const sx = originX + slot.x * cellSize + 1;
      const sy = originY + slot.y * cellSize + 1;
      const sw = cellSize - 2;
      const sh = cellSize - 2;
      const filled = slot.units > 0;

      ctx.save();
      ctx.setLineDash([2.5, 2]);
      ctx.strokeStyle = filled ? '#6366F1' : '#94A3B8';
      ctx.fillStyle = filled ? '#EEF2FF' : 'rgba(241, 245, 249, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (filled) {
        const barW = Math.max(4, (sw - 4) * Math.min(1, slot.units / slot.capacity));
        ctx.fillStyle = '#4F46E5';
        ctx.fillRect(sx + 2, sy + 2.5, barW, 3);
        ctx.fillStyle = '#312E81';
        ctx.font = `700 ${Math.max(6.5, Math.round(cellSize * 0.28))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${slot.units}`, sx + sw / 2, sy + sh * 0.68);
      }
    }

    // Facility IT / Network Control Hub (NET-HUB)
    {
      const hub = state.networkHub;
      const hx = originX + hub.x * cellSize + 1.5;
      const hy = originY + hub.y * cellSize + 1.5;
      const hw = hub.width * cellSize - 3;
      const hh = hub.height * cellSize - 3;
      const isOutage = hub.status === 'OUTAGE';
      const isResolving = hub.status === 'RESOLVING';

      ctx.fillStyle = isOutage ? '#FFF1F2' : isResolving ? '#FFFBEB' : '#F8FAFC';
      ctx.strokeStyle = isOutage ? '#E11D48' : isResolving ? '#D97706' : '#64748B';
      ctx.lineWidth = isOutage || isResolving ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(hx, hy, hw, hh, 4.5);
      ctx.fill();
      ctx.stroke();

      // Status LED dot
      ctx.fillStyle = isOutage ? '#E11D48' : isResolving ? '#D97706' : '#10B981';
      ctx.beginPath();
      ctx.arc(hx + 6, hy + 6, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isOutage ? '#BE123C' : '#334155';
      ctx.font = `700 ${Math.max(7, Math.round(cellSize * 0.28))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hub.label, hx + hw / 2, hy + hh * 0.62);
    }

    // Storage Rack Bins
    for (const bin of state.binList) {
      const sku = state.skus[bin.sku];
      const abc = sku?.abcClass ?? 'C';
      const isSelected =
        activeSelected?.kind === 'BIN' && activeSelected.id === bin.id;
      const bx = originX + bin.x * cellSize + 1.2;
      const by = originY + bin.y * cellSize + 1.2;
      const bw = cellSize - 2.4;
      const bh = cellSize - 2.4;

      const accentColor =
        abc === 'A' ? '#2563EB' : abc === 'B' ? '#0D9488' : '#64748B';

      if (activeOverlays.abcSlotting) {
        ctx.fillStyle =
          abc === 'A' ? '#DBEAFE' : abc === 'B' ? '#CCFBF1' : '#E2E8F0';
        ctx.strokeStyle = isSelected ? '#1D4ED8' : accentColor;
        ctx.lineWidth = isSelected ? 2 : 1;
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = isSelected ? '#2563EB' : '#CBD5E1';
        ctx.lineWidth = isSelected ? 2 : 0.8;
      }

      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);

      if (activeOverlays.abcSlotting) {
        ctx.fillStyle =
          abc === 'A' ? '#1E40AF' : abc === 'B' ? '#115E59' : '#334155';
        ctx.font = `700 ${Math.max(7.5, Math.round(cellSize * 0.36))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(abc, bx + bw / 2, by + bh / 2);
      } else {
        ctx.fillStyle = accentColor;
        ctx.fillRect(bx + 1, by + 1, bw - 2, Math.max(2, bh * 0.2));

        const fillRatio = Math.max(0, Math.min(1, bin.totalQty / bin.capacity));
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(bx + 2, by + bh - 4.5, bw - 4, 2.2);
        ctx.fillStyle = fillRatio < 0.22 ? '#E11D48' : accentColor;
        ctx.fillRect(bx + 2, by + bh - 4.5, (bw - 4) * fillRatio, 2.2);
      }

      if (isSelected) {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      }
    }

    // Motorized Outfeed & Sortation Conveyor Belts (Pack Stations -> x:39 Spine -> Outbound Docks)
    if (activeOverlays.conveyors !== false && state.packStations.length > 0 && state.outboundDocks.length > 0) {
      let minBeltY = Infinity;
      let maxBeltY = -Infinity;
      for (const ps of state.packStations) {
        if (ps.y < minBeltY) minBeltY = ps.y;
        if (ps.y > maxBeltY) maxBeltY = ps.y;
      }
      for (const d of state.outboundDocks) {
        const dy = Math.round((d.yStart + d.yEnd) / 2);
        if (dy < minBeltY) minBeltY = dy;
        if (dy > maxBeltY) maxBeltY = dy;
      }
      const beltWidth = Math.max(5, cellSize * 0.46);
      const spineCenterX = originX + 39.5 * cellSize;
      const beltPhase = ((performance.now() * 0.018) % 8);
      const outage = state.networkHub.status === 'OUTAGE';

      // Vertical main sortation spine at x = 39
      const spineTop = originY + (minBeltY + 0.15) * cellSize;
      const spineBottom = originY + (maxBeltY + 0.85) * cellSize;
      const spineH = Math.max(beltWidth, spineBottom - spineTop);

      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(
        spineCenterX - beltWidth / 2,
        spineTop,
        beltWidth,
        spineH,
        3
      );
      ctx.fill();
      ctx.stroke();

      // Horizontal pack outfeed roller spurs (x: 38 -> 39.5)
      for (const ps of state.packStations) {
        const yMid = originY + (ps.y + 0.5) * cellSize;
        const startX = originX + (ps.x + ps.width) * cellSize - 1;
        const endX = spineCenterX;
        const spurJammed = Boolean(ps.jammed || ps.printerError);

        ctx.fillStyle = spurJammed ? '#FECDD3' : '#E2E8F0';
        ctx.strokeStyle = spurJammed ? '#E11D48' : '#64748B';
        ctx.lineWidth = 0.9;
        ctx.fillRect(startX, yMid - beltWidth * 0.42, endX - startX, beltWidth * 0.84);
        ctx.strokeRect(startX, yMid - beltWidth * 0.42, endX - startX, beltWidth * 0.84);

        // Moving roller ticks + directional chevrons along horizontal spur
        ctx.strokeStyle = spurJammed ? '#E11D48' : outage ? '#D97706' : '#475569';
        ctx.lineWidth = 0.9;
        const tickOffset = spurJammed || outage ? 0 : beltPhase;
        for (let tx = startX + 3 + tickOffset; tx < endX - 2; tx += 8) {
          ctx.beginPath();
          ctx.moveTo(tx - 1.4, yMid - beltWidth * 0.25);
          ctx.lineTo(tx + 1.2, yMid);
          ctx.lineTo(tx - 1.4, yMid + beltWidth * 0.25);
          ctx.stroke();
        }
      }

      // Vertical spine directional chevrons
      ctx.strokeStyle = outage ? '#D97706' : '#64748B';
      ctx.lineWidth = 0.85;
      const spineOffset = outage ? 0 : beltPhase;
      for (let ty = spineTop + 4 + spineOffset; ty < spineBottom - 3; ty += 8) {
        ctx.beginPath();
        ctx.moveTo(spineCenterX - beltWidth * 0.26, ty - 1.2);
        ctx.lineTo(spineCenterX, ty + 1.2);
        ctx.lineTo(spineCenterX + beltWidth * 0.26, ty - 1.2);
        ctx.stroke();
      }

      // Horizontal dock diverter spurs (x: 39.5 -> 40.35)
      for (const dock of state.outboundDocks) {
        const dockMidY = Math.round((dock.yStart + dock.yEnd) / 2);
        const yMid = originY + (dockMidY + 0.5) * cellSize;
        const startX = spineCenterX + beltWidth * 0.25;
        const endX = originX + 40.35 * cellSize;

        ctx.fillStyle = dock.delayed ? '#FFE4E6' : '#E2E8F0';
        ctx.strokeStyle = dock.delayed ? '#E11D48' : '#64748B';
        ctx.lineWidth = 0.9;
        ctx.fillRect(startX, yMid - beltWidth * 0.42, endX - startX, beltWidth * 0.84);
        ctx.strokeRect(startX, yMid - beltWidth * 0.42, endX - startX, beltWidth * 0.84);

        const spurTick = dock.delayed || outage ? 0 : beltPhase;
        ctx.strokeStyle = dock.delayed ? '#E11D48' : '#475569';
        for (let tx = startX + 3 + spurTick; tx < endX - 2; tx += 7) {
          ctx.beginPath();
          ctx.moveTo(tx - 1.2, yMid - beltWidth * 0.22);
          ctx.lineTo(tx + 1, yMid);
          ctx.lineTo(tx - 1.2, yMid + beltWidth * 0.22);
          ctx.stroke();
        }
      }

      // Moving cartons / parcels riding along the conveyor belt
      for (const parcel of state.conveyorParcels) {
        const bx = originX + (parcel.x + 0.5) * cellSize;
        const by = originY + (parcel.y + 0.5) * cellSize;
        const boxSize = Math.max(5.5, cellSize * 0.36);

        ctx.fillStyle = parcel.priority === 'EXPRESS' ? '#DBEAFE' : '#FEF3C7';
        ctx.strokeStyle = parcel.priority === 'EXPRESS' ? '#2563EB' : '#D97706';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(bx - boxSize / 2, by - boxSize / 2, boxSize, boxSize, 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(bx - boxSize * 0.3, by);
        ctx.lineTo(bx + boxSize * 0.3, by);
        ctx.stroke();
      }
    }

    // Pack Stations
    for (const ps of state.packStations) {
      const px = originX + ps.x * cellSize + 1.5;
      const py = originY + ps.y * cellSize + 1.5;
      const pw = ps.width * cellSize - 3;
      const ph = cellSize - 3;

      const isHardwareFault = Boolean(ps.jammed || ps.printerError);
      const isDockStall =
        !isHardwareFault && Boolean(ps.activeOrderId) && ps.packTimerSec <= 0;

      ctx.fillStyle = isHardwareFault
        ? '#FFF1F2'
        : isDockStall
          ? '#FFFBEB'
          : '#FFFFFF';
      ctx.strokeStyle = isHardwareFault
        ? '#E11D48'
        : isDockStall || ps.activeOrderId
          ? '#D97706'
          : '#CBD5E1';
      ctx.lineWidth = isHardwareFault || isDockStall || ps.activeOrderId ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 4.5);
      ctx.fill();
      ctx.stroke();

      const packFontPx = Math.max(6.2, Math.min(8.5, Math.round(cellSize * 0.33)));
      ctx.fillStyle = isHardwareFault
        ? '#BE123C'
        : isDockStall
          ? '#92400E'
          : '#0F172A';
      ctx.font = `600 ${packFontPx}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      const labelStr = ps.printerError
        ? pw < 34
          ? 'PRINTER'
          : 'PRINT ERR'
        : ps.jammed
          ? 'JAMMED'
          : isDockStall
            ? pw < 36
              ? 'WAIT'
              : 'WAIT DOCK'
            : ps.label.toUpperCase();
      ctx.fillText(labelStr, px + pw / 2, py + ph * 0.36);

      const progress = ps.activeOrderId
        ? 1 - Math.max(0, ps.packTimerSec / ps.packDurationSec)
        : 0;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px + 3, py + ph - 5, pw - 6, 2.5);
      if (progress > 0) {
        ctx.fillStyle = isHardwareFault ? '#E11D48' : '#D97706';
        ctx.fillRect(px + 3, py + ph - 5, (pw - 6) * progress, 2.5);
      }

      const qCount = ps.queueOrderIds.length + (ps.activeOrderId ? 1 : 0);
      if (qCount > 0) {
        ctx.fillStyle = isHardwareFault ? '#E11D48' : '#D97706';
        ctx.beginPath();
        ctx.arc(px + pw - 2.5, py + 2.5, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 7px "JetBrains Mono", monospace';
        ctx.fillText(String(qCount), px + pw - 2.5, py + 3);
      }
    }

    // Outbound Carrier Docks
    for (const dock of state.outboundDocks) {
      const dx = originX + dock.x * cellSize + 1.5;
      const dy = originY + dock.yStart * cellSize + 2;
      const dw = cellSize * 1.85 - 3;
      const dh = (dock.yEnd - dock.yStart + 1) * cellSize - 4;

      ctx.fillStyle = dock.delayed ? '#FFF1F2' : '#FFFFFF';
      ctx.strokeStyle = dock.delayed
        ? '#E11D48'
        : dock.priority === 'EXPRESS'
          ? '#2563EB'
          : '#94A3B8';
      ctx.lineWidth = dock.delayed ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 5);
      ctx.fill();
      ctx.stroke();

      // Exterior dock bay bumper cushions facing East Yard trailers
      ctx.fillStyle = dock.delayed ? '#E11D48' : '#475569';
      ctx.fillRect(dx + dw, dy + dh * 0.16, 2.5, 4);
      ctx.fillRect(dx + dw, dy + dh * 0.84 - 4, 2.5, 4);

      const dockFontPx = Math.max(6.2, Math.min(8, Math.round(cellSize * 0.32)));
      ctx.fillStyle = dock.delayed ? '#BE123C' : '#0F172A';
      ctx.font = `600 ${dockFontPx}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        dock.delayed
          ? 'DELAYED'
          : dock.priority === 'EXPRESS'
            ? 'EXPRESS'
            : dock.priority === 'STANDARD'
              ? 'GROUND'
              : 'FREIGHT',
        dx + dw / 2,
        dy + dh * 0.35
      );

      if (dock.delayed) {
        ctx.fillStyle = '#E11D48';
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.fillText(
          `${dock.stagedOrderIds.length}/${dock.stagingCapacity}`,
          dx + dw / 2,
          dy + dh * 0.68
        );
      } else {
        ctx.fillStyle = '#059669';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.fillText(String(dock.shippedCount), dx + dw / 2, dy + dh * 0.68);
      }
    }

    // Animated Inbound & Outbound Delivery Trucks
    for (const truck of state.trucks) {
      drawTruck(ctx, truck, originX, originY, cellSize);
    }

    // Active Worker Path Trails
    if (activeOverlays.pathTrails) {
      for (const worker of state.workers) {
        if (
          worker.path.length <= 1 ||
          worker.pathIndex >= worker.path.length - 1 ||
          worker.state === 'IDLE' ||
          worker.state === 'BLOCKED'
        ) {
          continue;
        }

        const isSelected =
          activeSelected?.kind === 'WORKER' &&
          activeSelected.id === worker.id;

        ctx.save();
        ctx.strokeStyle = isSelected
          ? 'rgba(37, 99, 235, 0.85)'
          : worker.kind === 'AMR'
            ? 'rgba(13, 148, 136, 0.38)'
            : worker.kind === 'PALLET_JACK'
              ? 'rgba(79, 70, 229, 0.4)'
              : worker.kind === 'FORKLIFT'
                ? 'rgba(217, 119, 6, 0.42)'
                : worker.kind === 'DOCK_LOADER'
                  ? 'rgba(5, 150, 105, 0.45)'
                  : 'rgba(37, 99, 235, 0.32)';
        ctx.lineWidth = isSelected ? 2.4 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(
          originX + (worker.x + (worker.laneOffsetX ?? 0) + 0.5) * cellSize,
          originY + (worker.y + (worker.laneOffsetY ?? 0) + 0.5) * cellSize
        );
        for (let i = worker.pathIndex + 1; i < worker.path.length; i++) {
          const pt = worker.path[i];
          ctx.lineTo(
            originX + (pt.x + 0.5) * cellSize,
            originY + (pt.y + 0.5) * cellSize
          );
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Workers (Pickers, AMRs & Material Handling Equipment)
    const pulse = (Math.sin(performance.now() * 0.008) + 1) / 2;
    for (const worker of state.workers) {
      const wx =
        originX + (worker.x + (worker.laneOffsetX ?? 0) + 0.5) * cellSize;
      const wy =
        originY + (worker.y + (worker.laneOffsetY ?? 0) + 0.5) * cellSize;
      const radius = Math.max(5, cellSize * 0.3);
      const heading =
        worker.headingRad ?? (worker.kind === 'PALLET_JACK' ? Math.PI : 0);
      const isSelected =
        activeSelected?.kind === 'WORKER' && activeSelected.id === worker.id;

      if (isSelected) {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.4)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 4.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (worker.state === 'PICKING' || worker.state === 'RESTOCKING') {
        ctx.strokeStyle = `rgba(217, 119, 6, ${0.4 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 2.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (worker.state === 'RECEIVING') {
        ctx.strokeStyle = `rgba(79, 70, 229, ${0.4 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 2.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (
        worker.state === 'LOADING_TRUCK' ||
        worker.state === 'PICKING_PARCEL'
      ) {
        ctx.strokeStyle = `rgba(5, 150, 105, ${0.4 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 2.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (worker.state === 'BLOCKED') {
        ctx.strokeStyle = `rgba(225, 29, 72, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 2.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (
        worker.kind === 'PALLET_JACK' ||
        worker.kind === 'FORKLIFT' ||
        worker.kind === 'DOCK_LOADER'
      ) {
        const isForklift = worker.kind === 'FORKLIFT';
        const isLoader = worker.kind === 'DOCK_LOADER';
        const mw = radius * 2.3;
        const mh = radius * 1.9;
        const frameColor =
          worker.state === 'BLOCKED'
            ? '#E11D48'
            : worker.state === 'IDLE'
              ? '#94A3B8'
              : isForklift
                ? '#D97706'
                : isLoader
                  ? '#059669'
                  : '#4F46E5';

        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(heading);

        // Twin steel forks / clamps pointing forward along +x
        const forkStart = mw * 0.35;
        const forkEnd = mw * 0.85;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(forkStart, -2.4);
        ctx.lineTo(forkEnd, -2.4);
        ctx.moveTo(forkStart, 2.4);
        ctx.lineTo(forkEnd, 2.4);
        ctx.stroke();

        // Dock Loader front clamp bumper bar
        if (isLoader) {
          ctx.fillStyle = '#047857';
          ctx.fillRect(forkStart - 0.5, -3.5, 1.8, 7.0);
        }

        // Carried pallet / outbound carton load on +x forks
        if (worker.carryingPallet) {
          ctx.fillStyle = isForklift
            ? '#FDE68A'
            : isLoader
              ? '#A7F3D0'
              : '#C7D2FE';
          ctx.strokeStyle = frameColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(
            forkStart + 0.5,
            -3.6,
            forkEnd - forkStart + 1.5,
            7.2,
            1.5
          );
          ctx.fill();
          ctx.stroke();
        }

        // White halo + machine chassis
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(-mw / 2 - 1.2, -mh / 2 - 1.2, mw + 2.4, mh + 2.4, 3);
        ctx.fill();

        ctx.fillStyle = frameColor;
        ctx.beginPath();
        ctx.roundRect(-mw / 2, -mh / 2, mw, mh, 2.5);
        ctx.fill();

        // Machine-specific visual cues
        if (isForklift) {
          // Rear counterweight stripe
          ctx.fillStyle = '#78350F';
          ctx.fillRect(-mw / 2, -mh / 2 + 1, 2.6, mh - 2);
          // Overhead ROPS guard bars
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 1;
          ctx.strokeRect(-mw / 2 + 3.2, -mh / 2 + 1.6, mw * 0.52, mh - 3.2);
        } else if (!isLoader) {
          // Compact rear operator platform dot on EPJ
          ctx.fillStyle = '#312E81';
          ctx.beginPath();
          ctx.roundRect(-mw / 2 - 0.6, -mh * 0.28, 2.2, mh * 0.56, 1);
          ctx.fill();
        }

        // Operator cab helmet dot positioned slightly aft
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-1.8, 0, Math.max(2, radius * 0.4), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      } else if (worker.kind === 'AMR') {
        const bodyColor =
          worker.state === 'BLOCKED'
            ? '#E11D48'
            : worker.state === 'IDLE'
              ? '#94A3B8'
              : '#0D9488';

        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(heading);

        // White halo
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(
          -radius - 1.5,
          -radius - 1.5,
          (radius + 1.5) * 2,
          (radius + 1.5) * 2,
          3.5
        );
        ctx.fill();

        // Teal AMR deck
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.roundRect(-radius, -radius, radius * 2, radius * 2, 3);
        ctx.fill();

        // Directional LED nose bar along +x front edge
        ctx.fillStyle = worker.state === 'BLOCKED' ? '#FECDD3' : '#67E8F9';
        ctx.fillRect(radius - 2.0, -radius + 2.2, 1.5, (radius - 2.2) * 2);

        // Subtle payload indicator when carrying tote to pack
        if (worker.state === 'TRAVELING_TO_PACK') {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.roundRect(-radius * 0.55, -radius * 0.5, radius * 1.0, radius, 1.5);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      } else {
        const bodyColor =
          worker.state === 'BLOCKED'
            ? '#E11D48'
            : worker.state === 'IDLE'
              ? '#94A3B8'
              : '#2563EB';

        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(heading);

        // Hi-vis safety vest shoulders rotated subtly along heading
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 0.82 + 1.2, radius * 1.08 + 1.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 0.78, radius * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hi-vis shoulder stripes
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-1.2, -radius * 0.88, 2.2, 1.6);
        ctx.fillRect(-1.2, radius * 0.88 - 1.6, 2.2, 1.6);

        // Hard-hat crown
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0.4, 0, Math.max(2.2, radius * 0.48), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.arc(0.4, 0, Math.max(1.7, radius * 0.36), 0, Math.PI * 2);
        ctx.fill();

        // Carried amber tote when traveling to pack
        if (worker.state === 'TRAVELING_TO_PACK') {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.roundRect(radius * 0.35, -2.5, 4.2, 5.0, 1);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      }

      ctx.fillStyle =
        worker.state === 'BLOCKED'
          ? '#BE123C'
          : isSelected
            ? '#1D4ED8'
            : '#334155';
      ctx.font = `${isSelected ? '700' : '600'} 8px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(worker.id, wx, wy + radius + 7);
    }

    // Floating Clickable Manual Action Popups & Live Resolving Cooldown Pills
    const nowMs = performance.now();
    const bob = Math.sin(nowMs * 0.006) * 2;
    const highlightKind = practiceHighlightRef.current;
    const targetPromptId = highlightKind
      ? state.manualPrompts.find((p) => p.kind === highlightKind && !p.resolving)?.id ??
        null
      : null;

    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    const pillCache = pillWidthCacheRef.current;
    for (const prompt of state.manualPrompts) {
      const isSpotlightTarget = Boolean(
        targetPromptId && prompt.id === targetPromptId
      );
      const isDimmedByPractice = Boolean(targetPromptId && !isSpotlightTarget);

      const px = originX + prompt.x * cellSize;
      const py =
        originY + prompt.y * cellSize - 8 + (prompt.resolving || prompt.statusOnly ? 0 : bob);

      let textW = pillCache.get(prompt.badgeText);
      if (textW === undefined) {
        textW = ctx.measureText(prompt.badgeText).width;
        pillCache.set(prompt.badgeText, textW);
      }
      const pillW = textW + 14;
      const pillH = 16;
      const pillX = px - pillW / 2;
      const pillY = py - pillH / 2;

      if (isDimmedByPractice) {
        ctx.save();
        ctx.globalAlpha = 0.42;
      }

      // Spotlight concentric rings for Guided Practice target
      if (isSpotlightTarget) {
        const spotlightColor =
          prompt.severity === 'rose'
            ? '225, 29, 72'
            : prompt.severity === 'indigo'
              ? '79, 70, 229'
              : prompt.severity === 'emerald'
                ? '5, 150, 105'
                : '217, 119, 6';

        for (let ring = 0; ring < 2; ring++) {
          const phase = ((nowMs + ring * 700) % 1400) / 1400;
          const r = 16 + phase * 22;
          const alpha = (1 - phase) * 0.85;
          ctx.save();
          ctx.strokeStyle = `rgba(${spotlightColor}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2.4 - phase * 1.1;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Soft drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.roundRect(pillX + 0.5, pillY + 1.5, pillW, pillH, 999);
      ctx.fill();

      if (prompt.resolving) {
        const pct = Math.max(0, Math.min(1, (prompt.progressPct ?? 0) / 100));
        const fillAccent =
          prompt.severity === 'indigo'
            ? '#4F46E5'
            : prompt.severity === 'amber'
              ? '#D97706'
              : prompt.severity === 'emerald'
                ? '#059669'
                : prompt.severity === 'rose'
                  ? '#E11D48'
                  : '#2563EB';
        ctx.fillStyle = prompt.statusOnly ? 'rgba(15, 23, 42, 0.88)' : '#1E293B';
        ctx.strokeStyle = prompt.statusOnly ? fillAccent : '#93C5FD';
        ctx.lineWidth = prompt.statusOnly ? 1.1 : 1.2;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 999);
        ctx.fill();
        ctx.stroke();

        // Clipped progress bar fill inside resolving / autopilot status pill
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pillX + 1, pillY + 1, pillW - 2, pillH - 2, 999);
        ctx.clip();
        ctx.fillStyle = fillAccent;
        ctx.globalAlpha = prompt.statusOnly ? 0.78 : 1;
        ctx.fillRect(pillX + 1, pillY + 1, (pillW - 2) * pct, pillH - 2);
        ctx.restore();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prompt.badgeText, px, py + 0.5);
        if (isDimmedByPractice) {
          ctx.restore();
        }
        continue;
      }

      const bg =
        prompt.severity === 'rose'
          ? '#E11D48'
          : prompt.severity === 'indigo'
            ? '#4F46E5'
            : prompt.severity === 'emerald'
              ? '#059669'
              : '#D97706';

      if (isSpotlightTarget) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(pillX - 1, pillY - 1, pillW + 2, pillH + 2, 999);
        ctx.stroke();
      }

      ctx.fillStyle = bg;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = isSpotlightTarget ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(prompt.badgeText, px, py + 0.5);

      if (isSpotlightTarget) {
        const tagLabel = 'CLICK HERE';
        const tagW = 68;
        const tagH = 16;
        const tagBounce = Math.sin(nowMs * 0.008) * 3;
        const tagCenterY = Math.max(20, pillY - 16 + tagBounce);
        const tagX = px - tagW / 2;
        const tagY = tagCenterY - tagH / 2;

        ctx.save();
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(tagX, tagY, tagW, tagH, 999);
        ctx.fill();
        ctx.stroke();

        // Downward pointer triangle toward target pill
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(px - 4, tagY + tagH - 0.5);
        ctx.lineTo(px + 4, tagY + tagH - 0.5);
        ctx.lineTo(px, tagY + tagH + 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 8px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagLabel, px, tagCenterY + 0.5);
        ctx.restore();

        // Restore font for any subsequent pills
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
      }

      if (isDimmedByPractice) {
        ctx.restore();
      }
    }

    // Locate-on-Map Radar Ping (triggered by clicking an alert in the Left HUD)
    const activePing = locatePingRef.current;
    if (activePing) {
      const elapsed = nowMs - activePing.triggeredAt;
      if (elapsed >= 0 && elapsed < 1800) {
        const lx = originX + activePing.x * cellSize;
        const ly = originY + activePing.y * cellSize;
        ctx.save();
        for (let ring = 0; ring < 2; ring++) {
          const t = ((elapsed + ring * 380) % 1000) / 1000;
          const r = 14 + t * 38;
          const fadeOut = Math.min(1, (1800 - elapsed) / 450);
          const alpha = (1 - t) * 0.9 * fadeOut;
          ctx.strokeStyle = activePing.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 3 - t * 1.4;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        const reticleAlpha = Math.min(1, (1800 - elapsed) / 450) * 0.9;
        ctx.globalAlpha = reticleAlpha;
        ctx.strokeStyle = activePing.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx - 10, ly);
        ctx.lineTo(lx - 4, ly);
        ctx.moveTo(lx + 4, ly);
        ctx.lineTo(lx + 10, ly);
        ctx.moveTo(lx, ly - 10);
        ctx.lineTo(lx, ly - 4);
        ctx.moveTo(lx, ly + 4);
        ctx.lineTo(lx, ly + 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }, [getTransform, simRef]);

  useEffect(() => {
    const onVis = () => {
      if (!document.hidden) dirtyRef.current = true;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (resetViewSignal > 0) {
      viewRef.current.zoom = 1;
      viewRef.current.panX = 0;
      viewRef.current.panY = 0;
      dirtyRef.current = true;
      setZoomDisplay(100);
    }
  }, [resetViewSignal]);

  useEffect(() => {
    let rafId = 0;
    const renderLoop = () => {
      drawFrame();
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [drawFrame]);

  const clampPan = () => {
    const w = sizeRef.current.width;
    const h = sizeRef.current.height;
    if (w <= 0 || h <= 0) return;
    const { boardW, boardH } = getTransform(w, h);
    const maxPanX = boardW * 0.55;
    const maxPanY = boardH * 0.55;
    viewRef.current.panX = Math.max(
      -maxPanX,
      Math.min(maxPanX, viewRef.current.panX)
    );
    viewRef.current.panY = Math.max(
      -maxPanY,
      Math.min(maxPanY, viewRef.current.panY)
    );
  };

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.65, Math.min(2.2, viewRef.current.zoom + delta));
    viewRef.current.zoom = next;
    clampPan();
    dirtyRef.current = true;
    setZoomDisplay(Math.round(next * 100));
  };

  const resetView = () => {
    viewRef.current.zoom = 1;
    viewRef.current.panX = 0;
    viewRef.current.panY = 0;
    dirtyRef.current = true;
    setZoomDisplay(100);
  };

  const hitTestAtClient = (clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const { cellSize, originX, originY } = getTransform(rect.width, rect.height);
    const gx = (mx - originX) / cellSize;
    const gy = (my - originY) / cellSize;
    const cellX = Math.floor(gx);
    const cellY = Math.floor(gy);

    const state = simRef.current;

    if (blockModeRef.current) {
      return { kind: 'CELL' as const, cellX, cellY, mx, my };
    }

    // Check clickable manual action popups first (skip resolving/autopilot status pills)
    for (const prompt of state.manualPrompts) {
      if (prompt.resolving || prompt.statusOnly) continue;
      const dist = Math.hypot(gx - prompt.x, gy - prompt.y);
      if (dist <= 1.65) {
        return {
          kind: 'PROMPT' as const,
          prompt: prompt as ManualActionPrompt,
          mx,
          my,
        };
      }
    }

    for (const w of state.workers) {
      const dist = Math.hypot(gx - (w.x + 0.5), gy - (w.y + 0.5));
      if (dist <= 0.65) {
        return { kind: 'WORKER' as const, worker: w, mx, my };
      }
    }

    if (
      cellY >= 0 &&
      cellY < state.height &&
      cellX >= 0 &&
      cellX < state.width
    ) {
      const cell = state.grid[cellY][cellX];
      if (cell.rackId && state.bins[cell.rackId]) {
        return {
          kind: 'BIN' as const,
          bin: state.bins[cell.rackId],
          mx,
          my,
        };
      }
    }
    return { kind: 'EMPTY' as const, mx, my };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    viewRef.current.dragging = true;
    viewRef.current.downX = e.clientX;
    viewRef.current.downY = e.clientY;
    viewRef.current.lastMouseX = e.clientX;
    viewRef.current.lastMouseY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    viewRef.current.dragging = false;
    e.currentTarget.releasePointerCapture(e.pointerId);

    const moved = Math.hypot(
      e.clientX - viewRef.current.downX,
      e.clientY - viewRef.current.downY
    );
    if (moved < 5) {
      const hit = hitTestAtClient(e.clientX, e.clientY);
      if (hit?.kind === 'CELL') {
        onToggleAisleBlock(hit.cellX, hit.cellY);
      } else if (hit?.kind === 'PROMPT' && onExecuteManualAction) {
        onExecuteManualAction(hit.prompt.kind, hit.prompt.targetId);
      } else if (hit?.kind === 'WORKER') {
        onSelectEntity({ kind: 'WORKER', id: hit.worker.id });
      } else if (hit?.kind === 'BIN') {
        onSelectEntity({ kind: 'BIN', id: hit.bin.id });
      } else {
        onSelectEntity(null);
      }
      dirtyRef.current = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const container = containerRef.current;
    if (!container) return;

    if (viewRef.current.dragging) {
      const dx = e.clientX - viewRef.current.lastMouseX;
      const dy = e.clientY - viewRef.current.lastMouseY;
      viewRef.current.panX += dx;
      viewRef.current.panY += dy;
      clampPan();
      dirtyRef.current = true;
      viewRef.current.lastMouseX = e.clientX;
      viewRef.current.lastMouseY = e.clientY;
      if (lastHoverKeyRef.current !== null) {
        lastHoverKeyRef.current = null;
        setHoverInfo(null);
      }
      return;
    }

    const hit = hitTestAtClient(e.clientX, e.clientY);
    const nextPromptHover = hit?.kind === 'PROMPT';
    setHoverPrompt((prev) => (prev === nextPromptHover ? prev : nextPromptHover));
    if (!hit || hit.kind === 'CELL' || hit.kind === 'PROMPT') {
      if (lastHoverKeyRef.current !== null) {
        lastHoverKeyRef.current = null;
        setHoverInfo(null);
      }
      return;
    }

    // Move tooltip via GPU transform with ZERO React re-renders
    if (tooltipRef.current) {
      const tx = Math.min(hit.mx + 14, Math.max(8, sizeRef.current.width - 240));
      const ty = Math.max(8, hit.my - 12);
      tooltipRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }

    if (hit.kind === 'WORKER') {
      const key = `WORKER:${hit.worker.id}:${hit.worker.state}:${hit.worker.unitsPicked}`;
      if (lastHoverKeyRef.current !== key) {
        lastHoverKeyRef.current = key;
        setHoverInfo({
          x: 0,
          y: 0,
          kind: 'WORKER',
          worker: { ...hit.worker },
        });
      }
      return;
    }

    if (hit.kind === 'BIN') {
      const key = `BIN:${hit.bin.id}:${hit.bin.totalQty}`;
      if (lastHoverKeyRef.current !== key) {
        lastHoverKeyRef.current = key;
        const sku = simRef.current.skus[hit.bin.sku];
        setHoverInfo({
          x: 0,
          y: 0,
          kind: 'BIN',
          bin: { ...hit.bin },
          skuName: sku?.name,
          abcClass: sku?.abcClass,
        });
      }
      return;
    }

    if (lastHoverKeyRef.current !== null) {
      lastHoverKeyRef.current = null;
      setHoverInfo(null);
    }
  };

  return (
    <div
      ref={containerRef}
      data-tour="canvas"
      className="relative h-full w-full overflow-hidden bg-slate-100"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          viewRef.current.dragging = false;
          if (lastHoverKeyRef.current !== null) {
            lastHoverKeyRef.current = null;
            setHoverInfo(null);
          }
          setHoverPrompt(false);
        }}
        className={`block h-full w-full touch-none ${
          blockAisleMode
            ? 'cursor-crosshair'
            : hoverPrompt
              ? 'cursor-pointer'
              : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Bottom-Center Floating Zoom & Interaction Hint Pill (Wheel zoom disabled) */}
      <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1 shadow-md">
        <span className="hidden pl-1 text-[11px] font-medium text-slate-500 sm:inline">
          {blockAisleMode
            ? 'Click any aisle cell to drop/clear hazard'
            : 'Drag to pan · Click popups, bins, or fleet'}
        </span>
        <div className="hidden h-3.5 w-px bg-slate-200 sm:block" />
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => adjustZoom(-0.15)}
            title="Zoom Out"
            className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-10 text-center font-mono text-[11px] font-medium text-slate-700 tabular-nums">
            {zoomDisplay}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoom(0.15)}
            title="Zoom In"
            className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Fit & Center Floorplan"
            className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Hover Tooltip (GPU-positioned with zero React re-renders on mousemove) */}
      <div
        ref={tooltipRef}
        className={`pointer-events-none absolute top-0 left-0 z-10 w-56 rounded-lg border border-slate-200 bg-white p-2.5 text-xs shadow-md will-change-transform ${
          hoverInfo ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {hoverInfo && (
          <>
          {hoverInfo.kind === 'BIN' && hoverInfo.bin && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-slate-900">
                  {hoverInfo.bin.code}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                  Class {hoverInfo.abcClass}
                </span>
              </div>
              <div className="font-medium text-slate-700">
                {hoverInfo.skuName}
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                <span>{hoverInfo.bin.sku}</span>
                <span>
                  {hoverInfo.bin.totalQty}/{hoverInfo.bin.capacity} units
                </span>
              </div>
            </div>
          )}

          {hoverInfo.kind === 'WORKER' && hoverInfo.worker && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">
                  {hoverInfo.worker.label}
                </span>
                <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-700">
                  {hoverInfo.worker.kind}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-600">
                State: {hoverInfo.worker.state}
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                {hoverInfo.worker.kind === 'PALLET_JACK' ||
                hoverInfo.worker.kind === 'FORKLIFT' ||
                hoverInfo.worker.kind === 'DOCK_LOADER' ? (
                  <>
                    <span>
                      {hoverInfo.worker.kind === 'DOCK_LOADER'
                        ? 'Loads'
                        : 'Pallets'}
                      : {hoverInfo.worker.palletsMoved ?? 0}
                    </span>
                    <span>
                      Load:{' '}
                      {hoverInfo.worker.carryingPallet
                        ? hoverInfo.worker.kind === 'DOCK_LOADER'
                          ? 'Parcel'
                          : 'Pallet'
                        : 'Empty'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>Picked: {hoverInfo.worker.unitsPicked}</span>
                    <span>
                      Order: {hoverInfo.worker.activeOrderIds[0] ?? 'None'}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
});
