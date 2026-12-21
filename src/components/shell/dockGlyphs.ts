import type { TabId } from '../../types';
import { SPEC } from './dockMotion';

interface DockPath {
  d: string;
  fill?: boolean;
  cutout?: boolean;
}

interface DockTab {
  id: TabId;
  label: string;
  outline: DockPath[];
  selected: DockPath[];
}

const fill = (d: string): DockPath => ({ d, fill: true });
const stroke = (d: string): DockPath => ({ d });
const rect = (x: number, y: number, w: number, h: number, r: number) =>
  'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) +
  'V' + (y + h - r) + 'Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) +
  'H' + (x + r) + 'Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z';

export const DOCK_TABS: DockTab[] = [
  {
    id: 'home',
    label: '홈',
    outline: [stroke('M-10 -1L0 -10L10 -1V10H3V3H-3V10H-10Z')],
    selected: [fill('M-11 -2L-1.3 -10.2Q0 -11.2 1.3 -10.2L11 -2Q12 -1 10.7 0H9V10H2.8V3H-2.8V10H-9V0H-10.7Q-12 -1 -11 -2Z')]
  },
  {
    id: 'pantry',
    label: '보관함',
    outline: [stroke(rect(-10, -9.5, 20, 4.8, 1.6)), stroke('M-8 -4V8Q-8 10 -6 10H6Q8 10 8 8V-4M-2.8 0H2.8')],
    selected: [
      fill(rect(-10, -9.5, 20, 4.5, 1.6)),
      { d: rect(-8, -3.2, 16, 12.5, 2) + rect(-3.3, -0.4, 6.6, 1.5, 0.7), fill: true, cutout: true }
    ]
  },
  {
    id: 'spending',
    label: '소비',
    outline: [0, 1, 2].map((i) => stroke(rect(-10 + i * 7.7, 3 - i * 5.8, 4.5, 7 + i * 5.8, 1.2))),
    selected: [0, 1, 2].map((i) => fill(rect(-10 + i * 7.7, 3 - i * 5.8, 4.5, 7 + i * 5.8, 1.2)))
  },
  {
    id: 'shopping',
    label: '장보기',
    outline: [
      stroke('M-12 -9H-9L-5.5 5H8L10 -4H-7.4M-5.5 8.5H8'),
      fill('M-2.45 11A1.55 1.55 0 1 1 -5.55 11A1.55 1.55 0 1 1 -2.45 11M8.55 11A1.55 1.55 0 1 1 5.45 11A1.55 1.55 0 1 1 8.55 11')
    ],
    selected: [
      fill('M-12 -9H-8L-5.5 -4H10L7.8 5H-5.8L-8 -7H-12Z'),
      stroke('M-5.5 8H8'),
      fill('M-2.45 11A1.55 1.55 0 1 1 -5.55 11A1.55 1.55 0 1 1 -2.45 11M8.55 11A1.55 1.55 0 1 1 5.45 11A1.55 1.55 0 1 1 8.55 11')
    ]
  }
];

export interface DockBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function tabCenter(bounds: DockBounds, index: number) {
  return bounds.x + SPEC.slotPad + (bounds.width - SPEC.slotPad * 2) / DOCK_TABS.length * (index + 0.5);
}

const glyphPaths = new Map<string, Path2D>();

function cachedPath(d: string) {
  let path = glyphPaths.get(d);
  if (!path) {
    path = new Path2D(d);
    glyphPaths.set(d, path);
  }
  return path;
}

export function paintDockGlyphs(
  ctx: CanvasRenderingContext2D,
  bounds: DockBounds,
  accent: boolean,
  shoppingCount: number,
  dark: boolean
) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  DOCK_TABS.forEach((tab, index) => {
    const filled = accent && tab.id === 'shopping';
    const color = accent ? (dark ? '#0A84FF' : '#007AFF') : (dark ? 'rgba(245, 245, 247, 0.88)' : 'rgba(28, 30, 36, 0.85)');
    const cx = tabCenter(bounds, index);
    const cy = bounds.y + 21.3;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    for (const shape of filled ? tab.selected : tab.outline) {
      const path = cachedPath(shape.d);
      if (shape.fill) ctx.fill(path, shape.cutout ? 'evenodd' : 'nonzero');
      else ctx.stroke(path);
    }
    ctx.restore();

    ctx.fillStyle = color;
    ctx.font = (accent ? '680' : '630') + ' 11.2px "Pretendard Variable", Pretendard, sans-serif';
    ctx.fillText(tab.label, cx, bounds.y + 45.7);

    if (tab.id === 'shopping' && shoppingCount > 0) {
      const label = shoppingCount > 99 ? '99+' : String(shoppingCount);
      const badgeWidth = label.length > 2 ? 25 : label.length > 1 ? 21 : 17;
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.roundRect(cx + 10, cy - 14, badgeWidth, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10px "Pretendard Variable", Pretendard, sans-serif';
      ctx.fillText(label, cx + 10 + badgeWidth / 2, cy - 5.8);
    }
  });
}
