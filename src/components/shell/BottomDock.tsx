import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import type { TabId } from '../../types';

const TABS: { id: TabId; label: string; icon: ReactNode; selectedIcon: ReactNode }[] = [
  {
    id: 'home',
    label: '홈',
    icon: <path d="m3 10 9-7.5 9 7.5v9.5a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />,
    selectedIcon: <path d="m2.5 10 8.7-7.4a1.2 1.2 0 0 1 1.6 0l8.7 7.4a.8.8 0 0 1-.5 1.4h-1v8a1.5 1.5 0 0 1-1.5 1.5h-4.3v-6.6H9.8v6.6H5.5A1.5 1.5 0 0 1 4 19.4v-8H3a.8.8 0 0 1-.5-1.4Z" />
  },
  {
    id: 'pantry',
    label: '보관함',
    icon: (
      <>
        <rect x="3" y="4.5" width="18" height="5" rx="1.5" />
        <path d="M5 9.5v9A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-9M10 13h4" />
      </>
    ),
    selectedIcon: (
      <>
        <rect x="2.5" y="4" width="19" height="4.4" rx="1.5" />
        <path fillRule="evenodd" d="M4.5 9.8h15v8.7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2Zm5.5 2.4a1 1 0 0 0 0 2h4a1 1 0 0 0 0-2Z" />
      </>
    )
  },
  {
    id: 'spending',
    label: '소비',
    icon: (
      <>
        <rect x="3.5" y="13.5" width="3.5" height="6.5" rx="1" />
        <rect x="10.25" y="8.5" width="3.5" height="11.5" rx="1" />
        <rect x="17" y="4" width="3.5" height="16" rx="1" />
      </>
    ),
    selectedIcon: (
      <>
        <rect x="2.7" y="12.7" width="5.1" height="8.1" rx="1.6" />
        <rect x="9.45" y="7.7" width="5.1" height="13.1" rx="1.6" />
        <rect x="16.2" y="3.2" width="5.1" height="17.6" rx="1.6" />
      </>
    )
  },
  {
    id: 'shopping',
    label: '장보기',
    icon: (
      <>
        <path d="M2 3.5h2.5l3 12h11l2.5-8.5H5.4M8.5 18.5h10" />
        <circle cx="9" cy="21" r=".8" />
        <circle cx="18" cy="21" r=".8" />
      </>
    ),
    selectedIcon: (
      <>
        <path d="M2 2.7h2.5c.5 0 .9.3 1 .8l.7 2.7h14.1c.9 0 1.5.8 1.3 1.6l-2.2 7.4c-.2.7-.8 1.1-1.5 1.1H7.7c-.7 0-1.3-.5-1.5-1.2L3.8 4.5H2a.9.9 0 0 1 0-1.8ZM8 17.3h10.3a.85.85 0 1 1 0 1.7H8a.85.85 0 1 1 0-1.7Z" />
        <circle cx="9" cy="21" r="1.35" />
        <circle cx="18" cy="21" r="1.35" />
      </>
    )
  }
];

interface BottomDockProps {
  activeTab: TabId;
  shoppingCount: number;
  onSelect: (tab: TabId) => void;
}

const DRAG_THRESHOLD = 7;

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
  const position = pointer.startIndex + (clientX - pointer.startX) / pointer.tabWidth;
  return Math.max(0, Math.min(TABS.length - 1, position));
}

function getLightPosition(pointer: DockPointer, clientX: number) {
  return Math.max(0, Math.min(100, (clientX - pointer.left) / (pointer.tabWidth * TABS.length) * 100));
}

export function BottomDock({ activeTab, shoppingCount, onSelect }: BottomDockProps) {
  const pointerRef = useRef<DockPointer | null>(null);
  const suppressClick = useRef(false);
  const [interaction, setInteraction] = useState<DockInteraction | null>(null);
  const activeIndex = TABS.findIndex((tab) => tab.id === activeTab);
  const position = interaction?.position ?? activeIndex;
  const highlightedIndex = Math.round(position);

  const clearPointer = () => {
    pointerRef.current = null;
    setInteraction(null);
  };

  const cancelPointer = () => {
    suppressClick.current = true;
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
      tabWidth: width / TABS.length,
      dragging: false
    };

    suppressClick.current = false;
    pointerRef.current = pointer;
    button.setPointerCapture(event.pointerId);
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
    clearPointer();
    // The captured button also receives the synthesized click after pointerup.
    suppressClick.current = true;
    if (!pointer.dragging || index !== activeIndex) onSelect(TABS[index].id);
  };

  return (
    <div className="tds-dock-wrap pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4">
      <nav
        aria-label="하단 내비게이션"
        className="tds-floating-dock pointer-events-auto"
        data-interacting={interaction ? '' : undefined}
        data-dragging={interaction?.dragging ? '' : undefined}
        style={{
          '--dock-index': position,
          '--dock-light-x': `${interaction?.light ?? 50}%`,
          '--dock-stretch': 1.12 + Math.abs(position - highlightedIndex) * 0.16
        } as CSSProperties}
      >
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
          {TABS.map((tab, index) => (
            <button
              key={tab.id}
              type="button"
              className="tds-dock-tab"
              data-tab-index={index}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              data-highlighted={index === highlightedIndex ? '' : undefined}
              aria-label={tab.id === 'shopping' && shoppingCount > 0 ? `${tab.label}, ${shoppingCount}개 남음` : undefined}
              onClick={() => onSelect(tab.id)}
            >
              <span className="tds-dock-content">
                <span className="tds-dock-icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <g className="tds-dock-icon-outline" stroke="currentColor" strokeWidth="1.85">{tab.icon}</g>
                    <g className="tds-dock-icon-filled" fill="currentColor">{tab.selectedIcon}</g>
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
