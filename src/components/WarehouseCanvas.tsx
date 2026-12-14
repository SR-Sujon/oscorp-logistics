import {
  Ban,
  Flame,
  Grid3X3,
  Maximize2,
  Minus,
  Plus,
  Route,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { TOOLTIPS } from '../data/helpContent';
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
import { InfoTooltip } from './InfoTooltip';

interface WarehouseCanvasProps {
  simRef: MutableRefObject<SimulationState>;
  overlays: VisualOverlays;
  onToggleOverlay: (key: keyof VisualOverlays) => void;
  selectedEntity: SelectedEntity;
  onSelectEntity: (entity: SelectedEntity) => void;
  blockAisleMode: boolean;
  isCampaignMode?: boolean;
  onToggleBlockAisleMode: () => void;
  onToggleAisleBlock: (x: number, y: number) => void;
  onExecuteManualAction?: (kind: ManualActionKind, targetId: string) => void;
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
  const trailerX = isInbound ? tx : tx + cabW + 2;
  const cabX = isInbound ? tx + trailerW + 2 : tx;

  // Trailer body
  ctx.fillStyle = truck.delayed ? '#FFF1F2' : '#FFFFFF';
  ctx.strokeStyle = accent;
  ctx.lineWidth = truck.delayed ? 1.6 : 1.1;
  ctx.beginPath();
  ctx.roundRect(trailerX, topY, trailerW, th, 3.5);
  ctx.fill();
  ctx.stroke();

  // Cab
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(cabX, topY + 1.5, cabW, th - 3, 3);
  ctx.fill();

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

export function WarehouseCanvas({
  simRef,
  overlays,
  onToggleOverlay,
  selectedEntity,
  onSelectEntity,
  blockAisleMode,
  isCampaignMode = false,
  onToggleBlockAisleMode,
  onToggleAisleBlock,
  onExecuteManualAction,
}: WarehouseCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const overlaysRef = useRef(overlays);
  const selectedRef = useRef(selectedEntity);
  const blockModeRef = useRef(blockAisleMode);
  overlaysRef.current = overlays;
  selectedRef.current = selectedEntity;
  blockModeRef.current = blockAisleMode;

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

  const getTransform = useCallback(
    (width: number, height: number) => {
      const state = simRef.current;
      const padX = 20;
      const padY = 40;
      const availW = Math.max(220, width - padX * 2);
      const availH = Math.max(160, height - padY * 2);
      const baseCell = Math.min(availW / state.width, availH / state.height);
      const cellSize = baseCell * viewRef.current.zoom;
      const boardW = cellSize * state.width;
      const boardH = cellSize * state.height;
      const originX = (width - boardW) / 2 + viewRef.current.panX;
      const originY = (height - boardH) / 2 + viewRef.current.panY + 12;
      return { cellSize, originX, originY, boardW, boardH };
    },
    [simRef]
  );

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const state = simRef.current;
    const activeOverlays = overlaysRef.current;
    const activeSelected = selectedRef.current;
    const { cellSize, originX, originY, boardW, boardH } = getTransform(w, h);

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Outer site boundary
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(originX, originY, boardW, boardH, 10);
    ctx.fill();
    ctx.stroke();

    // West & East Truck Yards asphalt tint + dashed road stripe
    ctx.fillStyle = '#EEF2F6';
    ctx.fillRect(originX, originY, 5 * cellSize, boardH);
    ctx.fillRect(originX + 43 * cellSize, originY, 5 * cellSize, boardH);

    ctx.save();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(originX + 2.5 * cellSize, originY + cellSize);
    ctx.lineTo(originX + 2.5 * cellSize, originY + boardH - cellSize);
    ctx.moveTo(originX + 45.5 * cellSize, originY + cellSize);
    ctx.lineTo(originX + 45.5 * cellSize, originY + boardH - cellSize);
    ctx.stroke();
    ctx.restore();

    // Inner Warehouse envelope (x: 5..43)
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(
      originX + 5 * cellSize,
      originY + 0.5 * cellSize,
      38 * cellSize,
      boardH - cellSize
    );

    // Zone background bands + headers
    ctx.font = '600 9px Inter, sans-serif';
    ctx.textBaseline = 'middle';
    for (const band of ZONE_BANDS) {
      const bx = originX + band.x * cellSize;
      const bw = band.w * cellSize;
      ctx.fillStyle = band.tint;
      ctx.fillRect(bx, originY + cellSize * 0.8, bw, boardH - cellSize * 1.6);

      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'center';
      ctx.fillText(band.label, bx + bw / 2, originY + cellSize * 0.42);
    }

    // Subtle grid hairlines, interior structural walls, heatmap, and BLOCKED cells
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
    ctx.lineWidth = 0.65;
    for (let y = 1; y < state.height - 1; y++) {
      for (let x = 6; x < 42; x++) {
        const cell = state.grid[y][x];
        const cx = originX + x * cellSize;
        const cy = originY + y * cellSize;

        if (
          cell.type === 'AISLE' ||
          cell.type === 'FLOOR' ||
          cell.type === 'PUTAWAY'
        ) {
          ctx.fillStyle =
            cell.type === 'PUTAWAY'
              ? '#EFF6FF'
              : cell.type === 'AISLE'
                ? '#F1F5F9'
                : '#F8FAFC';
          ctx.fillRect(cx, cy, cellSize, cellSize);
          ctx.strokeRect(cx, cy, cellSize, cellSize);

          if (activeOverlays.heatmap) {
            const hColor = heatColor(state.heatmap[y][x]);
            if (hColor) {
              ctx.fillStyle = hColor;
              ctx.fillRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1);
            }
          }
        } else if (cell.type === 'WALL') {
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4);
        } else if (cell.type === 'BLOCKED') {
          ctx.fillStyle = '#FFE4E6';
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(cx + 1.5, cy + 1.5, cellSize - 3, cellSize - 3, 3.5);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx + 4, cy + 4);
          ctx.lineTo(cx + cellSize - 4, cy + cellSize - 4);
          ctx.moveTo(cx + cellSize - 4, cy + 4);
          ctx.lineTo(cx + 4, cy + cellSize - 4);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
          ctx.lineWidth = 0.65;
        }
      }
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
      ctx.font = '600 8px "JetBrains Mono", monospace';
      ctx.fillText(`${dock.trucksReceived} trk`, dx + dw / 2, dy + dh * 0.68);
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

      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 3);
      ctx.fill();
      ctx.stroke();

      if (activeOverlays.abcSlotting) {
        ctx.fillStyle =
          abc === 'A' ? '#1E40AF' : abc === 'B' ? '#115E59' : '#334155';
        ctx.font = `700 ${Math.max(7.5, Math.round(cellSize * 0.36))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(abc, bx + bw / 2, by + bh / 2);
      } else {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.roundRect(bx + 1, by + 1, bw - 2, Math.max(2, bh * 0.2), 1.5);
        ctx.fill();

        const fillRatio = Math.max(0, Math.min(1, bin.totalQty / bin.capacity));
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(bx + 2, by + bh - 4.5, bw - 4, 2.2);
        ctx.fillStyle = fillRatio < 0.22 ? '#E11D48' : accentColor;
        ctx.fillRect(bx + 2, by + bh - 4.5, (bw - 4) * fillRatio, 2.2);
      }

      if (isSelected) {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 4.5);
        ctx.stroke();
      }
    }

    // Pack Stations
    for (const ps of state.packStations) {
      const px = originX + ps.x * cellSize + 1.5;
      const py = originY + ps.y * cellSize + 1.5;
      const pw = ps.width * cellSize - 3;
      const ph = cellSize - 3;

      const isStalledAtPack =
        Boolean(ps.jammed) ||
        Boolean(ps.printerError) ||
        (Boolean(ps.activeOrderId) && ps.packTimerSec <= 0);

      ctx.fillStyle = isStalledAtPack ? '#FFF1F2' : '#FFFFFF';
      ctx.strokeStyle = isStalledAtPack
        ? '#E11D48'
        : ps.activeOrderId
          ? '#D97706'
          : '#CBD5E1';
      ctx.lineWidth = isStalledAtPack || ps.activeOrderId ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 4.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isStalledAtPack ? '#BE123C' : '#0F172A';
      ctx.font = '600 8.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        ps.printerError
          ? 'PRINT ERR'
          : ps.jammed
            ? 'JAMMED'
            : ps.label.toUpperCase(),
        px + pw / 2,
        py + ph * 0.36
      );

      const progress = ps.activeOrderId
        ? 1 - Math.max(0, ps.packTimerSec / ps.packDurationSec)
        : 0;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px + 3, py + ph - 5, pw - 6, 2.5);
      if (progress > 0) {
        ctx.fillStyle = isStalledAtPack ? '#E11D48' : '#D97706';
        ctx.fillRect(px + 3, py + ph - 5, (pw - 6) * progress, 2.5);
      }

      const qCount = ps.queueOrderIds.length + (ps.activeOrderId ? 1 : 0);
      if (qCount > 0) {
        ctx.fillStyle = isStalledAtPack ? '#E11D48' : '#D97706';
        ctx.beginPath();
        ctx.arc(px + pw - 2.5, py + 2.5, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 7.5px "JetBrains Mono", monospace';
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

      ctx.fillStyle = dock.delayed ? '#BE123C' : '#0F172A';
      ctx.font = '600 8px Inter, sans-serif';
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
                : 'rgba(37, 99, 235, 0.32)';
        ctx.lineWidth = isSelected ? 2.4 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(
          originX + (worker.x + 0.5) * cellSize,
          originY + (worker.y + 0.5) * cellSize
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

    // Workers (Pickers & AMRs)
    const pulse = (Math.sin(performance.now() * 0.008) + 1) / 2;
    for (const worker of state.workers) {
      const wx = originX + (worker.x + 0.5) * cellSize;
      const wy = originY + (worker.y + 0.5) * cellSize;
      const radius = Math.max(5, cellSize * 0.3);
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
      } else if (worker.state === 'BLOCKED') {
        ctx.strokeStyle = `rgba(225, 29, 72, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 2.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (worker.kind === 'PALLET_JACK' || worker.kind === 'FORKLIFT') {
        const isForklift = worker.kind === 'FORKLIFT';
        const mw = radius * 2.3;
        const mh = radius * 1.9;
        const frameColor =
          worker.state === 'BLOCKED'
            ? '#E11D48'
            : worker.state === 'IDLE'
              ? '#94A3B8'
              : isForklift
                ? '#D97706'
                : '#4F46E5';

        // Twin forks pointing ahead (left on EPJ at receiving, right on Reach Forklift)
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.6;
        const forkDir = isForklift ? 1 : -1;
        const forkStart = wx + forkDir * (mw * 0.35);
        const forkEnd = wx + forkDir * (mw * 0.82);
        ctx.beginPath();
        ctx.moveTo(forkStart, wy - 2.4);
        ctx.lineTo(forkEnd, wy - 2.4);
        ctx.moveTo(forkStart, wy + 2.4);
        ctx.lineTo(forkEnd, wy + 2.4);
        ctx.stroke();

        // Carried wooden pallet box when transporting load
        if (worker.carryingPallet) {
          const px = Math.min(forkStart, forkEnd) + 0.5;
          ctx.fillStyle = isForklift ? '#FDE68A' : '#C7D2FE';
          ctx.strokeStyle = frameColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(px, wy - 3.6, Math.abs(forkEnd - forkStart) + 1.5, 7.2, 1.5);
          ctx.fill();
          ctx.stroke();
        }

        // White halo + machine chassis
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(wx - mw / 2 - 1.2, wy - mh / 2 - 1.2, mw + 2.4, mh + 2.4, 3);
        ctx.fill();

        ctx.fillStyle = frameColor;
        ctx.beginPath();
        ctx.roundRect(wx - mw / 2, wy - mh / 2, mw, mh, 2.5);
        ctx.fill();

        // Operator cab helmet dot inside machine
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(wx - forkDir * 1.8, wy, Math.max(2, radius * 0.42), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        if (worker.kind === 'AMR') {
          ctx.roundRect(
            wx - radius - 1.5,
            wy - radius - 1.5,
            (radius + 1.5) * 2,
            (radius + 1.5) * 2,
            3.5
          );
        } else {
          ctx.arc(wx, wy, radius + 1.5, 0, Math.PI * 2);
        }
        ctx.fill();

        const bodyColor =
          worker.state === 'BLOCKED'
            ? '#E11D48'
            : worker.state === 'IDLE'
              ? '#94A3B8'
              : worker.kind === 'AMR'
                ? '#0D9488'
                : '#2563EB';
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        if (worker.kind === 'AMR') {
          ctx.roundRect(wx - radius, wy - radius, radius * 2, radius * 2, 3);
        } else {
          ctx.arc(wx, wy, radius, 0, Math.PI * 2);
        }
        ctx.fill();

        if (worker.state === 'TRAVELING_TO_PACK') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(wx + radius * 0.65, wy - radius * 0.65, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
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
    const bob = Math.sin(performance.now() * 0.006) * 2;
    for (const prompt of state.manualPrompts) {
      const px = originX + prompt.x * cellSize;
      const py =
        originY + prompt.y * cellSize - 8 + (prompt.resolving ? 0 : bob);

      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      const textW = ctx.measureText(prompt.badgeText).width;
      const pillW = textW + 14;
      const pillH = 16;
      const pillX = px - pillW / 2;
      const pillY = py - pillH / 2;

      // Soft drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.roundRect(pillX + 0.5, pillY + 1.5, pillW, pillH, 999);
      ctx.fill();

      if (prompt.resolving) {
        const pct = Math.max(0, Math.min(1, (prompt.progressPct ?? 0) / 100));
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 999);
        ctx.fill();
        ctx.stroke();

        // Clipped progress bar fill inside resolving pill
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pillX + 1, pillY + 1, pillW - 2, pillH - 2, 999);
        ctx.clip();
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(pillX + 1, pillY + 1, (pillW - 2) * pct, pillH - 2);
        ctx.restore();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(prompt.badgeText, px, py + 0.5);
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

      ctx.fillStyle = bg;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(prompt.badgeText, px, py + 0.5);
    }

    ctx.restore();
  }, [getTransform, simRef]);

  useEffect(() => {
    let rafId = 0;
    const renderLoop = () => {
      drawFrame();
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [drawFrame]);

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.65, Math.min(2.2, viewRef.current.zoom + delta));
    viewRef.current.zoom = next;
    setZoomDisplay(Math.round(next * 100));
  };

  const resetView = () => {
    viewRef.current.zoom = 1;
    viewRef.current.panX = 0;
    viewRef.current.panY = 0;
    setZoomDisplay(100);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    adjustZoom(delta);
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

    // Check clickable manual action popups first (skip resolving cooldown indicators)
    for (const prompt of state.manualPrompts) {
      if (prompt.resolving) continue;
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
      viewRef.current.lastMouseX = e.clientX;
      viewRef.current.lastMouseY = e.clientY;
      setHoverInfo(null);
      return;
    }

    const hit = hitTestAtClient(e.clientX, e.clientY);
    setHoverPrompt(hit?.kind === 'PROMPT');
    if (!hit || hit.kind === 'CELL' || hit.kind === 'PROMPT') {
      setHoverInfo(null);
      return;
    }

    if (hit.kind === 'WORKER') {
      setHoverInfo({
        x: hit.mx,
        y: hit.my,
        kind: 'WORKER',
        worker: { ...hit.worker },
      });
      return;
    }

    if (hit.kind === 'BIN') {
      const sku = simRef.current.skus[hit.bin.sku];
      setHoverInfo({
        x: hit.mx,
        y: hit.my,
        kind: 'BIN',
        bin: { ...hit.bin },
        skuName: sku?.name,
        abcClass: sku?.abcClass,
      });
      return;
    }

    setHoverInfo(null);
  };

  return (
    <div
      ref={containerRef}
      data-tour="canvas"
      className="relative min-h-[480px] flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
    >
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          viewRef.current.dragging = false;
          setHoverInfo(null);
          setHoverPrompt(false);
        }}
        className={`block h-full w-full ${
          blockAisleMode
            ? 'cursor-crosshair'
            : hoverPrompt
              ? 'cursor-pointer'
              : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Top-left Overlay & Block Aisle Toggle Pill Bar */}
      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs">
        <button
          type="button"
          onClick={() => onToggleOverlay('heatmap')}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            overlays.heatmap
              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          Heatmap
          <InfoTooltip
            title={TOOLTIPS.overlays.heatmap.title}
            description={TOOLTIPS.overlays.heatmap.description}
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleOverlay('abcSlotting')}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            overlays.abcSlotting
              ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-300'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          ABC Slotting
          <InfoTooltip
            title={TOOLTIPS.overlays.abcSlotting.title}
            description={TOOLTIPS.overlays.abcSlotting.description}
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleOverlay('pathTrails')}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
            overlays.pathTrails
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Route className="h-3.5 w-3.5" />
          Path Trails
          <InfoTooltip
            title={TOOLTIPS.overlays.pathTrails.title}
            description={TOOLTIPS.overlays.pathTrails.description}
            className={
              overlays.pathTrails ? 'text-slate-300 hover:text-white' : undefined
            }
          />
        </button>

        {!isCampaignMode && (
          <>
            <div className="mx-0.5 h-4 w-px bg-slate-200" />

            <button
              type="button"
              onClick={onToggleBlockAisleMode}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                blockAisleMode
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              <Ban className="h-3.5 w-3.5" />
              Block Aisle
              <InfoTooltip
                title={TOOLTIPS.overlays.blockAisle.title}
                description={TOOLTIPS.overlays.blockAisle.description}
                className={
                  blockAisleMode ? 'text-rose-100 hover:text-white' : undefined
                }
              />
            </button>
          </>
        )}
      </div>

      {/* Top-right subtle inspect or block hint */}
      <div
        className={`pointer-events-none absolute top-3 right-3 hidden rounded-md border px-2.5 py-1 text-[11px] shadow-2xs backdrop-blur-xs sm:block ${
          blockAisleMode
            ? 'border-rose-200 bg-rose-50/95 font-medium text-rose-700'
            : 'border-slate-200 bg-white/90 text-slate-500'
        }`}
      >
        {blockAisleMode
          ? 'Click any aisle cell to drop/clear hazard'
          : 'Click any rack bin or worker to inspect'}
      </div>

      {/* Bottom-left Legend Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur-xs">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
          Picker
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" />
          AMR
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" />
          Pallet Jack
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
          Forklift
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-3 rounded-xs bg-indigo-600" />
          Supply Truck
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2.5 rounded-xs bg-blue-600" />
          A
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2.5 rounded-xs bg-teal-600" />
          B
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2.5 rounded-xs bg-slate-500" />
          C
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-xs border border-rose-600 bg-rose-100" />
          Hazard
        </span>
      </div>

      {/* Bottom-right Zoom Controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs">
        <button
          type="button"
          onClick={() => adjustZoom(-0.15)}
          title="Zoom Out"
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-10 text-center font-mono text-[11px] font-medium text-slate-600 tabular-nums">
          {zoomDisplay}%
        </span>
        <button
          type="button"
          onClick={() => adjustZoom(0.15)}
          title="Zoom In"
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          title="Fit Floorplan"
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Hover Tooltip */}
      {hoverInfo && (
        <div
          className="pointer-events-none absolute z-10 w-56 rounded-lg border border-slate-200 bg-white/95 p-2.5 text-xs shadow-md backdrop-blur-xs"
          style={{
            left: Math.min(
              hoverInfo.x + 14,
              (containerRef.current?.clientWidth ?? 400) - 240
            ),
            top: Math.max(8, hoverInfo.y - 12),
          }}
        >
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
                hoverInfo.worker.kind === 'FORKLIFT' ? (
                  <>
                    <span>Pallets: {hoverInfo.worker.palletsMoved ?? 0}</span>
                    <span>
                      Load: {hoverInfo.worker.carryingPallet ? 'Pallet' : 'Empty'}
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
        </div>
      )}
    </div>
  );
}
