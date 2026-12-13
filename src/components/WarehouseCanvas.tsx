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
import type {
  RackBin,
  SelectedEntity,
  SimulationState,
  VisualOverlays,
  Worker,
} from '../engine/types';
import { TOOLTIPS } from '../data/helpContent';
import { InfoTooltip } from './InfoTooltip';

interface WarehouseCanvasProps {
  simRef: MutableRefObject<SimulationState>;
  overlays: VisualOverlays;
  onToggleOverlay: (key: keyof VisualOverlays) => void;
  selectedEntity: SelectedEntity;
  onSelectEntity: (entity: SelectedEntity) => void;
  blockAisleMode: boolean;
  onToggleBlockAisleMode: () => void;
  onToggleAisleBlock: (x: number, y: number) => void;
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
  { label: 'INBOUND', x: 0.4, w: 3.3, tint: 'rgba(241, 245, 249, 0.7)' },
  { label: 'ZONE C · BULK', x: 4.5, w: 4.2, tint: 'rgba(248, 250, 252, 0.9)' },
  { label: 'ZONE B · STANDARD', x: 9.2, w: 7.4, tint: 'rgba(240, 253, 250, 0.45)' },
  { label: 'ZONE A · FAST MOVERS', x: 17.2, w: 7.4, tint: 'rgba(239, 246, 255, 0.55)' },
  { label: 'PACK & SORT', x: 25.1, w: 3.4, tint: 'rgba(255, 251, 235, 0.45)' },
  { label: 'OUTBOUND', x: 28.9, w: 2.7, tint: 'rgba(241, 245, 249, 0.75)' },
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

export function WarehouseCanvas({
  simRef,
  overlays,
  onToggleOverlay,
  selectedEntity,
  onSelectEntity,
  blockAisleMode,
  onToggleBlockAisleMode,
  onToggleAisleBlock,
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

  const getTransform = useCallback(
    (width: number, height: number) => {
      const state = simRef.current;
      const padX = 28;
      const padY = 42;
      const availW = Math.max(200, width - padX * 2);
      const availH = Math.max(150, height - padY * 2);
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

    // Outer warehouse slab
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(originX, originY, boardW, boardH, 10);
    ctx.fill();
    ctx.stroke();

    // Zone background bands + headers
    ctx.font = '600 10px Inter, sans-serif';
    ctx.textBaseline = 'middle';
    for (const band of ZONE_BANDS) {
      const bx = originX + band.x * cellSize;
      const bw = band.w * cellSize;
      ctx.fillStyle = band.tint;
      ctx.fillRect(bx, originY + cellSize * 0.8, bw, boardH - cellSize * 1.6);

      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'center';
      ctx.fillText(band.label, bx + bw / 2, originY + cellSize * 0.45);
    }

    // Subtle grid hairlines for walkable aisles + heatmap + BLOCKED hazard tiles
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
    ctx.lineWidth = 0.75;
    for (let y = 1; y < state.height - 1; y++) {
      for (let x = 1; x < state.width - 1; x++) {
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
        } else if (cell.type === 'BLOCKED') {
          ctx.fillStyle = '#FFE4E6';
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(cx + 1.5, cy + 1.5, cellSize - 3, cellSize - 3, 3.5);
          ctx.fill();
          ctx.stroke();

          // Diagonal caution cross
          ctx.beginPath();
          ctx.moveTo(cx + 4.5, cy + 4.5);
          ctx.lineTo(cx + cellSize - 4.5, cy + cellSize - 4.5);
          ctx.moveTo(cx + cellSize - 4.5, cy + 4.5);
          ctx.lineTo(cx + 4.5, cy + cellSize - 4.5);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
          ctx.lineWidth = 0.75;
        }
      }
    }

    // Inbound Docks
    for (const [label, yStart, yEnd] of [
      ['INB-1', 4, 7],
      ['INB-2', 12, 15],
    ] as const) {
      const dx = originX + 0.15 * cellSize;
      const dy = originY + yStart * cellSize + 2;
      const dw = cellSize * 1.7;
      const dh = (yEnd - yStart + 1) * cellSize - 4;
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, dx + dw / 2, dy + dh / 2);
    }

    // Storage Rack Bins
    for (const bin of state.binList) {
      const sku = state.skus[bin.sku];
      const abc = sku?.abcClass ?? 'C';
      const isSelected =
        activeSelected?.kind === 'BIN' && activeSelected.id === bin.id;
      const bx = originX + bin.x * cellSize + 1.5;
      const by = originY + bin.y * cellSize + 1.5;
      const bw = cellSize - 3;
      const bh = cellSize - 3;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.05)';
      ctx.beginPath();
      ctx.roundRect(bx + 0.5, by + 1, bw, bh, 3.5);
      ctx.fill();

      const accentColor =
        abc === 'A' ? '#2563EB' : abc === 'B' ? '#0D9488' : '#64748B';

      if (activeOverlays.abcSlotting) {
        ctx.fillStyle =
          abc === 'A' ? '#DBEAFE' : abc === 'B' ? '#CCFBF1' : '#E2E8F0';
        ctx.strokeStyle = isSelected ? '#1D4ED8' : accentColor;
        ctx.lineWidth = isSelected ? 2 : 1.1;
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = isSelected ? '#2563EB' : '#CBD5E1';
        ctx.lineWidth = isSelected ? 2 : 0.9;
      }

      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 3.5);
      ctx.fill();
      ctx.stroke();

      if (activeOverlays.abcSlotting) {
        ctx.fillStyle =
          abc === 'A' ? '#1E40AF' : abc === 'B' ? '#115E59' : '#334155';
        ctx.font = `700 ${Math.max(8, Math.round(cellSize * 0.38))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(abc, bx + bw / 2, by + bh / 2);
      } else {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.roundRect(bx + 1, by + 1, bw - 2, Math.max(2.5, bh * 0.2), 2);
        ctx.fill();

        const fillRatio = Math.max(0, Math.min(1, bin.totalQty / bin.capacity));
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(bx + 2.5, by + bh - 5, bw - 5, 2.5);
        ctx.fillStyle = fillRatio < 0.25 ? '#D97706' : accentColor;
        ctx.fillRect(bx + 2.5, by + bh - 5, (bw - 5) * fillRatio, 2.5);
      }

      if (isSelected) {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 5);
        ctx.stroke();
      }
    }

    // Pack Stations
    for (const ps of state.packStations) {
      const px = originX + ps.x * cellSize + 2;
      const py = originY + ps.y * cellSize + 1.5;
      const pw = ps.width * cellSize - 4;
      const ph = cellSize - 3;

      const isStalledAtPack =
        Boolean(ps.activeOrderId) && ps.packTimerSec <= 0;

      ctx.fillStyle = isStalledAtPack ? '#FFF1F2' : '#FFFFFF';
      ctx.strokeStyle = isStalledAtPack
        ? '#E11D48'
        : ps.activeOrderId
          ? '#D97706'
          : '#CBD5E1';
      ctx.lineWidth = isStalledAtPack || ps.activeOrderId ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isStalledAtPack ? '#BE123C' : '#0F172A';
      ctx.font = '600 9px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ps.label.toUpperCase(), px + pw / 2, py + ph * 0.38);

      const progress = ps.activeOrderId
        ? 1 - Math.max(0, ps.packTimerSec / ps.packDurationSec)
        : 0;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px + 4, py + ph - 5.5, pw - 8, 3);
      if (progress > 0) {
        ctx.fillStyle = isStalledAtPack ? '#E11D48' : '#D97706';
        ctx.fillRect(px + 4, py + ph - 5.5, (pw - 8) * progress, 3);
      }

      const qCount = ps.queueOrderIds.length + (ps.activeOrderId ? 1 : 0);
      if (qCount > 0) {
        ctx.fillStyle = isStalledAtPack ? '#E11D48' : '#D97706';
        ctx.beginPath();
        ctx.arc(px + pw - 3, py + 3, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.fillText(String(qCount), px + pw - 3, py + 3.5);
      }
    }

    // Outbound Carrier Docks
    for (const dock of state.outboundDocks) {
      const dx = originX + dock.x * cellSize + 2;
      const dy = originY + dock.yStart * cellSize + 2;
      const dw = cellSize * 1.85 - 4;
      const dh = (dock.yEnd - dock.yStart + 1) * cellSize - 4;

      ctx.fillStyle = dock.delayed ? '#FFF1F2' : '#FFFFFF';
      ctx.strokeStyle = dock.delayed
        ? '#E11D48'
        : dock.priority === 'EXPRESS'
          ? '#2563EB'
          : '#94A3B8';
      ctx.lineWidth = dock.delayed ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dock.delayed ? '#BE123C' : '#0F172A';
      ctx.font = '600 8.5px Inter, sans-serif';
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
        dy + dh * 0.34
      );

      if (dock.delayed) {
        ctx.fillStyle = '#E11D48';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillText(
          `${dock.stagedOrderIds.length}/${dock.stagingCapacity}`,
          dx + dw / 2,
          dy + dh * 0.68
        );
      } else {
        ctx.fillStyle = '#059669';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(String(dock.shippedCount), dx + dw / 2, dy + dh * 0.68);
      }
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
            : 'rgba(37, 99, 235, 0.32)';
        ctx.lineWidth = isSelected ? 2.4 : 1.6;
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
      const radius = Math.max(5.5, cellSize * 0.3);
      const isSelected =
        activeSelected?.kind === 'WORKER' && activeSelected.id === worker.id;

      if (isSelected) {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.4)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (worker.state === 'PICKING') {
        ctx.strokeStyle = `rgba(217, 119, 6, ${0.4 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 3 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      } else if (worker.state === 'BLOCKED') {
        ctx.strokeStyle = `rgba(225, 29, 72, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, wy, radius + 3 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      if (worker.kind === 'AMR') {
        ctx.roundRect(
          wx - radius - 1.5,
          wy - radius - 1.5,
          (radius + 1.5) * 2,
          (radius + 1.5) * 2,
          4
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
        ctx.roundRect(wx - radius, wy - radius, radius * 2, radius * 2, 3.5);
      } else {
        ctx.arc(wx, wy, radius, 0, Math.PI * 2);
      }
      ctx.fill();

      if (worker.state === 'TRAVELING_TO_PACK') {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(wx + radius * 0.65, wy - radius * 0.65, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle =
        worker.state === 'BLOCKED'
          ? '#BE123C'
          : isSelected
            ? '#1D4ED8'
            : '#334155';
      ctx.font = `${isSelected ? '700' : '600'} 8.5px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(worker.id, wx, wy + radius + 7.5);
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
    if (!hit || hit.kind === 'CELL') {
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
      className="relative min-h-[460px] flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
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
        }}
        className={`block h-full w-full ${
          blockAisleMode
            ? 'cursor-crosshair'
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
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
          Picker
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" />
          AMR
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-xs bg-blue-600" />
          A
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-xs bg-teal-600" />
          B
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-xs bg-slate-500" />
          C
        </span>
        <span className="inline-flex items-center gap-1.5">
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
                <span>Picked: {hoverInfo.worker.unitsPicked}</span>
                <span>
                  Order: {hoverInfo.worker.activeOrderIds[0] ?? 'None'}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
