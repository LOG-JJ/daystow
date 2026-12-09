import { useCallback, useEffect, useRef, useState } from 'react';
import { AddPurchaseSheet, type PurchaseDraft } from './components/AddPurchaseSheet';
import { HomeTab } from './components/HomeTab';
import { DaystowMark } from './components/Icons';
import { ItemDetailSheet } from './components/ItemDetailSheet';
import { PantryTab } from './components/PantryTab';
import { SettingsSheet } from './components/SettingsSheet';
import { ShoppingTab } from './components/ShoppingTab';
import { SpendingTab } from './components/SpendingTab';
import { SplashScreen } from './components/SplashScreen';
import { loadState, saveState } from './data/storage';
import type { DaystowState, PurchaseItem, ShoppingItem, TabId } from './types';
import { formatWon, getTodayISO } from './utils/format';
import {
  DARK_STATUS_COLOR,
  LIGHT_STATUS_COLOR,
  SPLASH_STATUS_COLOR,
  syncStatusBarColor
} from './utils/statusBar';
import { useTdsRipple } from './utils/useTdsRipple';

export function App() {
  useTdsRipple();
  const [state, setState] = useState<DaystowState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [splashThemeActive, setSplashThemeActive] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [purchaseDraft, setPurchaseDraft] = useState<PurchaseDraft | null>(null);
  const [selectedItem, setSelectedItem] = useState<PurchaseItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [completeBanner, setCompleteBanner] = useState<{ title: string; sub: string } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);
  const themeAnimTimerRef = useRef<number | null>(null);

  // Persist to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync dark mode + splash classes (which drive root/status-bar-tint backgrounds in CSS)
  // and the iOS standalone status bar colour. showSplash / settingsOpen are deps so the bar is
  // re-sampled once the fading splash or the settings backdrop (where the dark toggle lives) —
  // both fixed elements iOS samples — is gone.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', state.darkMode);
    html.classList.toggle('splash', splashThemeActive);
    syncStatusBarColor(
      splashThemeActive ? SPLASH_STATUS_COLOR : state.darkMode ? DARK_STATUS_COLOR : LIGHT_STATUS_COLOR
    );
  }, [state.darkMode, splashThemeActive, showSplash, settingsOpen]);

  const handleToggleDark = () => {
    const html = document.documentElement;
    html.classList.add('theme-transitioning');
    if (themeAnimTimerRef.current) window.clearTimeout(themeAnimTimerRef.current);
    themeAnimTimerRef.current = window.setTimeout(() => {
      html.classList.remove('theme-transitioning');
    }, 400);
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const showComplete = useCallback(
    (title: string, sub: string, toastAfter: string) => {
      setCompleteBanner({ title, sub });
      if (completeTimerRef.current) window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = window.setTimeout(() => {
        setCompleteBanner(null);
        showToast(toastAfter);
      }, 1150);
    },
    [showToast]
  );

  const handleSwitchTab = (tab: TabId) => {
    setActiveTab(tab);
    setScrolled(false);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const openNewRecord = (draft: PurchaseDraft | null = null) => {
    setPurchaseDraft(draft);
    setAddSheetOpen(true);
  };

  const handleSavePurchase = (
    itemData: Omit<PurchaseItem, 'id'>,
    editId?: string,
    fromShoppingId?: string
  ) => {
    setAddSheetOpen(false);
    setState((prev) => {
      const nextPurchases = editId
        ? prev.purchases.map((p) => (p.id === editId ? { ...itemData, id: editId } : p))
        : [{ ...itemData, id: `p-${Date.now()}` }, ...prev.purchases];

      const nextShopping = fromShoppingId
        ? prev.shopping.filter((s) => s.id !== fromShoppingId)
        : prev.shopping;

      return { ...prev, purchases: nextPurchases, shopping: nextShopping };
    });

    if (editId) {
      showToast('구매 기록을 수정했어요');
    } else {
      showComplete(
        `${formatWon(itemData.price)} 기록을 저장했어요`,
        `${itemData.cycleDays}일 뒤에 다시 알려드릴게요`,
        '서랍에 차곡차곡 저장했어요'
      );
    }
  };

  const handleDeletePurchase = (id: string) => {
    setState((prev) => ({
      ...prev,
      purchases: prev.purchases.filter((p) => p.id !== id)
    }));
    setSelectedItem(null);
    showToast('기록을 지웠어요');
  };

  const handleStepQty = (id: string, delta: number) => {
    const target = state.purchases.find((p) => p.id === id);
    if (!target) return;
    const nextQty = Math.max(0, target.qty + delta);

    setState((prev) => {
      const purchases = prev.purchases.map((p) => (p.id === id ? { ...p, qty: nextQty } : p));
      let shopping = prev.shopping;

      if (nextQty === 0 && !prev.shopping.some((s) => s.name === target.name && !s.done)) {
        shopping = [
          {
            id: `shop-${Date.now()}`,
            name: target.name,
            category: target.category,
            estPrice: target.price,
            icon: target.icon,
            hint: '다 써서 담았어요',
            done: false
          },
          ...prev.shopping
        ];
      }

      return { ...prev, purchases, shopping };
    });

    if (nextQty === 0) {
      showToast('다 썼어요. 장보기 메모에 담아뒀어요');
    }
  };

  const handleAddShopping = (name: string) => {
    setState((prev) => ({
      ...prev,
      shopping: [
        {
          id: `shop-${Date.now()}`,
          name,
          category: '생활잡화',
          estPrice: 10000,
          icon: 'bag',
          hint: '직접 적었어요',
          done: false
        },
        ...prev.shopping
      ]
    }));
    showToast('장보기 메모에 추가했어요');
  };

  const handleToggleShopping = (id: string) => {
    setState((prev) => ({
      ...prev,
      shopping: prev.shopping.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    }));
  };

  const handleRemoveShopping = (id: string) => {
    setState((prev) => ({
      ...prev,
      shopping: prev.shopping.filter((s) => s.id !== id)
    }));
  };

  const handleConvertShopping = (item: ShoppingItem) => {
    openNewRecord({
      name: item.name,
      category: item.category,
      price: item.estPrice,
      date: getTodayISO(),
      cycleDays: 30,
      icon: item.icon,
      fromShoppingId: item.id
    });
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daystow-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('백업 파일을 저장했어요');
  };

  const remainingShoppingCount = state.shopping.filter((s) => !s.done).length;

  return (
    <div className="app-frame fixed inset-0 w-full h-full flex justify-center overflow-hidden">
      {/* Opaque fixed strip under the iOS status bar: iOS 26+ samples its colour for the bar tint */}
      <div aria-hidden="true" className="status-bar-tint" />

      {/* Splash Screen: White Record Card Flying into D-Drawer */}
      {showSplash && (
        <SplashScreen
          onExitStart={() => setSplashThemeActive(false)}
          onDone={() => {
            setSplashThemeActive(false);
            setShowSplash(false);
          }}
        />
      )}

      {/* Mobile-First App Shell (fixed edge-to-edge on iOS PWA, centered 430px on desktop) */}
      <div
        className="relative w-full max-w-[430px] h-full flex flex-col overflow-hidden sm:shadow-2xl"
        style={{ backgroundColor: 'var(--tds-bg)' }}
      >
        {/* TDS 52px Top Navigation Bar */}
        <header
          className="shrink-0 h-[calc(52px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] px-5 flex items-center justify-between z-20 transition-colors border-b"
          style={{
            backgroundColor: 'var(--tds-bg)',
            borderColor: scrolled ? 'var(--tds-grey200)' : 'transparent'
          }}
        >
          <button
            type="button"
            onClick={() => handleSwitchTab('home')}
            className="tds-press flex items-center gap-2 py-1"
            aria-label="Daystow 홈으로 이동"
          >
            <div className="w-6 h-6 rounded-[7px] flex items-center justify-center" style={{ backgroundColor: '#122184' }}>
              <DaystowMark className="w-4 h-4" />
            </div>
            <span className="tds-t5 font-bold tracking-[-0.025em]" style={{ color: 'var(--tds-grey900)' }}>
              Daystow
            </span>
          </button>

          <div className="flex items-center gap-1">
            {activeTab !== 'home' && (
              <button
                type="button"
                onClick={() => openNewRecord()}
                className="tds-press min-h-[36px] px-2.5 rounded-[10px] tds-t6 font-semibold"
                style={{ color: 'var(--tds-blue500)' }}
              >
                기록 추가
              </button>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="설정 열기"
              className="tds-press w-10 h-10 -mr-2 rounded-full flex items-center justify-center"
              style={{ color: 'var(--tds-grey600)' }}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </header>

        {/* Scrollable Screen Body — flows smoothly behind the floating glass dock */}
        <main
          ref={scrollRef}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 8)}
          className="tds-scroll flex-1 overflow-y-auto px-4 pt-1 pb-[calc(98px+env(safe-area-inset-bottom))]"
        >
          {activeTab === 'home' && (
            <HomeTab
              purchases={state.purchases}
              onOpenAdd={() => openNewRecord()}
              onRepurchase={(item) =>
                openNewRecord({
                  name: item.name,
                  category: item.category,
                  price: item.price,
                  date: getTodayISO(),
                  store: item.store,
                  cycleDays: item.cycleDays,
                  icon: item.icon
                })
              }
              onSelectItem={setSelectedItem}
              onGoSpending={() => handleSwitchTab('spending')}
            />
          )}

          {activeTab === 'pantry' && (
            <PantryTab
              purchases={state.purchases}
              onStepQty={handleStepQty}
              onSelectItem={setSelectedItem}
            />
          )}

          {activeTab === 'spending' && (
            <SpendingTab
              purchases={state.purchases}
              pastMonths={state.pastMonths}
              onSelectItem={setSelectedItem}
            />
          )}

          {activeTab === 'shopping' && (
            <ShoppingTab
              items={state.shopping}
              onAdd={handleAddShopping}
              onToggle={handleToggleShopping}
              onRemove={handleRemoveShopping}
              onConvertToPurchase={handleConvertShopping}
            />
          )}
        </main>

        {/* iOS-Style Floating Translucent Glass Dock */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-4 pb-[max(12px,calc(env(safe-area-inset-bottom)-14px))] flex justify-center">
          <nav
            aria-label="하단 내비게이션"
            className="tds-floating-dock pointer-events-auto w-full rounded-full p-1.5"
          >
            <div className="relative grid grid-cols-4 items-center">
              {/* Smooth Sliding Active Glass Capsule */}
              <div
                aria-hidden="true"
                className="tds-dock-indicator pointer-events-none absolute top-0 bottom-0 left-0 w-1/4 rounded-full"
                style={{
                  transform: `translateX(${
                    (['home', 'pantry', 'spending', 'shopping'] as TabId[]).indexOf(activeTab) * 100
                  }%)`
                }}
              />

              {(
                [
                  {
                    id: 'home',
                    label: '홈',
                    icon: (
                      <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12.71 2.79a1 1 0 0 0-1.42 0l-8.5 8.5a1 1 0 0 0 .71 1.71H5v6.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V13h1.5a1 1 0 0 0 .71-1.71l-8.5-8.5z" />
                      </svg>
                    )
                  },
                  {
                    id: 'pantry',
                    label: '보관함',
                    icon: (
                      <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="7" rx="2" />
                        <rect x="3" y="13" width="18" height="7" rx="2" />
                        <path d="M10 7.5h4M10 16.5h4" />
                      </svg>
                    )
                  },
                  {
                    id: 'spending',
                    label: '소비',
                    icon: (
                      <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="17" rx="3" />
                        <path d="M16 2.5v3M8 2.5v3M3 9.5h18" />
                      </svg>
                    )
                  },
                  {
                    id: 'shopping',
                    label: '장보기',
                    icon: (
                      <div className="relative flex items-center justify-center">
                        <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                          <rect x="9" y="3" width="6" height="4" rx="1" />
                          <path d="m9 14 2 2 4-4" />
                        </svg>
                        {remainingShoppingCount > 0 && (
                          <span
                            className="absolute -top-1 -right-2 min-w-[16px] h-[16px] px-1 rounded-full text-[11px] leading-none font-semibold tds-num flex items-center justify-center text-white"
                            style={{ backgroundColor: 'var(--tds-red500)' }}
                          >
                            {remainingShoppingCount}
                          </span>
                        )}
                      </div>
                    )
                  }
                ] as { id: TabId; label: string; icon: React.ReactNode }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSwitchTab(tab.id)}
                    className={`tds-press relative z-10 h-[52px] w-full rounded-full flex flex-col items-center justify-center gap-0.5 text-[11.5px] leading-[14px] tracking-[-0.005em] ${
                      active ? 'font-semibold' : 'font-medium'
                    }`}
                    style={{ color: active ? 'var(--tds-grey900)' : 'var(--tds-grey600)' }}
                  >
                    <span
                      key={active ? `${tab.id}-on` : tab.id}
                      className={`w-6 h-6 flex items-center justify-center ${active ? 'tds-tab-active-anim' : ''}`}
                    >
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* TDS Floating Bottom Toast */}
        {toastMsg && (
          <div
            role="status"
            className="tds-toast-anim fixed bottom-[92px] left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full flex items-center gap-2 shadow-lg whitespace-nowrap"
            style={{ backgroundColor: 'var(--tds-toast-bg)', color: 'var(--tds-toast-text)' }}
          >
            <span
              className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--tds-green500)' }}
            >
              <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <span className="tds-t7 font-medium">{toastMsg}</span>
          </div>
        )}

        {/* TDS Calm Completion Overlay */}
        {completeBanner && (
          <div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center"
            style={{ backgroundColor: 'var(--tds-surface)' }}
          >
            <div
              className="tds-check-circle w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'var(--tds-blue500)' }}
            >
              <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path className="tds-check-path" d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </div>
            <h2 className="mt-5 tds-t3 font-bold" style={{ color: 'var(--tds-grey900)' }}>
              {completeBanner.title}
            </h2>
            <p className="mt-1 tds-t6 font-normal" style={{ color: 'var(--tds-grey600)' }}>
              {completeBanner.sub}
            </p>
          </div>
        )}

        {/* Bottom Sheets */}
        <AddPurchaseSheet
          open={addSheetOpen}
          initialDraft={purchaseDraft}
          onClose={() => setAddSheetOpen(false)}
          onSave={handleSavePurchase}
        />

        <ItemDetailSheet
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onDelete={handleDeletePurchase}
          onEdit={(item) => {
            setSelectedItem(null);
            openNewRecord({ ...item });
          }}
          onRepurchase={(item) => {
            setSelectedItem(null);
            openNewRecord({
              name: item.name,
              category: item.category,
              price: item.price,
              date: getTodayISO(),
              store: item.store,
              cycleDays: item.cycleDays,
              icon: item.icon
            });
          }}
        />

        <SettingsSheet
          open={settingsOpen}
          darkMode={state.darkMode}
          onClose={() => setSettingsOpen(false)}
          onToggleDark={handleToggleDark}
          onExportJSON={handleExportJSON}
        />
      </div>
    </div>
  );
}
