import type { CSSProperties, ReactNode } from 'react';
import type { TabId } from '../types';

const TABS: { id: TabId; label: string; icon: ReactNode }[] = [
  {
    id: 'home',
    label: '홈',
    icon: <path d="m3 10 9-7.5 9 7.5v9.5a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />
  },
  {
    id: 'pantry',
    label: '보관함',
    icon: (
      <>
        <rect x="3" y="4.5" width="18" height="5" rx="1.5" />
        <path d="M5 9.5v9A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-9M10 13h4" />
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
    )
  }
];

interface BottomDockProps {
  activeTab: TabId;
  shoppingCount: number;
  onSelect: (tab: TabId) => void;
}

export function BottomDock({ activeTab, shoppingCount, onSelect }: BottomDockProps) {
  const activeIndex = TABS.findIndex((tab) => tab.id === activeTab);

  return (
    <div className="tds-dock-wrap pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4">
      <nav
        aria-label="하단 내비게이션"
        className="tds-floating-dock pointer-events-auto"
        style={{ '--dock-index': activeIndex } as CSSProperties}
      >
        <div className="relative grid grid-cols-4">
          <div className="tds-dock-indicator" aria-hidden="true" />
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="tds-dock-tab"
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => onSelect(tab.id)}
            >
              <span className="tds-dock-icon" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {tab.icon}
                </svg>
                {tab.id === 'shopping' && shoppingCount > 0 && (
                  <span className="tds-dock-count tds-num">{shoppingCount > 99 ? '99+' : shoppingCount}</span>
                )}
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
