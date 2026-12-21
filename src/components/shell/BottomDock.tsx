import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import type { TabId } from '../../types';
import { DOCK_TABS } from './dockGlyphs';
import { LiquidGlassDock } from './LiquidGlassDock';

interface BottomDockProps {
  activeTab: TabId;
  shoppingCount: number;
  darkMode: boolean;
  scrollRef: RefObject<HTMLElement | null>;
  onSelect: (tab: TabId) => void;
}

const DRAG_THRESHOLD = 4;

interface DockPointer {
  id: number;
  startX: number;
  startY: number;
  startIndex: number;
  tabWidth: number;
  left: number;
  dragging: boolean;
}

interface DockInteraction {
  position: number;
  light: number;
  dragging: boolean;
}

function getDragPosition(pointer: DockPointer, clientX: number) {
  const position = (clientX - pointer.left) / pointer.tabWidth - 0.5;
  return Math.max(0, Math.min(DOCK_TABS.length - 1, position));
}

function getLightPosition(pointer: DockPointer, clientX: number) {
  return Math.max(0, Math.min(100, (clientX - pointer.left) / (pointer.tabWidth * DOCK_TABS.length) * 100));
}

export function BottomDock({ activeTab, shoppingCount, darkMode, scrollRef, onSelect }: BottomDockProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<LiquidGlassDock | null>(null);
  const pointerRef = useRef<DockPointer | null>(null);
  const suppressClick = useRef(false);
  const [interaction, setInteraction] = useState<DockInteraction | null>(null);
  const activeIndex = DOCK_TABS.findIndex((tab) => tab.id === activeTab);
  const initialAppearance = useRef({ activeIndex, shoppingCount, darkMode });
  const position = interaction?.position ?? activeIndex;
  const highlightedIndex = Math.round(position);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const canvas = canvasRef.current;
    const main = scrollRef.current;
    if (!nav || !canvas || !main) return;

    try {
      const renderer = new LiquidGlassDock(canvas, nav, main, initialAppearance.current);
      rendererRef.current = renderer;
      return () => {
        renderer.dispose();
        rendererRef.current = null;
      };
    } catch {
      // The CSS material and real HTML controls remain operational without WebGL.
      delete nav.dataset.renderer;
    }
  }, [scrollRef]);

  useLayoutEffect(() => {
    rendererRef.current?.update({ activeIndex, shoppingCount, darkMode });
  }, [activeIndex, shoppingCount, darkMode]);

  const clearPointer = () => {
    pointerRef.current = null;
    setInteraction(null);
  };

  const cancelPointer = () => {
    suppressClick.current = true;
    rendererRef.current?.release(activeIndex);
    clearPointer();
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) {
      if (pointerRef.current) cancelPointer();
      return;
    }
    if (event.button !== 0) return;

    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-tab-index]');
    if (!button) return;

    const { left, width } = event.currentTarget.getBoundingClientRect();
    const pointer: DockPointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startIndex: Number(button.dataset.tabIndex),
      left,
      tabWidth: width / DOCK_TABS.length,
      dragging: false
    };

    suppressClick.current = false;
    pointerRef.current = pointer;
    button.setPointerCapture(event.pointerId);
    rendererRef.current?.press(pointer.startIndex, event.clientX);
    setInteraction({ position: pointer.startIndex, light: getLightPosition(pointer, event.clientX), dragging: false });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    if (!pointer || event.pointerId !== pointer.id) return;

    if (!pointer.dragging) {
      const dx = Math.abs(event.clientX - pointer.startX);
      const dy = Math.abs(event.clientY - pointer.startY);
      if (Math.max(dx, dy) < DRAG_THRESHOLD) return;
      if (dy >= dx) {
        cancelPointer();
        return;
      }
      pointer.dragging = true;
    }

    rendererRef.current?.drag(event.clientX, event.clientX - pointer.startX);
    setInteraction({
      position: getDragPosition(pointer, event.clientX),
      light: getLightPosition(pointer, event.clientX),
      dragging: true
    });
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    if (!pointer || event.pointerId !== pointer.id) return;
    const index = pointer.dragging ? Math.round(getDragPosition(pointer, event.clientX)) : pointer.startIndex;
    rendererRef.current?.release(index);
    clearPointer();
    suppressClick.current = true;
    if (!pointer.dragging || index !== activeIndex) onSelect(DOCK_TABS[index].id);
  };

  return (
    <div className="tds-dock-wrap pointer-events-none absolute inset-x-0 bottom-0 z-30" data-html2canvas-ignore>
      <nav
        ref={navRef}
        aria-label="하단 내비게이션"
        className="tds-floating-dock pointer-events-auto"
        data-interacting={interaction ? '' : undefined}
        data-dragging={interaction?.dragging ? '' : undefined}
        style={{
          '--dock-index': position,
          '--dock-light-x': (interaction?.light ?? 50) + '%',
          '--dock-stretch': 1.12 + Math.abs(position - highlightedIndex) * 0.16
        } as CSSProperties}
      >
        <canvas ref={canvasRef} className="tds-dock-canvas" aria-hidden="true" />
        <div className="tds-dock-glass" aria-hidden="true" />
        <div
          className="tds-dock-track"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={(event) => {
            if (pointerRef.current?.id === event.pointerId) cancelPointer();
          }}
          onLostPointerCapture={(event) => {
            if (pointerRef.current?.id === event.pointerId) cancelPointer();
          }}
          onClickCapture={(event) => {
            if (!suppressClick.current || event.detail === 0) return;
            suppressClick.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <div className="tds-dock-indicator" aria-hidden="true">
            <div className="tds-dock-lens" />
          </div>
          {DOCK_TABS.map((tab, index) => (
            <button
              key={tab.id}
              type="button"
              className="tds-dock-tab"
              data-tab-index={index}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              data-highlighted={index === highlightedIndex ? '' : undefined}
              aria-label={tab.id === 'shopping' && shoppingCount > 0 ? tab.label + ', ' + shoppingCount + '개 남음' : tab.label}
              onClick={() => onSelect(tab.id)}
            >
              <span className="tds-dock-content">
                <span className="tds-dock-icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="-12 -12 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    {[tab.outline, tab.selected].map((paths, selected) => (
                      <g key={selected} className={selected ? 'tds-dock-icon-filled' : 'tds-dock-icon-outline'} strokeWidth="1.9">
                        {paths.map((path, i) => (
                          <path key={i} d={path.d} fill={path.fill ? 'currentColor' : 'none'} stroke={path.fill ? 'none' : 'currentColor'} fillRule={path.cutout ? 'evenodd' : undefined} />
                        ))}
                      </g>
                    ))}
                  </svg>
                  {tab.id === 'shopping' && shoppingCount > 0 && (
                    <span className="tds-dock-count tds-num">{shoppingCount > 99 ? '99+' : shoppingCount}</span>
                  )}
                </span>
                <span>{tab.label}</span>
              </span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
