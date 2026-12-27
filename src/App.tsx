import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AddPurchaseSheet, type PurchaseDraft } from './components/sheets/AddPurchaseSheet';
import { ItemDetailSheet } from './components/sheets/ItemDetailSheet';
import { SettingsSheet } from './components/sheets/SettingsSheet';
import { BottomDock } from './components/shell/BottomDock';
import { SplashScreen } from './components/shell/SplashScreen';
import { HomeTab } from './components/tabs/HomeTab';
import { PantryTab } from './components/tabs/PantryTab';
import { ShoppingTab } from './components/tabs/ShoppingTab';
import { SpendingTab } from './components/tabs/SpendingTab';
import { DaystowMark } from './components/ui/Icons';
import { loadState, saveChange, syncStorage, type Change } from './data/storage';
import { addPurchase, changeStock, currentStock, deletePurchase, recordId } from './data/inventory';
import type { PurchaseItem, ShoppingItem, TabId } from './types';
import { formatWon, getDaysLeft, getTodayISO } from './utils/format';
import {
  DARK_STATUS_COLOR,
  LIGHT_STATUS_COLOR,
  SPLASH_STATUS_COLOR,
  syncStatusBarColor
} from './utils/statusBar';
import { useTdsRipple } from './utils/useTdsRipple';

function downloadJSON(raw: string, name: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `daystow-${name}-${getTodayISO()}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function App() {
  useTdsRipple();
  const [snapshot, setSnapshot] = useState(loadState);
  const { state } = snapshot;
  const darkMode = state?.darkMode ?? false;
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [splashThemeActive, setSplashThemeActive] = useState(Boolean(state));
  const [scrolled, setScrolled] = useState(false);

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [purchaseDraft, setPurchaseDraft] = useState<PurchaseDraft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedItem = state?.purchases.find(p => p.id === selectedId) ?? null;
  const selectItem = (item: PurchaseItem) => setSelectedId(item.id);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [completeBanner, setCompleteBanner] = useState<{ title: string; sub: string } | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);
  const themeAnimTimerRef = useRef<number | null>(null);

  const refresh = useCallback(() => setSnapshot(loadState()), []);
  useEffect(() => syncStorage(refresh), [refresh]);

  const commit = async (change: Change) => {
    setSaveError(null);
    try {
      if (await saveChange(change, setSnapshot)) return true;
      setSaveError('기록이 변경됐어요. 최신 내용을 확인한 뒤 다시 시도해 주세요.');
    } catch (error) {
      setSaveError(error instanceof DOMException && error.name === 'QuotaExceededError'
        ? '저장 공간이 부족해요. 공간을 확보한 뒤 다시 저장해 주세요.'
        : '저장하지 못했어요. 저장 권한을 확인하고 다시 시도해 주세요.');
    }
    return false;
  };

  // Update the fixed top edge and browser tint in the same paint as the app theme.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', darkMode);
    html.classList.toggle('splash', splashThemeActive);
    syncStatusBarColor(
      splashThemeActive ? SPLASH_STATUS_COLOR : darkMode ? DARK_STATUS_COLOR : LIGHT_STATUS_COLOR
    );
  }, [darkMode, splashThemeActive]);

  const handleToggleDark = () => {
    const html = document.documentElement;
    html.classList.add('theme-transitioning');
    if (themeAnimTimerRef.current) window.clearTimeout(themeAnimTimerRef.current);
    themeAnimTimerRef.current = window.setTimeout(() => {
      html.classList.remove('theme-transitioning');
    }, 400);
    void commit(prev => ({ ...prev, darkMode: !prev.darkMode }));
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

  const closePurchaseSheet = useCallback(() => setAddSheetOpen(false), []);

  const repurchase = (item: PurchaseItem) => {
    setSelectedId(null);
    openNewRecord({
      repurchaseId: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
      date: getTodayISO(),
      store: item.store,
      cycleDays: item.cycleDays,
      icon: item.icon
    });
  };

  const handleSavePurchase = async (itemData: Omit<PurchaseItem, 'id'>) => {
    const { id, fromShoppingId, repurchaseId } = purchaseDraft ?? {};
    const saved = await commit(prev => {
      if (!id) return addPurchase(prev, itemData, fromShoppingId, repurchaseId);
      const prior = prev.purchases.find(p => p.id === id);
      // Don't silently overwrite an edit or a stock adjustment made in another window.
      if (!prior || JSON.stringify(prior) !== JSON.stringify(purchaseDraft)) return null;
      return changeStock(prev, prior, { ...itemData, id });
    });
    if (!saved) return;
    setAddSheetOpen(false);
    if (id) {
      showToast('구매 기록을 수정했어요');
    } else {
      const days = getDaysLeft(itemData);
      showComplete(
        `${formatWon(itemData.price)} 기록을 저장했어요`,
        days > 0 ? `예상 소진일까지 ${days}일 남았어요` : '예상 소진일이 되었어요',
        '서랍에 차곡차곡 저장했어요'
      );
    }
  };

  const handleDeletePurchase = async (id: string) => {
    if (await commit(prev => deletePurchase(prev, id))) {
      setSelectedId(null);
      showToast('기록을 지웠어요');
    }
  };

  const handleStepQty = async (id: string, delta: number) => {
    let depleted = false;
    const saved = await commit(prev => {
      const item = currentStock(prev.purchases).find(p => p.id === id);
      if (!item) return null;
      const qty = Math.max(0, item.qty + delta);
      if (item.qty === qty) return prev;
      depleted = qty === 0;
      return changeStock(prev, item, { ...item, qty });
    });
    if (saved && depleted) showToast('다 썼어요. 장보기 메모에 담아뒀어요');
  };

  const handleAddShopping = async (name: string) => {
    const saved = await commit(prev => ({
      ...prev,
      shopping: [{
        id: recordId('shop'),
        name,
        category: '생활잡화',
        icon: 'bag',
        hint: '직접 적었어요',
        done: false
      }, ...prev.shopping]
    }));
    if (saved) showToast('장보기 메모에 추가했어요');
    return saved;
  };

  const handleToggleShopping = (id: string) => commit(prev => ({
    ...prev,
    shopping: prev.shopping.map(s => s.id === id ? { ...s, done: !s.done } : s)
  }));

  const handleRemoveShopping = (id: string) => commit(prev => ({
    ...prev,
    shopping: prev.shopping.filter(s => s.id !== id)
  }));

  const handleConvertShopping = (item: ShoppingItem) => {
    openNewRecord({
      name: item.name,
      category: item.category,
      date: getTodayISO(),
      cycleDays: 30,
      icon: item.icon,
      fromShoppingId: item.id
    });
  };

  if (!state) {
    const { raw } = snapshot;
    return (
      <main className="app-frame fixed inset-0 flex items-center justify-center p-5">
        <section className="tds-card max-w-[390px] p-6 space-y-4" role="alert">
          <h1 className="tds-t4 font-bold">기록을 열 수 없어요</h1>
          <p className="tds-t6">{snapshot.error}</p>
          {raw !== undefined && (
            <button className="tds-cta-btn w-full h-12 rounded-xl" onClick={() => downloadJSON(raw, 'original')}>
              원본 파일 내려받기
            </button>
          )}
          <button className="tds-press w-full h-12 rounded-xl" onClick={refresh}>다시 읽기</button>
        </section>
      </main>
    );
  }

  const handleExportJSON = () => {
    downloadJSON(JSON.stringify(state, null, 2), 'backup');
    showToast('백업 파일을 저장했어요');
  };

  const stock = currentStock(state.purchases);
  const remainingShoppingCount = state.shopping.filter((s) => !s.done).length;

  return (
    <div className="app-frame fixed inset-0 w-full h-full flex justify-center overflow-hidden">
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
          className="app-header shrink-0 h-[calc(52px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] px-5 flex items-center justify-between z-20 transition-[border-color] border-b"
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
          id="daystow-tab-panel"
          role="tabpanel"
          aria-labelledby={'dock-tab-' + activeTab}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 8)}
          className="tds-scroll flex-1 overflow-y-auto px-4 pt-1 pb-[calc(120px+env(safe-area-inset-bottom))]"
        >
          {activeTab === 'home' && (
            <HomeTab
              purchases={state.purchases}
              onOpenAdd={() => openNewRecord()}
              stock={stock}
              onRepurchase={repurchase}
              onSelectItem={selectItem}
              onGoSpending={() => handleSwitchTab('spending')}
            />
          )}

          {activeTab === 'pantry' && (
            <PantryTab
              purchases={stock}
              onStepQty={handleStepQty}
              onSelectItem={selectItem}
            />
          )}

          {activeTab === 'spending' && (
            <SpendingTab
              purchases={state.purchases}
              pastMonths={state.pastMonths}
              onSelectItem={selectItem}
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

        <BottomDock
          activeTab={activeTab}
          shoppingCount={remainingShoppingCount}
          darkMode={darkMode}
          scrollRef={scrollRef}
          onSelect={handleSwitchTab}
        />

        {saveError && (
          <div role="alert" className="fixed top-[calc(12px+env(safe-area-inset-top))] z-[70] w-[90%] max-w-[390px] self-center flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lg tds-t7"
            style={{ backgroundColor: 'var(--tds-toast-bg)', color: 'var(--tds-toast-text)' }}>
            <span className="flex-1">{saveError}</span>
            <button className="p-2" onClick={() => setSaveError(null)}>닫기</button>
          </div>
        )}

        {/* TDS Floating Bottom Toast */}
        {toastMsg && (
          <div
            role="status"
            className="tds-toast-anim pointer-events-none fixed bottom-[calc(78px+max(28px,env(safe-area-inset-bottom)))] left-1/2 z-50 px-4 py-2.5 rounded-full flex items-center gap-2 shadow-lg whitespace-nowrap"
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
          onClose={closePurchaseSheet}
          onSave={handleSavePurchase}
        />

        <ItemDetailSheet
          item={selectedItem}
          onClose={() => setSelectedId(null)}
          onDelete={handleDeletePurchase}
          onEdit={(item) => {
            setSelectedId(null);
            openNewRecord({ ...item });
          }}
          onRepurchase={stock.some(p => p.id === selectedId) ? repurchase : undefined}
        />

        <SettingsSheet
          open={settingsOpen}
          darkMode={darkMode}
          onClose={() => setSettingsOpen(false)}
          onToggleDark={handleToggleDark}
          onExportJSON={handleExportJSON}
        />
      </div>
    </div>
  );
}
