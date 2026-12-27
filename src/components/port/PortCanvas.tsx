import { Info, Maximize2, Minus, Plus, X } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import {
  BERTH_POCKET_Y,
  CRANE_LOAD_Y,
  FAIRWAY_Y,
  GATE_LANE_Y,
  HIGHWAY_Y,
  ITV_APRON_Y,
  QUAY_WALL_Y,
  QUAY_WATER_END_Y,
  RAIL_TRACK_Y,
  TRACTOR_STANDBY_Y,
  TRUCK_TRANSFER_Y,
  YARD_CENTER_LANE_Y,
} from '../../engine/port/layout';
import type {
  Container,
  DrayageTruck,
  LandsideCrane,
  PortManualActionKind,
  PortSelectedEntity,
  PortSimulationState,
  PortVisualOverlays,
  RailTrain,
  StsCrane,
  Vessel,
  YardBlock,
  YardCrane,
  YardStack,
  YardTractor,
} from '../../engine/port/types';

export interface PortLocatePing {
  x: number;
  y: number;
  color: string;
  triggeredAt: number;
}

export interface PortSafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const DEFAULT_INSETS: PortSafeInsets = {
  top: 16,
  right: 16,
  bottom: 20,
  left: 16,
};

interface PortCanvasProps {
  simRef: MutableRefObject<PortSimulationState>;
  overlays: PortVisualOverlays;
  selectedEntity: PortSelectedEntity;
  onSelectEntity: (entity: PortSelectedEntity) => void;
  onExecuteManualAction?: (kind: PortManualActionKind, targetId: string) => void;
  safeInsets?: PortSafeInsets;
  locatePing?: PortLocatePing | null;
  resetViewSignal?: number;
  isPlaying?: boolean;
  maxDpr?: number;
}

function containerColor(c: Container): string {
  if (c.cargoType === 'REEFER') return c.reeferAlarm ? '#E11D48' : '#0891B2';
  if (c.cargoType === 'HAZMAT') return '#D97706';
  if (c.cargoType === 'EMPTY') return '#64748B';
  return c.flow === 'IMPORT' ? '#0284C7' : '#0D9488';
}

function drawCorrugatedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 0.7;
  const ribs = Math.max(2, Math.floor(w / 4));
  for (let r = 1; r < ribs; r++) {
    const rx = x + (w * r) / ribs;
    ctx.beginPath();
    ctx.moveTo(rx, y + 1);
    ctx.lineTo(rx, y + h - 1);
    ctx.stroke();
  }
}

function getCachedTextWidth(
  ctx: CanvasRenderingContext2D,
  cache: Map<string, number>,
  font: string,
  text: string
): number {
  const key = `${font}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  ctx.font = font;
  const w = ctx.measureText(text).width;
  if (cache.size > 240) cache.clear();
  cache.set(key, w);
  return w;
}

function drawContainerShip(
  ctx: CanvasRenderingContext2D,
  v: Vessel,
  simSeconds: number,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number,
  originX: number,
  gridPxW: number,
  originY: number,
  isSelected: boolean,
  widthCache: Map<string, number>
) {
  const vw = v.lengthCells * cell;
  const vh = cell * 1.95;
  const vx = px(v.x) - vw / 2;
  const vy = py(v.y) - vh / 2;

  if (v.phase === 'APPROACHING' || v.phase === 'DEPARTING') {
    const pulse = (simSeconds * 14) % 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const len = cell * (0.9 + i * 0.55);
      const wy = vy + vh * (0.25 + i * 0.25);
      ctx.beginPath();
      ctx.moveTo(vx - 3 - pulse * 0.4, wy);
      ctx.lineTo(vx - 3 - len, wy + (i - 1) * 2.5);
      ctx.stroke();
    }
  }

  if (v.phase === 'BERTHED') {
    const quayEdgeY = py(QUAY_WATER_END_Y + 0.08);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(vx + cell * 0.8, vy + vh - 2);
    ctx.lineTo(vx - cell * 0.3, quayEdgeY);
    ctx.moveTo(vx + vw - cell * 1.3, vy + vh - 2);
    ctx.lineTo(vx + vw + cell * 0.25, quayEdgeY);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.moveTo(vx + 2, vy + 3);
  ctx.lineTo(vx + vw - cell * 1.0, vy + 3);
  ctx.quadraticCurveTo(
    vx + vw + 2,
    vy + vh / 2 + 3,
    vx + vw - cell * 1.0,
    vy + vh + 3
  );
  ctx.lineTo(vx + 2, vy + vh + 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(vx + cell * 0.25, vy);
  ctx.lineTo(vx + vw - cell * 1.05, vy);
  ctx.quadraticCurveTo(
    vx + vw + cell * 0.15,
    vy + vh / 2,
    vx + vw - cell * 1.05,
    vy + vh
  );
  ctx.lineTo(vx + cell * 0.25, vy + vh);
  ctx.quadraticCurveTo(vx - cell * 0.1, vy + vh / 2, vx + cell * 0.25, vy);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#BE123C';
  ctx.lineWidth = Math.max(1.5, cell * 0.12);
  ctx.beginPath();
  ctx.moveTo(vx + cell * 0.4, vy + vh - 1);
  ctx.lineTo(vx + vw - cell * 1.1, vy + vh - 1);
  ctx.stroke();

  if (isSelected) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(vx - 3, vy - 3, vw + 6, vh + 6);
  }

  const brX = vx + cell * 0.4;
  const brW = cell * 1.25;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(brX, vy + cell * 0.24, brW, vh - cell * 0.48, 2);
  ctx.fill();
  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(
    brX + brW - cell * 0.34,
    vy + cell * 0.34,
    cell * 0.24,
    vh - cell * 0.68
  );
  ctx.fillStyle = '#D97706';
  ctx.fillRect(
    brX + cell * 0.25,
    vy + vh / 2 - cell * 0.22,
    cell * 0.42,
    cell * 0.44
  );

  const bayAreaX = vx + cell * 1.9;
  const bayAreaW = vw - cell * 3.1;
  const totalBays = Math.max(
    4,
    Math.min(8, Math.floor(bayAreaW / (cell * 1.05)))
  );
  const bayW = Math.max(4, bayAreaW / totalBays - 2);
  const bayH = (vh - cell * 0.56) / 2;
  const impFrac =
    v.dischargeTotal > 0 ? v.importManifest.length / v.dischargeTotal : 0;
  const expFrac = v.exportLoadedCount / Math.max(1, v.exportTargetCount);

  for (let b = 0; b < totalBays; b++) {
    const bx = bayAreaX + b * (bayW + 2);
    const hasImp = b / totalBays < impFrac;
    drawCorrugatedBox(
      ctx,
      bx,
      vy + cell * 0.22,
      bayW,
      bayH,
      hasImp ? (b % 3 === 0 ? '#0891B2' : '#0284C7') : 'rgba(148,163,184,0.28)'
    );
    const hasExp = b / totalBays < expFrac;
    drawCorrugatedBox(
      ctx,
      bx,
      vy + cell * 0.34 + bayH,
      bayW,
      bayH,
      hasExp ? (b % 2 === 0 ? '#059669' : '#0D9488') : 'rgba(148,163,184,0.22)'
    );
  }

  const secsLeft = Math.max(0, Math.ceil(v.cutoffSec - simSeconds));
  const phaseTag =
    v.phase === 'APPROACHING'
      ? 'INBOUND'
      : v.phase === 'DOCKING'
        ? 'DOCKING'
        : v.phase === 'UNDOCKING'
          ? 'UNDOCK'
          : v.phase === 'DEPARTING'
            ? 'SAILING'
            : `${v.dischargedCount}/${v.dischargeTotal}i · ${v.exportLoadedCount}/${v.exportTargetCount}e · ${secsLeft}s`;
  const text = `${v.name} · ${phaseTag}`;
  const font = `700 ${Math.max(8, Math.min(10, cell * 0.4))}px "JetBrains Mono", monospace`;
  ctx.font = font;
  const tw = getCachedTextWidth(ctx, widthCache, font, text) + 12;
  const th = 14;
  const lx = Math.max(
    originX + 4,
    Math.min(originX + gridPxW - tw - 4, px(v.x) - tw / 2)
  );
  const ly = Math.max(originY + 3, vy - th - 3);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(lx, ly, tw, th, 7);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, lx + tw / 2, ly + th / 2 + 0.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawStsCrane(
  ctx: CanvasRenderingContext2D,
  c: StsCrane,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number,
  isSelected: boolean
) {
  const cx = px(c.x);
  const boomTop = py(BERTH_POCKET_Y - 1.15);
  const boomBot = py(CRANE_LOAD_Y + 0.35);
  const portalY = py(QUAY_WALL_Y);

  const color =
    c.state === 'FAULTED'
      ? '#E11D48'
      : c.state === 'REPAIRING'
        ? '#F59E0B'
        : c.state === 'DUAL_CYCLING'
          ? '#0D9488'
          : '#EA580C';

  const bw = Math.max(7, cell * 0.58);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(cx - bw / 2, boomTop, bw, boomBot - boomTop);
  ctx.strokeStyle = color;
  ctx.lineWidth = isSelected ? 2.4 : 1.7;
  ctx.strokeRect(cx - bw / 2, boomTop, bw, boomBot - boomTop);

  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  for (let ly = boomTop; ly < boomBot - 6; ly += 8) {
    ctx.moveTo(cx - bw / 2, ly);
    ctx.lineTo(cx + bw / 2, Math.min(boomBot, ly + 8));
    ctx.moveTo(cx + bw / 2, ly);
    ctx.lineTo(cx - bw / 2, Math.min(boomBot, ly + 8));
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - bw * 0.9, portalY - cell * 0.35, bw * 1.8, cell * 0.7);
  ctx.fillStyle = color;
  ctx.fillRect(cx - bw * 0.72, portalY - cell * 0.25, bw * 1.44, cell * 0.5);

  const ty = py(c.trolleyY);
  ctx.fillStyle = isSelected ? '#1D4ED8' : '#0F172A';
  ctx.beginPath();
  ctx.roundRect(cx - cell * 0.45, ty - cell * 0.28, cell * 0.9, cell * 0.56, 2);
  ctx.fill();

  if (c.activeContainer) {
    drawCorrugatedBox(
      ctx,
      cx - cell * 0.36,
      ty - cell * 0.2,
      cell * 0.72,
      cell * 0.4,
      containerColor(c.activeContainer)
    );
  }

  ctx.fillStyle = color;
  ctx.font = `700 ${Math.max(6.5, cell * 0.3)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(c.label, cx, portalY + cell * 0.72);
  ctx.textAlign = 'left';
}

function drawYardCrane(
  ctx: CanvasRenderingContext2D,
  yc: YardCrane,
  blk: YardBlock,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number
) {
  const gx = px(yc.x);
  const topY = py(blk.yStart - 0.55);
  const botY = py(blk.yEnd + 0.55);
  const halfSpan = Math.max(5, cell * 0.34);

  const color =
    yc.state === 'REHANDLING'
      ? '#E11D48'
      : yc.kind === 'RMG'
        ? '#4F46E5'
        : '#D97706';

  ctx.strokeStyle = color;
  ctx.lineWidth = yc.state === 'IDLE' ? 1.5 : 2.3;
  ctx.beginPath();
  ctx.moveTo(gx - halfSpan * 0.65, topY);
  ctx.lineTo(gx - halfSpan * 0.65, botY);
  ctx.moveTo(gx + halfSpan * 0.65, topY);
  ctx.lineTo(gx + halfSpan * 0.65, botY);
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  if (yc.kind === 'RMG') {
    ctx.fillRect(gx - halfSpan, topY - 2, halfSpan * 2, 4);
    ctx.fillRect(gx - halfSpan, botY - 2, halfSpan * 2, 4);
  } else {
    ctx.beginPath();
    ctx.arc(gx - halfSpan * 0.65, topY, 2.6, 0, Math.PI * 2);
    ctx.arc(gx + halfSpan * 0.65, topY, 2.6, 0, Math.PI * 2);
    ctx.arc(gx - halfSpan * 0.65, botY, 2.6, 0, Math.PI * 2);
    ctx.arc(gx + halfSpan * 0.65, botY, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const hoistY = py(yc.y + yc.trolleyOffsetY);
  ctx.fillStyle = color;
  ctx.fillRect(gx - halfSpan * 0.9, hoistY - 4, halfSpan * 1.8, 8);
  if (yc.activeContainer) {
    drawCorrugatedBox(
      ctx,
      gx - cell * 0.56,
      hoistY - cell * 0.3,
      cell * 1.12,
      cell * 0.6,
      containerColor(yc.activeContainer)
    );
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(
      gx - cell * 0.58,
      hoistY - cell * 0.32,
      cell * 1.16,
      cell * 0.64
    );
  }
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${Math.max(6.2, cell * 0.28)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(yc.label, gx, botY + Math.max(7, cell * 0.35));
  ctx.textAlign = 'left';
}

function drawTractor(
  ctx: CanvasRenderingContext2D,
  t: YardTractor,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number,
  isSelected: boolean
) {
  ctx.save();
  ctx.translate(
    px(t.x + (t.laneOffsetX ?? 0)),
    py(t.y + (t.laneOffsetY ?? 0))
  );
  ctx.rotate(t.renderHeadingRad ?? t.headingRad);

  const w = cell * 1.38;
  const h = cell * 0.72;

  ctx.fillStyle = 'rgba(15,23,42,0.16)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 1, -h / 2 + 1.5, w, h, 2.5);
  ctx.fill();

  if (t.kind === 'AGV') {
    ctx.fillStyle = '#3730A3';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-w / 2 + 1, -h / 2 + 1, 2.5, 2.5);
    ctx.fillRect(w / 2 - 3.5, -h / 2 + 1, 2.5, 2.5);
    ctx.fillRect(-w / 2 + 1, h / 2 - 3.5, 2.5, 2.5);
    ctx.fillRect(w / 2 - 3.5, h / 2 - 3.5, 2.5, 2.5);
    ctx.fillStyle = '#E0E7FF';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 2, 0);
    ctx.lineTo(w / 2 - 6, -3);
    ctx.lineTo(w / 2 - 6, 3);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2 + 1, w * 0.72, h - 2, 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(w * 0.18, -h / 2, w * 0.34, h, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(w * 0.34, -h / 2 + 1.5, w * 0.12, h - 3);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(w * 0.28, 0, Math.max(1.5, cell * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }

  if (t.carrying) {
    drawCorrugatedBox(
      ctx,
      -w / 2 + 1.5,
      -h / 2 + 1.2,
      w * 0.68,
      h - 2.4,
      containerColor(t.carrying)
    );
  }

  // Visual sync indicator when politely waiting for STS, RTG/RMG, or Rail RMG crane
  if (
    (t.state === 'WAITING_CRANE' ||
      t.state === 'WAITING_YARD_CRANE' ||
      t.state === 'WAITING_RAIL_CRANE') &&
    (t.dwellTimerSec ?? 0) <= 0
  ) {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(w * 0.28, -h * 0.32, Math.max(1.8, cell * 0.12), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (isSelected) {
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w / 2 - 2.5, -h / 2 - 2.5, w + 5, h + 5);
  }
  ctx.restore();

  // Subtle horizontal load/unload progress bar while tractor is dwelling
  if ((t.dwellTimerSec ?? 0) > 0 && (t.dwellTotalSec ?? 0) > 0) {
    const pct = Math.max(
      0,
      Math.min(1, 1 - (t.dwellTimerSec ?? 0) / (t.dwellTotalSec ?? 1))
    );
    const bw = cell * 1.4;
    const bx = px(t.x) - bw / 2;
    const by = py(t.y) - cell * 0.68;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(bx, by, bw, 3);
    ctx.fillStyle = '#059669';
    ctx.fillRect(bx, by, bw * pct, 3);
  }
}

function drawDrayageTruck(
  ctx: CanvasRenderingContext2D,
  tr: DrayageTruck,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number
) {
  ctx.save();
  ctx.translate(px(tr.x), py(tr.y));
  ctx.rotate(tr.renderHeadingRad ?? tr.headingRad);

  const w = cell * 2.15;
  const h = cell * 0.88;

  ctx.fillStyle = tr.customsBlocked ? '#FFE4E6' : '#475569';
  ctx.strokeStyle = tr.customsBlocked ? '#E11D48' : '#1E293B';
  ctx.lineWidth = tr.customsBlocked ? 1.8 : 0.9;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w * 0.72, h, 2);
  ctx.fill();
  ctx.stroke();

  if (tr.container) {
    drawCorrugatedBox(
      ctx,
      -w / 2 + 1.5,
      -h / 2 + 1.5,
      w * 0.66,
      h - 3,
      containerColor(tr.container)
    );
  }

  ctx.fillStyle = tr.customsBlocked ? '#E11D48' : '#0F172A';
  ctx.beginPath();
  ctx.roundRect(w * 0.25, -h / 2 + 0.5, w * 0.27, h - 1, 2.5);
  ctx.fill();
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(w * 0.39, -h / 2 + 2, w * 0.09, h - 4);

  ctx.restore();
}

function drawRailTrain(
  ctx: CanvasRenderingContext2D,
  tr: RailTrain,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number
) {
  const tw = cell * 11.4;
  const th = cell * 1.15;
  const x0 = px(tr.x) - tw / 2;
  const y0 = py(tr.y) - th / 2;

  const carCount = 4;
  const locoW = cell * 2.1;
  const carsArea = tw - locoW - 6;
  const carW = carsArea / carCount - 3;

  for (let i = 0; i < carCount; i++) {
    const cx = x0 + i * (carW + 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx, y0 + 2, carW, th - 4);
    const fillRatio = tr.loadedTeu / Math.max(1, tr.capacityTeu);
    if (i / carCount < fillRatio) {
      drawCorrugatedBox(
        ctx,
        cx + 2,
        y0 + 3,
        carW - 4,
        th - 6,
        i % 2 === 0 ? '#0284C7' : '#0D9488'
      );
    }
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx + carW, y0 + th / 2 - 1.5, 3, 3);
  }

  const lx = x0 + carsArea + 3;
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(lx, y0, locoW, th, 3);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(lx + 2, y0 + th / 2 - 2, locoW - 6, 4);
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(lx + locoW - cell * 0.5, y0 + 2, cell * 0.35, th - 4);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.max(7, cell * 0.34)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `${tr.loadedTeu}/${tr.capacityTeu} TEU`,
    x0 + carsArea / 2,
    y0 - 3
  );
  ctx.textAlign = 'left';
}

function drawLandsideCrane(
  ctx: CanvasRenderingContext2D,
  lc: LandsideCrane,
  px: (x: number) => number,
  py: (y: number) => number,
  cell: number
) {
  const cx = px(lc.x);
  if (lc.kind === 'RAIL_RMG') {
    const topY = py(RAIL_TRACK_Y - 1.5);
    const botY = py(RAIL_TRACK_Y + 0.72);
    const halfSpan = Math.max(5.5, cell * 0.42);
    const color = lc.state === 'LOADING' ? '#059669' : '#4F46E5';

    // Steel H-frame gantry legs spanning the rail apron and intermodal track
    ctx.strokeStyle = color;
    ctx.lineWidth = lc.state === 'IDLE' ? 1.8 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan * 0.7, topY);
    ctx.lineTo(cx - halfSpan * 0.7, botY);
    ctx.moveTo(cx + halfSpan * 0.7, topY);
    ctx.lineTo(cx + halfSpan * 0.7, botY);
    ctx.stroke();

    // Rail bogies
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx - halfSpan, topY - 2, halfSpan * 2, 4);
    ctx.fillRect(cx - halfSpan, botY - 2, halfSpan * 2, 4);

    // Moving spreader trolley & lifted corrugated container
    const ty = py(lc.trolleyY);
    ctx.fillStyle = color;
    ctx.fillRect(cx - halfSpan * 0.9, ty - 4, halfSpan * 1.8, 8);
    if (lc.activeContainer) {
      drawCorrugatedBox(
        ctx,
        cx - cell * 0.65,
        ty - cell * 0.3,
        cell * 1.3,
        cell * 0.6,
        containerColor(lc.activeContainer)
      );
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(cx - cell * 0.67, ty - cell * 0.32, cell * 1.34, cell * 0.64);
    }

    ctx.fillStyle = '#312E81';
    ctx.font = `700 ${Math.max(6, cell * 0.27)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(lc.label, cx, botY + Math.max(7, cell * 0.32));
    ctx.textAlign = 'left';
    return;
  }

  // REACH_STACKER: wheeled industrial chassis + extending telescopic boom over gate trailers
  const by = py(lc.y);
  const ty = py(lc.trolleyY);
  const bodyW = cell * 1.3;
  const bodyH = cell * 0.75;

  // Heavy rubber tires
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(cx - bodyW * 0.44, by - bodyH * 0.56, cell * 0.34, cell * 0.18);
  ctx.fillRect(cx + bodyW * 0.1, by - bodyH * 0.56, cell * 0.34, cell * 0.18);
  ctx.fillRect(cx - bodyW * 0.44, by + bodyH * 0.38, cell * 0.34, cell * 0.18);
  ctx.fillRect(cx + bodyW * 0.1, by + bodyH * 0.38, cell * 0.34, cell * 0.18);

  // Body & counterweight
  ctx.fillStyle = '#EA580C';
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - bodyW / 2, by - bodyH / 2, bodyW, bodyH, 2.5);
  ctx.fill();
  ctx.stroke();

  // Yellow rear counterweight stripe & cab glass
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(cx - bodyW * 0.44, by - bodyH * 0.4, bodyW * 0.88, cell * 0.14);
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(cx - cell * 0.18, by + cell * 0.04, cell * 0.36, cell * 0.22);

  // Extending telescopic steel boom toward trailer
  const boomEndY = ty;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(2.2, cell * 0.2);
  ctx.beginPath();
  ctx.moveTo(cx, by - cell * 0.08);
  ctx.lineTo(cx, boomEndY);
  ctx.stroke();

  // Spreader head bar
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(cx - cell * 0.45, boomEndY - 2, cell * 0.9, 4);

  // Live carried container on spreader
  if (lc.activeContainer) {
    drawCorrugatedBox(
      ctx,
      cx - cell * 0.42,
      boomEndY - cell * 0.55,
      cell * 0.84,
      cell * 1.1,
      containerColor(lc.activeContainer)
    );
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(
      cx - cell * 0.44,
      boomEndY - cell * 0.57,
      cell * 0.88,
      cell * 1.14
    );
  }

  ctx.fillStyle = '#9A3412';
  ctx.font = `700 ${Math.max(5.8, cell * 0.26)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(lc.label, cx, by - bodyH * 0.68);
  ctx.textAlign = 'left';
}

interface ActionHitBox {
  kind: PortManualActionKind;
  targetId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PortCanvas = memo(function PortCanvas({
  simRef,
  overlays,
  selectedEntity,
  onSelectEntity,
  onExecuteManualAction,
  safeInsets = DEFAULT_INSETS,
  locatePing = null,
  resetViewSignal = 0,
  isPlaying = true,
  maxDpr = 1.5,
}: PortCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticKeyRef = useRef<string>('');
  const stacksCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stacksKeyRef = useRef<string>('');
  const lastRenderedTickRef = useRef<number>(-1);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const pillWidthCacheRef = useRef<Map<string, number>>(new Map());
  const blockMapCacheRef = useRef<{
    source: YardBlock[] | null;
    map: Record<string, YardBlock>;
  }>({ source: null, map: {} });
  const actionBoxesRef = useRef<ActionHitBox[]>([]);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const lastHoverLabelRef = useRef<string | null>(null);
  const dirtyRef = useRef(true);

  const transformRef = useRef({
    scale: 1,
    panX: 0,
    panY: 0,
    originX: 0,
    originY: 0,
    cellSize: 16,
  });
  const targetInsetsRef = useRef<PortSafeInsets>({ ...safeInsets });
  const currInsetsRef = useRef<PortSafeInsets>({ ...safeInsets });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const [zoomDisplay, setZoomDisplay] = useState(1);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(true);

  const overlaysRef = useRef(overlays);
  const selectedRef = useRef(selectedEntity);
  const pingRef = useRef(locatePing);
  const isPlayingRef = useRef(isPlaying);
  const maxDprRef = useRef(maxDpr);

  overlaysRef.current = overlays;
  selectedRef.current = selectedEntity;
  targetInsetsRef.current = safeInsets;
  pingRef.current = locatePing;
  isPlayingRef.current = isPlaying;
  maxDprRef.current = maxDpr;
  dirtyRef.current = true;

  // Observe container size without forcing layout in rAF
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

  useEffect(() => {
    const onVis = () => {
      if (!document.hidden) dirtyRef.current = true;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const resetView = useCallback(() => {
    transformRef.current.scale = 1;
    transformRef.current.panX = 0;
    transformRef.current.panY = 0;
    dirtyRef.current = true;
    setZoomDisplay(1);
  }, []);

  useEffect(() => {
    if (resetViewSignal > 0) resetView();
  }, [resetViewSignal, resetView]);

  const adjustZoom = useCallback((delta: number) => {
    const next = Math.max(
      0.85,
      Math.min(2.4, transformRef.current.scale + delta)
    );
    transformRef.current.scale = next;
    dirtyRef.current = true;
    setZoomDisplay(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;

    const render = () => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) return;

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

      const ping = pingRef.current;
      const hasActivePing = Boolean(
        ping && performance.now() - ping.triggeredAt < 2600
      );

      const state = simRef.current;

      if (
        (!isPlayingRef.current || state.tick === lastRenderedTickRef.current) &&
        !dirtyRef.current &&
        !insetsLerping &&
        !hasActivePing
      ) {
        return;
      }
      dirtyRef.current = false;

      const cw = Math.max(320, Math.floor(sizeRef.current.width));
      const ch = Math.max(240, Math.floor(sizeRef.current.height));
      if (sizeRef.current.width <= 0 || sizeRef.current.height <= 0) return;

      const ov = overlaysRef.current;
      const sel = selectedRef.current;
      const dpr = Math.min(maxDprRef.current, window.devicePixelRatio || 1);
      const targetW = Math.round(cw * dpr);
      const targetH = Math.round(ch * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const availW = Math.max(200, cw - curr.left - curr.right);
      const availH = Math.max(160, ch - curr.top - curr.bottom);
      const baseCell = Math.min(availW / state.width, availH / state.height);
      const scale = transformRef.current.scale;
      const cell = baseCell * scale;
      const gridPxW = state.width * cell;
      const gridPxH = state.height * cell;

      const maxPanX = Math.max(80, gridPxW * 0.4);
      const maxPanY = Math.max(80, gridPxH * 0.4);
      transformRef.current.panX = Math.max(
        -maxPanX,
        Math.min(maxPanX, transformRef.current.panX)
      );
      transformRef.current.panY = Math.max(
        -maxPanY,
        Math.min(maxPanY, transformRef.current.panY)
      );

      const originX =
        curr.left + (availW - gridPxW) / 2 + transformRef.current.panX;
      const originY =
        curr.top + (availH - gridPxH) / 2 + transformRef.current.panY;

      transformRef.current.originX = originX;
      transformRef.current.originY = originY;
      transformRef.current.cellSize = cell;

      const px = (x: number) => originX + x * cell;
      const py = (y: number) => originY + y * cell;

      // Offscreen static blueprint cache
      const staticKey = `${state.layoutId}|${cw}|${ch}|${dpr.toFixed(2)}|${cell.toFixed(2)}|${originX.toFixed(1)}|${originY.toFixed(1)}|${state.hasRail ? 1 : 0}`;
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

          sctx.fillStyle = '#F1F5F9';
          sctx.fillRect(0, 0, cw, ch);

          // Outer shadow
          sctx.fillStyle = 'rgba(15,23,42,0.08)';
          sctx.beginPath();
          sctx.roundRect(originX - 2, originY + 2, gridPxW + 4, gridPxH + 4, 10);
          sctx.fill();

          sctx.save();
          sctx.beginPath();
          sctx.roundRect(originX, originY, gridPxW, gridPxH, 10);
          sctx.clip();

          // Two-lane shipping channel background
          sctx.fillStyle = '#BAE6FD';
          sctx.fillRect(originX, originY, gridPxW, 3.1 * cell);
          sctx.fillStyle = '#E0F2FE';
          sctx.fillRect(originX, py(3.1), gridPxW, (QUAY_WATER_END_Y - 3.1) * cell);

          sctx.strokeStyle = 'rgba(3, 105, 161, 0.45)';
          sctx.setLineDash([8, 6]);
          sctx.lineWidth = 1.2;
          sctx.beginPath();
          sctx.moveTo(originX, py(3.1));
          sctx.lineTo(originX + gridPxW, py(3.1));
          sctx.stroke();
          sctx.setLineDash([]);

          sctx.fillStyle = '#0369A1';
          sctx.font = `700 ${Math.max(7.5, cell * 0.36)}px "JetBrains Mono", monospace`;
          sctx.fillText('OUTER FAIRWAY · ONE-WAY EAST ▸', px(0.8), py(FAIRWAY_Y - 1.05));

          for (const berth of state.berths) {
            sctx.strokeStyle = 'rgba(3, 105, 161, 0.35)';
            sctx.lineWidth = 1.3;
            sctx.strokeRect(
              px(berth.xStart),
              py(3.35),
              (berth.xEnd - berth.xStart) * cell,
              (QUAY_WATER_END_Y - 3.45) * cell
            );
            sctx.fillStyle = '#0C4A6E';
            sctx.font = `700 ${Math.max(7.5, cell * 0.35)}px "JetBrains Mono", monospace`;
            sctx.fillText(berth.label.toUpperCase(), px(berth.xStart + 0.35), py(3.92));
          }

          // Quay wall & bollards
          sctx.fillStyle = '#CBD5E1';
          sctx.fillRect(
            originX,
            py(QUAY_WATER_END_Y),
            gridPxW,
            (QUAY_WALL_Y - QUAY_WATER_END_Y + 0.55) * cell
          );
          for (let bx = 2; bx < state.width - 1; bx += 4) {
            sctx.fillStyle = '#334155';
            sctx.beginPath();
            sctx.arc(px(bx), py(QUAY_WATER_END_Y + 0.16), Math.max(2, cell * 0.13), 0, Math.PI * 2);
            sctx.fill();
          }
          // STS Rails
          sctx.strokeStyle = '#64748B';
          sctx.lineWidth = 1.2;
          sctx.beginPath();
          sctx.moveTo(originX, py(QUAY_WALL_Y - 0.18));
          sctx.lineTo(originX + gridPxW, py(QUAY_WALL_Y - 0.18));
          sctx.moveTo(originX, py(QUAY_WALL_Y + 0.18));
          sctx.lineTo(originX + gridPxW, py(QUAY_WALL_Y + 0.18));
          sctx.stroke();

          // Yard floor & expanded multi-lane digital-twin roads
          sctx.fillStyle = '#F8FAFC';
          sctx.fillRect(originX, py(QUAY_WALL_Y + 0.55), gridPxW, (state.height - QUAY_WALL_Y) * cell);

          // Widened 4-lane Quay Apron Highway + Crane Loading Bay (y: 8.8 .. 14.3)
          sctx.fillStyle = '#E2E8F0';
          sctx.fillRect(originX, py(8.8), gridPxW, 5.5 * cell);
          // Dedicated shaded Crane Loading Bay under STS booms
          sctx.fillStyle = '#D6DEE8';
          sctx.fillRect(originX, py(CRANE_LOAD_Y - 0.65), gridPxW, 1.3 * cell);
          // Upper Yard Access lane strip
          sctx.fillStyle = '#E2E8F0';
          sctx.fillRect(originX, py(14.4), gridPxW, 1.8 * cell);
          // Central Boulevard + distanced Tractor Staging Bay + Lower Yard Access
          sctx.fillRect(originX, py(19.75), gridPxW, 2.95 * cell);
          // Dedicated Tractor Staging Bay painted band
          sctx.fillStyle = '#DBE4EE';
          sctx.fillRect(originX, py(TRACTOR_STANDBY_Y - 0.45), gridPxW, 0.9 * cell);
          // 2-Lane Rail Apron
          sctx.fillStyle = '#E2E8F0';
          sctx.fillRect(originX, py(26.3), gridPxW, 1.65 * cell);

          // Wide multi-lane vertical perimeter ring roads & interior cross-avenues
          for (const ax of state.verticalAvenues) {
            sctx.fillRect(
              px(ax - 1.5),
              py(9.0),
              3.0 * cell,
              (RAIL_TRACK_Y - 0.9 - 9.0) * cell
            );
          }

          // Solid curb divider between Crane Loading Bay and 4-Lane Quay Apron Highway
          sctx.strokeStyle = '#94A3B8';
          sctx.lineWidth = 1;
          sctx.beginPath();
          sctx.moveTo(originX, py(10.4));
          sctx.lineTo(originX + gridPxW, py(10.4));
          sctx.stroke();

          // Double amber centerline separating 2 Westbound & 2 Eastbound apron lanes
          sctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
          sctx.lineWidth = 1;
          sctx.beginPath();
          sctx.moveTo(originX, py(ITV_APRON_Y - 0.08));
          sctx.lineTo(originX + gridPxW, py(ITV_APRON_Y - 0.08));
          sctx.moveTo(originX, py(ITV_APRON_Y + 0.08));
          sctx.lineTo(originX + gridPxW, py(ITV_APRON_Y + 0.08));
          sctx.stroke();

          // Dashed intra-direction & corridor lane dividers
          sctx.strokeStyle = '#94A3B8';
          sctx.setLineDash([6, 6]);
          sctx.lineWidth = 0.9;
          sctx.beginPath();
          // 4-lane apron dividers (between fast & local lanes)
          sctx.moveTo(originX, py(11.4));
          sctx.lineTo(originX + gridPxW, py(11.4));
          sctx.moveTo(originX, py(13.4));
          sctx.lineTo(originX + gridPxW, py(13.4));
          // Upper & lower yard access centerlines
          sctx.moveTo(originX, py(15.3));
          sctx.lineTo(originX + gridPxW, py(15.3));
          sctx.moveTo(originX, py(21.85));
          sctx.lineTo(originX + gridPxW, py(21.85));
          // Rail apron divider
          sctx.moveTo(originX, py(27.15));
          sctx.lineTo(originX + gridPxW, py(27.15));
          // Vertical avenue centerlines & inner/outer lane stripes
          for (const ax of state.verticalAvenues) {
            sctx.moveTo(px(ax), py(10.4));
            sctx.lineTo(px(ax), py(RAIL_TRACK_Y - 0.95));
          }
          sctx.stroke();

          // Staging bay painted top/bottom border
          sctx.strokeStyle = '#64748B';
          sctx.setLineDash([4, 4]);
          sctx.beginPath();
          sctx.moveTo(originX + 4.1 * cell, py(TRACTOR_STANDBY_Y - 0.45));
          sctx.lineTo(originX + gridPxW - 4.1 * cell, py(TRACTOR_STANDBY_Y - 0.45));
          sctx.moveTo(originX + 4.1 * cell, py(TRACTOR_STANDBY_Y + 0.45));
          sctx.lineTo(originX + gridPxW - 4.1 * cell, py(TRACTOR_STANDBY_Y + 0.45));
          sctx.stroke();
          sctx.setLineDash([]);

          sctx.fillStyle = '#475569';
          sctx.font = `700 ${Math.max(6.8, cell * 0.31)}px "JetBrains Mono", monospace`;
          sctx.fillText('CRANE LOADING BAY · WAIT FOR SPREADER', px(4.1), py(CRANE_LOAD_Y - 0.72));
          sctx.fillText('4-LANE QUAY APRON (◀ W EXPRESS/LOCAL · E LOCAL/EXPRESS ▶)', px(4.1), py(10.8));
          sctx.fillStyle = '#334155';
          sctx.fillText('TRACTOR STAGING BAY', px(4.2), py(YARD_CENTER_LANE_Y + 0.1));

          // Yard block frames (normal state)
          for (const blk of state.yardBlocks) {
            const bg =
              blk.kind === 'REEFER'
                ? '#ECFEFF'
                : blk.kind === 'HAZMAT'
                  ? '#FFFBEB'
                  : blk.kind === 'EXPORT'
                    ? '#ECFDF5'
                    : blk.kind === 'RAIL_BUFFER'
                      ? '#F1F5F9'
                      : '#EFF6FF';
            const border =
              blk.kind === 'REEFER'
                ? '#67E8F9'
                : blk.kind === 'HAZMAT'
                  ? '#FCD34D'
                  : blk.kind === 'EXPORT'
                    ? '#6EE7B7'
                    : blk.kind === 'RAIL_BUFFER'
                      ? '#CBD5E1'
                      : '#93C5FD';
            sctx.fillStyle = bg;
            sctx.strokeStyle = border;
            sctx.lineWidth = 1.1;
            sctx.beginPath();
            sctx.roundRect(
              px(blk.xStart - 0.25),
              py(blk.yStart - 0.52),
              (blk.xEnd - blk.xStart + 0.5) * cell,
              (blk.yEnd - blk.yStart + 1.05) * cell,
              6
            );
            sctx.fill();
            sctx.stroke();

            if (!blk.hasReeferPower) {
              sctx.fillStyle = '#334155';
              sctx.font = `700 ${Math.max(7, cell * 0.34)}px "JetBrains Mono", monospace`;
              sctx.fillText(blk.label.toUpperCase(), px(blk.xStart + 0.1), py(blk.yStart - 0.1));
            }
          }

          // Rail spur & ties
          sctx.fillStyle = state.hasRail ? '#CBD5E1' : '#EEF2F6';
          sctx.fillRect(originX, py(RAIL_TRACK_Y - 0.85), gridPxW, 1.7 * cell);
          if (state.hasRail) {
            sctx.strokeStyle = '#475569';
            sctx.lineWidth = 1.4;
            sctx.beginPath();
            sctx.moveTo(originX, py(RAIL_TRACK_Y - 0.28));
            sctx.lineTo(originX + gridPxW, py(RAIL_TRACK_Y - 0.28));
            sctx.moveTo(originX, py(RAIL_TRACK_Y + 0.28));
            sctx.lineTo(originX + gridPxW, py(RAIL_TRACK_Y + 0.28));
            sctx.stroke();

            sctx.strokeStyle = 'rgba(71,85,105,0.4)';
            sctx.lineWidth = 1;
            for (let rx = 0.5; rx < state.width; rx += 1.0) {
              sctx.beginPath();
              sctx.moveTo(px(rx), py(RAIL_TRACK_Y - 0.42));
              sctx.lineTo(px(rx), py(RAIL_TRACK_Y + 0.42));
              sctx.stroke();
            }

            sctx.fillStyle = '#334155';
            sctx.font = `700 ${Math.max(7, cell * 0.34)}px "JetBrains Mono", monospace`;
            sctx.fillText('INTERMODAL RAIL SPUR', px(1.0), py(RAIL_TRACK_Y - 0.52));
          } else {
            sctx.fillStyle = '#94A3B8';
            sctx.font = `600 ${Math.max(6.8, cell * 0.32)}px "JetBrains Mono", monospace`;
            sctx.fillText(
              'LANDSIDE BUFFER APRON (RAIL ACTIVE IN INTERMODAL & AUTOMATED RMG LAYOUTS)',
              px(1.0),
              py(RAIL_TRACK_Y + 0.1)
            );
          }

          // Landside transfer apron, highway & gate driveways
          sctx.fillStyle = '#E2E8F0';
          sctx.fillRect(originX, py(TRUCK_TRANSFER_Y - 0.75), gridPxW, (state.height - (TRUCK_TRANSFER_Y - 0.75)) * cell);
          sctx.fillStyle = '#CBD5E1';
          sctx.fillRect(originX, py(HIGHWAY_Y - 0.85), gridPxW, 1.8 * cell);

          sctx.strokeStyle = '#F8FAFC';
          sctx.setLineDash([8, 8]);
          sctx.lineWidth = 1.2;
          sctx.beginPath();
          sctx.moveTo(originX, py(HIGHWAY_Y));
          sctx.lineTo(originX + gridPxW, py(HIGHWAY_Y));
          sctx.stroke();
          sctx.setLineDash([]);

          for (const lane of state.gateLanes) {
            sctx.fillStyle = '#CBD5E1';
            sctx.fillRect(px(lane.x - 0.75), py(TRUCK_TRANSFER_Y - 0.5), cell * 1.5, (HIGHWAY_Y - TRUCK_TRANSFER_Y + 0.5) * cell);
          }

          sctx.restore();

          sctx.strokeStyle = '#CBD5E1';
          sctx.lineWidth = 1;
          sctx.beginPath();
          sctx.roundRect(originX, originY, gridPxW, gridPxH, 10);
          sctx.stroke();

          sctx.restore();
          staticKeyRef.current = staticKey;
        }
      }

      // Build cached block lookup map when yardBlocks reference changes
      if (blockMapCacheRef.current.source !== state.yardBlocks) {
        const map: Record<string, YardBlock> = {};
        for (const b of state.yardBlocks) map[b.id] = b;
        blockMapCacheRef.current = { source: state.yardBlocks, map };
      }
      const blockById = blockMapCacheRef.current.map;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Blit static terminal blueprint in one drawImage call
      ctx.drawImage(staticCanvas, 0, 0, cw, ch);

      ctx.save();
      ctx.beginPath();
      ctx.rect(originX, originY, gridPxW, gridPxH);
      ctx.clip();

      // Dynamic water waves
      const waveOffset = (state.simSeconds * 10) % 24;
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.lineWidth = 1;
      for (let wy = 1.0; wy < QUAY_WATER_END_Y; wy += 1.7) {
        ctx.beginPath();
        ctx.setLineDash([cell * 0.85, cell * 0.75]);
        ctx.lineDashOffset = -waveOffset;
        ctx.moveTo(originX, py(wy));
        ctx.lineTo(originX + gridPxW, py(wy));
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Offscreen cached yard stacks + reefer block status overlay
      const stacksKey = `${state.layoutId}|${cw}x${ch}|${dpr}|${originX.toFixed(1)}|${originY.toFixed(1)}|${cell.toFixed(2)}|${ov.stackHeatmap}|${ov.rehandleRisk}|${ov.reeferCustoms}|${sel?.kind === 'STACK' ? sel.id : ''}|${state.grossMoves}|${state.totalRehandles}|${state.groomingsUsed}|${state.isYardGroomed}|${state.trucksServed}|${state.chaos.reeferPowerOutage}|${state.chaos.customsEdiOutage}`;
      let stacksCanvas = stacksCanvasRef.current;
      if (!stacksCanvas) {
        stacksCanvas = document.createElement('canvas');
        stacksCanvasRef.current = stacksCanvas;
      }
      if (stacksKeyRef.current !== stacksKey) {
        if (stacksCanvas.width !== targetW || stacksCanvas.height !== targetH) {
          stacksCanvas.width = targetW;
          stacksCanvas.height = targetH;
        }
        const yctx = stacksCanvas.getContext('2d');
        if (yctx) {
          yctx.setTransform(1, 0, 0, 1, 0, 0);
          yctx.clearRect(0, 0, targetW, targetH);
          yctx.save();
          yctx.scale(dpr, dpr);

          // Reefer block status overlay & label
          const blkFont = `700 ${Math.max(7, cell * 0.34)}px "JetBrains Mono", monospace`;
          yctx.font = blkFont;
          for (const blk of state.yardBlocks) {
            if (!blk.hasReeferPower) continue;
            const isTrip = state.chaos.reeferPowerOutage;
            if (isTrip) {
              yctx.fillStyle = '#FFE4E6';
              yctx.strokeStyle = '#E11D48';
              yctx.lineWidth = 2;
              yctx.beginPath();
              yctx.roundRect(
                px(blk.xStart - 0.25),
                py(blk.yStart - 0.52),
                (blk.xEnd - blk.xStart + 0.5) * cell,
                (blk.yEnd - blk.yStart + 1.05) * cell,
                6
              );
              yctx.fill();
              yctx.stroke();
            }
            yctx.fillStyle = isTrip ? '#BE123C' : '#334155';
            yctx.fillText(
              `${blk.label.toUpperCase()}${isTrip ? ' · PWR OFF' : ' · PWR ON'}`,
              px(blk.xStart + 0.1),
              py(blk.yStart - 0.1)
            );
          }

          // Set text alignment & font once outside the stack loop
          const stackFont = `700 ${Math.max(6.8, cell * 0.34)}px "JetBrains Mono", monospace`;
          yctx.font = stackFont;
          yctx.textAlign = 'center';
          yctx.textBaseline = 'middle';

          for (const stack of state.yardStackList) {
            const w = cell * 1.55;
            const h = cell * 0.88;
            const sx = px(stack.x) - w / 2;
            const sy = py(stack.y) - h / 2;
            const isSelected = sel?.kind === 'STACK' && sel.id === stack.id;

            if (ov.stackHeatmap && stack.tiers.length > 0) {
              const ratio = stack.tiers.length / stack.maxTiers;
              yctx.fillStyle =
                ratio >= 0.8
                  ? 'rgba(225, 29, 72, 0.24)'
                  : ratio >= 0.5
                    ? 'rgba(245, 158, 11, 0.22)'
                    : 'rgba(16, 185, 129, 0.2)';
              yctx.fillRect(sx - 2, sy - 2, w + 4, h + 4);
            }

            if (stack.tiers.length === 0) {
              yctx.strokeStyle = 'rgba(148,163,184,0.45)';
              yctx.setLineDash([2, 2]);
              yctx.lineWidth = 0.8;
              yctx.strokeRect(sx, sy, w, h);
              yctx.setLineDash([]);
            } else {
              const lift = Math.min(stack.tiers.length * 1.5, 7);
              yctx.fillStyle = 'rgba(15,23,42,0.16)';
              yctx.beginPath();
              yctx.roundRect(sx + 1, sy + 2, w, h, 2.5);
              yctx.fill();

              const topC = stack.tiers[stack.tiers.length - 1];
              drawCorrugatedBox(yctx, sx, sy - lift * 0.35, w, h, containerColor(topC));

              if (isSelected) {
                yctx.strokeStyle = '#1D4ED8';
                yctx.lineWidth = 2.2;
                yctx.strokeRect(sx - 2, sy - lift * 0.35 - 2, w + 4, h + 4);
              } else if (ov.rehandleRisk && stack.hasRehandleRisk) {
                yctx.strokeStyle = '#E11D48';
                yctx.lineWidth = 1.9;
                yctx.strokeRect(sx - 1.5, sy - lift * 0.35 - 1.5, w + 3, h + 3);
              }

              yctx.fillStyle = '#FFFFFF';
              const badge =
                topC.cargoType === 'REEFER'
                  ? `*T${stack.tiers.length}`
                  : topC.cargoType === 'HAZMAT'
                    ? `!T${stack.tiers.length}`
                    : `T${stack.tiers.length}`;
              yctx.fillText(badge, sx + w / 2, sy - lift * 0.35 + h / 2 + 0.5);

              if (ov.reeferCustoms && stack.tiers.some((c) => c.customsStatus === 'PENDING')) {
                yctx.fillStyle = '#F59E0B';
                yctx.beginPath();
                yctx.arc(sx + w - 2, sy - lift * 0.35 + 2, Math.max(2.4, cell * 0.14), 0, Math.PI * 2);
                yctx.fill();
              }
            }
          }

          yctx.textAlign = 'left';
          yctx.textBaseline = 'alphabetic';
          yctx.restore();
        }
        stacksKeyRef.current = stacksKey;
      }
      ctx.drawImage(stacksCanvas, 0, 0, cw, ch);

      // Dynamic RTG / RMG Yard Cranes
      for (const yc of state.yardCranes) {
        const blk = blockById[yc.blockId];
        if (blk) drawYardCrane(ctx, yc, blk, px, py, cell);
      }

      // Dynamic Intermodal Rail Train
      if (state.hasRail && state.railTrain) {
        drawRailTrain(ctx, state.railTrain, px, py, cell);
      }

      // Dynamic OCR Gate Booths (status lamps, font set once outside loop)
      ctx.font = `700 ${Math.max(6.8, cell * 0.32)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      for (const lane of state.gateLanes) {
        ctx.fillStyle = lane.activeTruckId ? '#DBEAFE' : '#FFFFFF';
        ctx.strokeStyle = lane.activeTruckId ? '#2563EB' : '#64748B';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(px(lane.x - 1.45), py(GATE_LANE_Y - 0.58), cell * 2.9, cell * 1.15, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = lane.activeTruckId ? '#10B981' : '#94A3B8';
        ctx.beginPath();
        ctx.arc(px(lane.x - 1.05), py(GATE_LANE_Y), Math.max(2, cell * 0.14), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.fillText(lane.label, px(lane.x + 0.18), py(GATE_LANE_Y + 0.12));
      }
      ctx.textAlign = 'left';

      // Dynamic Customs EDI Hub
      const edi = state.ediHub;
      ctx.fillStyle = state.chaos.customsEdiOutage ? '#FFE4E6' : '#EEF2FF';
      ctx.strokeStyle = state.chaos.customsEdiOutage ? '#E11D48' : '#6366F1';
      ctx.lineWidth = state.chaos.customsEdiOutage ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.roundRect(px(edi.x), py(edi.y), edi.width * cell, edi.height * cell, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = state.chaos.customsEdiOutage ? '#BE123C' : '#3730A3';
      ctx.font = `700 ${Math.max(7, cell * 0.33)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(
        state.chaos.customsEdiOutage ? 'EDI OFFLINE' : 'CUSTOMS EDI HUB',
        px(edi.x + edi.width / 2),
        py(edi.y + edi.height / 2 + 0.12)
      );
      ctx.textAlign = 'left';

      // Vessels
      for (const v of state.vessels) {
        drawContainerShip(
          ctx,
          v,
          state.simSeconds,
          px,
          py,
          cell,
          originX,
          gridPxW,
          originY,
          sel?.kind === 'VESSEL' && sel.id === v.id,
          pillWidthCacheRef.current
        );
      }

      // STS Cranes
      for (const c of state.stsCranes) {
        drawStsCrane(ctx, c, px, py, cell, sel?.kind === 'CRANE' && sel.id === c.id);
      }

      // Tractors & Trails
      for (const t of state.tractors) {
        if (ov.itvTrails && t.trail.length > 1) {
          ctx.strokeStyle = t.kind === 'AGV' ? 'rgba(79,70,229,0.28)' : 'rgba(2,132,199,0.28)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          t.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(px(pt.x), py(pt.y));
            else ctx.lineTo(px(pt.x), py(pt.y));
          });
          ctx.stroke();
        }
        drawTractor(ctx, t, px, py, cell, sel?.kind === 'TRACTOR' && sel.id === t.id);
      }

      // Drayage Trucks
      for (const tr of state.trucks) {
        drawDrayageTruck(ctx, tr, px, py, cell);
      }

      // Landside Lifting Equipment: Intermodal Rail RMG + Gate Reach Stackers (drawn over trains/trucks)
      for (const lc of state.landsideCranes) {
        drawLandsideCrane(ctx, lc, px, py, cell);
      }

      // Locate Radar Ping
      if (ping && hasActivePing) {
        const age = (performance.now() - ping.triggeredAt) / 1000;
        const pulse = (age * 1.5) % 1;
        ctx.strokeStyle = ping.color;
        ctx.globalAlpha = Math.max(0, 1 - pulse);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px(ping.x), py(ping.y), cell * (0.8 + pulse * 3.0), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Floating Action / Status Prompts (cached text widths)
      const boxes: ActionHitBox[] = [];
      const promptFont = `700 ${Math.max(9, Math.min(11, cell * 0.44))}px "JetBrains Mono", monospace`;
      ctx.font = promptFont;
      for (const p of state.manualPrompts) {
        const bx = px(p.x);
        const by = py(p.y);
        const textW = getCachedTextWidth(ctx, pillWidthCacheRef.current, promptFont, p.badgeText);
        const pw = textW + 16;
        const ph = 20;
        const rx = Math.max(originX + 4, Math.min(originX + gridPxW - pw - 4, bx - pw / 2));
        const ry = Math.max(originY + 4, Math.min(originY + gridPxH - ph - 4, by - ph / 2));

        const bg =
          p.severity === 'rose'
            ? p.resolving
              ? '#FFF1F2'
              : '#E11D48'
            : p.severity === 'emerald'
              ? '#059669'
              : p.severity === 'sky'
                ? '#0284C7'
                : '#D97706';
        const fg = p.severity === 'rose' && p.resolving ? '#BE123C' : '#FFFFFF';

        ctx.fillStyle = p.statusOnly ? 'rgba(255,255,255,0.96)' : bg;
        ctx.strokeStyle = p.statusOnly ? '#94A3B8' : bg;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(rx, ry, pw, ph, 10);
        ctx.fill();
        ctx.stroke();

        if (p.resolving && typeof p.progressPct === 'number') {
          ctx.fillStyle = 'rgba(225, 29, 72, 0.2)';
          ctx.beginPath();
          ctx.roundRect(rx, ry, (pw * p.progressPct) / 100, ph, 10);
          ctx.fill();
        }

        ctx.fillStyle = p.statusOnly ? '#334155' : fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.badgeText, rx + pw / 2, ry + ph / 2 + 0.5);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        if (!p.statusOnly && !p.resolving) {
          boxes.push({ kind: p.kind, targetId: p.targetId, x: rx, y: ry, w: pw, h: ph });
        }
      }
      actionBoxesRef.current = boxes;
      lastRenderedTickRef.current = state.tick;

      ctx.restore();
      ctx.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [simRef]);

  const hitTest = useCallback(
    (lx: number, ly: number) => {
      for (const b of actionBoxesRef.current) {
        if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
          return { kind: 'ACTION' as const, action: b.kind, targetId: b.targetId };
        }
      }

      const { originX, originY, cellSize } = transformRef.current;
      const gx = (lx - originX) / cellSize;
      const gy = (ly - originY) / cellSize;
      const state = simRef.current;

      for (const t of state.tractors) {
        if (Math.abs(gx - t.x) < 0.95 && Math.abs(gy - t.y) < 0.7) {
          return {
            kind: 'ENTITY' as const,
            entity: { kind: 'TRACTOR' as const, id: t.id },
            label: `${t.label} (${t.kind} · ${t.state})`,
          };
        }
      }

      let bestStack: YardStack | null = null;
      let bestDist = 1.05;
      for (const s of state.yardStackList) {
        const d = Math.hypot(gx - s.x, gy - s.y);
        if (d < bestDist) {
          bestDist = d;
          bestStack = s;
        }
      }
      if (bestStack) {
        return {
          kind: 'ENTITY' as const,
          entity: { kind: 'STACK' as const, id: bestStack.id },
          label: `${bestStack.code} · ${bestStack.tiers.length}/${bestStack.maxTiers} tiers`,
        };
      }

      for (const c of state.stsCranes) {
        if (Math.abs(gx - c.x) < 0.85 && gy >= 4.2 && gy <= CRANE_LOAD_Y + 0.6) {
          return {
            kind: 'ENTITY' as const,
            entity: { kind: 'CRANE' as const, id: c.id },
            label: `${c.label} (${c.state})`,
          };
        }
      }

      for (const v of state.vessels) {
        if (Math.abs(gx - v.x) < v.lengthCells / 2 && Math.abs(gy - v.y) < 1.3) {
          return {
            kind: 'ENTITY' as const,
            entity: { kind: 'VESSEL' as const, id: v.id },
            label: `${v.name} (${v.line} · ${v.phase})`,
          };
        }
      }
      return null;
    },
    [simRef]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: transformRef.current.panX,
      origPanY: transformRef.current.panY,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const lx = e.nativeEvent.offsetX;
    const ly = e.nativeEvent.offsetY;

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        dragRef.current.moved = true;
        transformRef.current.panX = dragRef.current.origPanX + dx;
        transformRef.current.panY = dragRef.current.origPanY + dy;
        dirtyRef.current = true;
      }
      if (lastHoverLabelRef.current !== null) {
        lastHoverLabelRef.current = null;
        setHoverLabel(null);
      }
      return;
    }

    const hit = hitTest(lx, ly);
    const nextLabel = hit && hit.kind === 'ENTITY' ? hit.label : null;
    if (nextLabel !== lastHoverLabelRef.current) {
      lastHoverLabelRef.current = nextLabel;
      setHoverLabel(nextLabel);
    }
    if (nextLabel && tooltipRef.current) {
      const tx = Math.min(lx + 12, Math.max(8, sizeRef.current.width - 210));
      const ty = Math.max(8, ly - 28);
      tooltipRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const moved = dragRef.current.moved;
    dragRef.current.active = false;
    if (moved) return;
    const hit = hitTest(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
    if (!hit) {
      onSelectEntity(null);
      dirtyRef.current = true;
      return;
    }
    if (hit.kind === 'ACTION' && onExecuteManualAction) {
      onExecuteManualAction(hit.action, hit.targetId);
      dirtyRef.current = true;
      return;
    }
    if (hit.kind === 'ENTITY') {
      onSelectEntity(hit.entity);
      dirtyRef.current = true;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          dragRef.current.active = false;
          if (lastHoverLabelRef.current !== null) {
            lastHoverLabelRef.current = null;
            setHoverLabel(null);
          }
        }}
        className="block h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Zero-re-render GPU-positioned hover tooltip */}
      <div
        ref={tooltipRef}
        className={`pointer-events-none absolute top-0 left-0 z-10 rounded-md border border-slate-200 bg-slate-900 px-2 py-1 font-mono text-[10px] font-medium text-white shadow-sm will-change-transform ${
          hoverLabel ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {hoverLabel}
      </div>

      {/* Zoom Controls (solid bg-white — no GPU backdrop-blur over live canvas) */}
      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-sm">
        <button
          type="button"
          onClick={() => adjustZoom(-0.2)}
          className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          title="Zoom out"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[38px] text-center font-mono text-[10px] font-semibold text-slate-700 tabular-nums">
          {Math.round(zoomDisplay * 100)}%
        </span>
        <button
          type="button"
          onClick={() => adjustZoom(0.2)}
          className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          title="Zoom in"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          className="rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          title="Reset camera view (R)"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Compact Collapsible Visual Legend */}
      <div className="absolute right-3 bottom-3 z-20">
        {legendOpen ? (
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] shadow-md">
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-600">
                Terminal Legend
              </span>
              <button
                type="button"
                onClick={() => setLegendOpen(false)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Hide legend"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-xs border-b-2 border-rose-600 bg-slate-900" />
                Ship
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-orange-600" />
                STS Crane
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                RTG / RMG
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" />
                Rail RMG
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-orange-600" />
                Reach Stkr
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-xs border border-slate-700 bg-white" />
                ITV Tractor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-700" />
                AGV (Auto)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-xs bg-slate-700" />
                Drayage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-sky-600" />
                Import
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" />
                Export
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-cyan-600" />
                * Reefer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
                ! Hazmat
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLegendOpen(true)}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Info className="h-3.5 w-3.5 text-cyan-600" />
            Legend
          </button>
        )}
      </div>
    </div>
  );
});
