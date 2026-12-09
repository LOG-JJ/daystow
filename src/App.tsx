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
import { createInitialState, loadState, saveState } from './data/storage';
import type { DaystowState, PurchaseItem, ShoppingItem, TabId } from './types';
import { formatWon, getTodayISO } from './utils/format';
import { useTdsRipple } from './utils/useTdsRipple';

export function App() {
  useTdsRipple();
  const [state, setState] = useState<DaystowState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [purchaseDraft, setPurchaseDraft] = useState<PurchaseDraft | null>(null);
  const [selectedItem, setSelectedItem] = useState<PurchaseItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [completeBanner, setCompleteBanner] = useState<{ title: string; sub: string } | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);

  // Persist to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Sync dark mode & theme-color meta tag
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      if (showSplash) {
        meta.setAttribute('content', '#122184');
      } else {
        meta.setAttribute('content', state.darkMode ? '#101012' : '#F2F4F6');
      }
    }
  }, [state.darkMode, showSplash]);

  // Listen for PWA install prompt & standalone detection
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const onBeforeInstall = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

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

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === 'accepted') {
        showToast('Daystow를 홈 화면에 설치했어요');
      }
      setDeferredPrompt(null);
      setSettingsOpen(false);
    } else {
      showToast('브라우저 메뉴에서 [홈 화면에 추가]를 눌러보세요');
    }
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

  const handleResetData = () => {
    const fresh = createInitialState();
    setState({ ...fresh, darkMode: state.darkMode });
    showToast('샘플 데이터로 초기화했어요');
  };

  const remainingShoppingCount = state.shopping.filter((s) => !s.done).length;

  return (
    <div className="min-h-dvh w-full flex justify-center">
      {/* Splash Screen: White Record Card Flying into D-Drawer */}
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {/* Mobile-First App Shell (full-bleed on phones, sleek 430px centered frame on desktop) */}
      <div
        className="relative w-full max-w-[430px] h-dvh flex flex-col overflow-hidden sm:shadow-2xl"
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

        {/* Scrollable Screen Body */}
        <main
          ref={scrollRef}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 8)}
          className="tds-scroll flex-1 overflow-y-auto px-4 pt-1 pb-6"
        >
          {activeTab === 'home' && (
            <HomeTab
              purchases={state.purchases}
              budget={state.budget}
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

        {/* TDS 4-Tab Bottom Navigation Bar */}
        <nav
          aria-label="하단 내비게이션"
          className="shrink-0 z-30 px-2 pt-1.5 pb-[max(14px,env(safe-area-inset-bottom))] border-t"
          style={{ backgroundColor: 'var(--tds-surface)', borderColor: 'var(--tds-grey200)' }}
        >
          <div className="grid grid-cols-4 items-center">
            {(
              [
                {
                  id: 'home',
                  label: '홈',
                  icon: (
                    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.71 2.29a1 1 0 0 0-1.42 0l-9 9a1 1 0 0 0 .71 1.71H4v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7h1a1 1 0 0 0 .71-1.71l-9-9z" />
                    </svg>
                  )
                },
                {
                  id: 'pantry',
                  label: '보관함',
                  icon: (
                    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                    <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="3" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                  )
                },
                {
                  id: 'shopping',
                  label: '장보기',
                  icon: (
                    <div className="relative">
                      <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                        <rect x="9" y="3" width="6" height="4" rx="1" />
                        <path d="m9 14 2 2 4-4" />
                      </svg>
                      {remainingShoppingCount > 0 && (
                        <span
                          className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full tds-caption font-semibold tds-num flex items-center justify-center text-white"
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
                  className={`tds-press min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 tds-caption ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                  style={{ color: active ? 'var(--tds-grey900)' : 'var(--tds-grey500)' }}
                >
                  <span key={active ? `${tab.id}-on` : tab.id} className={active ? 'tds-tab-active-anim inline-flex' : 'inline-flex'}>
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* TDS Floating Bottom Toast */}
        {toastMsg && (
          <div
            role="status"
            className="tds-toast-anim fixed bottom-[86px] left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full flex items-center gap-2 shadow-lg whitespace-nowrap"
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
          budget={state.budget}
          darkMode={state.darkMode}
          canInstallPWA={Boolean(deferredPrompt)}
          isStandalone={isStandalone}
          onClose={() => setSettingsOpen(false)}
          onUpdateBudget={(budget) => {
            setState((prev) => ({ ...prev, budget }));
            showToast(`월간 예산을 ${formatWon(budget)}으로 저장했어요`);
          }}
          onToggleDark={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
          onReplaySplash={() => setShowSplash(true)}
          onInstallPWA={handleInstallPWA}
          onExportJSON={handleExportJSON}
          onResetData={handleResetData}
        />
      </div>
    </div>
  );
}
