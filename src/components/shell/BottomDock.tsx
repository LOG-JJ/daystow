import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import type { TabId } from '../../types';
import { DOCK_TABS } from './dockGlyphs';
import { SPEC } from './dockMotion';
import { LiquidGlassDock } from './LiquidGlassDock';

interface BottomDockProps {
  activeTab: TabId;
  shoppingCount: number;
  darkMode: boolean;
  scrollRef: RefObject<HTMLElement | null>;
  onSelect: (tab: TabId) => void;
}

interface DockPointer {
  id: number;
  startX: number;
  startTime: number;
  moved: boolean;
}

function nearestTabIndex(nav: HTMLElement, clientX: number) {
  const { left, width } = nav.getBoundingClientRect();
  const slotW = (width - SPEC.slotPad * 2) / 4;
  return Math.max(0, Math.min(3, Math.floor((clientX - left - SPEC.slotPad) / slotW)));
}

export function BottomDock({ activeTab, shoppingCount, darkMode, scrollRef, onSelect }: BottomDockProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<LiquidGlassDock | null>(null);
  const pointerRef = useRef<DockPointer | null>(null);
  const suppressClick = useRef(false);
  const activeIndex = DOCK_TABS.findIndex((tab) => tab.id === activeTab);
  const initialAppearance = useRef({ activeIndex, shoppingCount, darkMode });

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const main = scrollRef.current;
    if (!wrap || !canvas || !main) return;

    try {
      const renderer = new LiquidGlassDock(canvas, wrap, main, initialAppearance.current);
      rendererRef.current = renderer;
      return () => {
        renderer.dispose();
        rendererRef.current = null;
      };
    } catch (error) {
      console.warn('Daystow WebGL2 dock is unavailable', error);
      delete wrap.dataset.renderer;
    }
  }, [scrollRef]);

  useLayoutEffect(() => {
    rendererRef.current?.update({ activeIndex, shoppingCount, darkMode });
  }, [activeIndex, shoppingCount, darkMode]);

  const cancelPointer = () => {
    pointerRef.current = null;
    suppressClick.current = true;
    rendererRef.current?.release(activeIndex);
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary) {
      if (pointerRef.current) cancelPointer();
      return;
    }
    if (event.button !== 0) return;

    suppressClick.current = false;
    pointerRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startTime: performance.now(),
      moved: false
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    rendererRef.current?.press(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const pointer = pointerRef.current;
    if (!pointer || event.pointerId !== pointer.id) return;
    if (Math.abs(event.clientX - pointer.startX) >= 4) pointer.moved = true;
    rendererRef.current?.drag(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const pointer = pointerRef.current;
    if (!pointer || event.pointerId !== pointer.id) return;
    const index = nearestTabIndex(event.currentTarget, event.clientX);
    const shortTap = !pointer.moved && performance.now() - pointer.startTime < 270;
    pointerRef.current = null;
    suppressClick.current = true;
    rendererRef.current?.release(index, shortTap);
    onSelect(DOCK_TABS[index].id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-tab-index]');
    if (!button) return;
    const index = Number(button.dataset.tabIndex);
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (index + 3) % 4; break;
      case 'ArrowRight': next = (index + 1) % 4; break;
      case 'Home': next = 0; break;
      case 'End': next = 3; break;
      default: return;
    }
    event.preventDefault();
    navRef.current?.querySelector<HTMLButtonElement>('[data-tab-index="' + next + '"]')?.focus();
    onSelect(DOCK_TABS[next].id);
  };

  return (
    <div
      ref={wrapRef}
      className="tds-dock-wrap"
      data-html2canvas-ignore
      style={{
        '--dock-margin-x': SPEC.marginX + 'px',
        '--dock-margin-bottom': SPEC.marginBottom + 'px',
        '--dock-bar-height': SPEC.barHeight + 'px',
        '--dock-slot-pad': SPEC.slotPad + 'px',
        '--dock-ui-height': SPEC.barUIHeight + 'px',
        '--dock-index': activeIndex
      } as CSSProperties}
    >
      <canvas ref={canvasRef} className="tds-dock-canvas" aria-hidden="true" />
      <div className="tds-dock-glass" aria-hidden="true" />
      <nav
        ref={navRef}
        role="tablist"
        aria-label="하단 내비게이션"
        className="tds-floating-dock"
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
        onKeyDown={handleKeyDown}
      >
        <div className="tds-dock-track">
          <div className="tds-dock-indicator" aria-hidden="true" />
          {DOCK_TABS.map((tab, index) => (
            <button
              key={tab.id}
              id={'dock-tab-' + tab.id}
              type="button"
              role="tab"
              className="tds-dock-tab"
              data-tab-index={index}
              aria-selected={activeTab === tab.id}
              aria-controls="daystow-tab-panel"
              tabIndex={activeTab === tab.id ? 0 : -1}
              aria-label={tab.id === 'shopping' && shoppingCount > 0 ? tab.label + ', ' + shoppingCount + '개 남음' : tab.label}
              onClick={() => onSelect(tab.id)}
            >
              <span className="tds-dock-content" aria-hidden="true">
                <span className="tds-dock-icon">
                  <svg width="24" height="24" viewBox="-12 -12 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9">
                    {(tab.id === 'shopping' && activeTab === tab.id ? tab.selected : tab.outline).map((path, i) => (
                      <path key={i} d={path.d} fill={path.fill ? 'currentColor' : 'none'} stroke={path.fill ? 'none' : 'currentColor'} fillRule={path.cutout ? 'evenodd' : undefined} />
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
