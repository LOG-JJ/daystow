import { useLayoutEffect, useState, type ChangeEvent } from 'react';
import { CATEGORIES, CATEGORY_ICON_CHOICES, STORE_DESCRIPTIONS, STORES, getCategoryIcon } from '../../data/catalog';
import type { Category, ItemIconType, PurchaseItem } from '../../types';
import { formatWon, getTodayISO } from '../../utils/format';
import { ItemIcon, StoreLogo } from '../ui/Icons';
import { TdsDateField } from '../ui/TdsDatePickerSheet';
import { TdsSelectField, type SelectOption } from '../ui/TdsSelectSheet';
import { usePurchaseSheetDismiss } from './usePurchaseSheetDismiss';

export interface PurchaseDraft {
  id?: string;
  name?: string;
  category?: Category;
  price?: number;
  date?: string;
  store?: string;
  qty?: number;
  cycleDays?: number;
  icon?: ItemIconType;
  memo?: string;
  fromShoppingId?: string;
}

interface AddPurchaseSheetProps {
  open: boolean;
  initialDraft: PurchaseDraft | null;
  onClose: () => void;
  onSave: (item: Omit<PurchaseItem, 'id'>, editId?: string, fromShoppingId?: string) => void;
}

const PRESETS: { label: string; name: string; category: Category; price: number; cycleDays: number; icon: ItemIconType }[] = [
  { label: '화장지 30롤', name: '화장지 30롤', category: '욕실·세탁', price: 21900, cycleDays: 45, icon: 'tissue' },
  { label: '세탁세제', name: '세탁세제 2.7L', category: '욕실·세탁', price: 16900, cycleDays: 40, icon: 'detergent' },
  { label: '쌀 20kg', name: '쌀 20kg', category: '식료품', price: 59900, cycleDays: 60, icon: 'rice' },
  { label: '주방세제', name: '주방세제 1.2L', category: '주방', price: 7900, cycleDays: 35, icon: 'dish' }
];

const CATEGORY_DESCRIPTIONS: Record<Category, string> = {
  '욕실·세탁': '화장지, 세탁세제, 샴푸, 치약 등',
  주방: '주방세제, 키친타월, 수세미, 지퍼백 등',
  식료품: '생수, 쌀, 우유, 커피 등 반복 구매 식품',
  생활잡화: '물티슈, 건전지, 청소용품 등'
};

const DEFAULT_CATEGORY: Category = '욕실·세탁';

function groupPrice(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function AddPurchaseSheet({ open, initialDraft, onClose, onSave }: AddPurchaseSheetProps) {
  const [name, setName] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState<Category>(DEFAULT_CATEGORY);
  const [store, setStore] = useState('쿠팡');
  const [customStore, setCustomStore] = useState('');
  const [qty, setQty] = useState(1);
  const [qtyPulse, setQtyPulse] = useState(0);
  const [cycleDays, setCycleDays] = useState(30);
  const [icon, setIcon] = useState(() => getCategoryIcon(DEFAULT_CATEGORY));
  const [memo, setMemo] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Custom TDS Popup states
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [catPickerOpen, setCatPickerOpen] = useState(false);
  const [storePickerOpen, setStorePickerOpen] = useState(false);
  const { backdropRef, panelRef, scrollRef, closing, dismiss } = usePurchaseSheetDismiss(
    open,
    !submitting && !datePickerOpen && !catPickerOpen && !storePickerOpen,
    onClose
  );

  useLayoutEffect(() => {
    if (!open) return;
    const d = initialDraft;
    const cat = d?.category ?? DEFAULT_CATEGORY;
    setName(d?.name ?? '');
    setPriceStr(d?.price && d.price > 0 ? String(d.price) : '');
    setDate(d?.date ?? getTodayISO());
    setCategory(cat);
    if (d?.store && !STORES.includes(d.store)) {
      setStore('직접 입력');
      setCustomStore(d.store);
    } else {
      setStore(d?.store ?? '쿠팡');
      setCustomStore('');
    }
    setQty(d?.qty ?? 1);
    setCycleDays(d?.cycleDays ?? 30);
    setIcon(getCategoryIcon(cat, d?.icon));
    setMemo(d?.memo ?? '');
    setTouched(false);
    setSubmitting(false);
    setDatePickerOpen(false);
    setCatPickerOpen(false);
    setStorePickerOpen(false);
  }, [open, initialDraft]);

  if (!open) return null;

  const isEdit = Boolean(initialDraft?.id);
  const priceNum = Number(priceStr);
  const nameValid = name.trim().length > 0;
  const priceValid = Number.isSafeInteger(priceNum) && priceNum > 0;
  const formValid = nameValid && priceValid;

  const showNameError = touched && !nameValid;
  const showPriceError = touched && !priceValid;

  const handlePriceChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const digits = input.value.replace(/\D/g, '');
    const formatted = groupPrice(digits);

    if (formatted !== input.value) {
      const beforeCursor = input.value.slice(0, input.selectionStart ?? input.value.length);
      const digitsBeforeCursor = beforeCursor.replace(/\D/g, '').length;
      let cursor = 0;
      for (let count = 0; count < digitsBeforeCursor; cursor++) {
        if (formatted[cursor] !== ',') count++;
      }
      // Move past a comma that was just deleted in place so Delete can reach the next digit.
      const inputType = (event.nativeEvent as InputEvent).inputType;
      if (digits === priceStr && formatted[cursor] === ',' && inputType === 'deleteContentForward') cursor++;
      input.value = formatted;
      input.setSelectionRange(cursor, cursor);
    }

    setPriceStr(digits);
  };

  const categoryOptions: SelectOption<Category>[] = CATEGORIES.map((c) => ({
    value: c,
    label: c,
    description: CATEGORY_DESCRIPTIONS[c],
    leading: (
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: 'var(--tds-grey100)' }}
      >
        <ItemIcon type={getCategoryIcon(c)} className="w-5 h-5" />
      </div>
    )
  }));

  const storeOptions: SelectOption<string>[] = STORES.map((s) => ({
    value: s,
    label: s,
    description: STORE_DESCRIPTIONS[s],
    leading: <StoreLogo store={s} className="w-9 h-9" />,
    triggerLeading: <StoreLogo store={s} className="w-5 h-5" />
  }));

  const ctaText = () => {
    if (submitting) return '저장하고 있어요';
    if (formValid) return isEdit ? `${formatWon(priceNum)}으로 수정하기` : `${formatWon(priceNum)} 기록하기`;
    if (!nameValid && !priceValid) return '품목과 금액을 입력해 주세요';
    if (!nameValid) return '품목 이름을 입력해 주세요';
    return '결제 금액을 입력해 주세요';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!formValid || submitting || closing) return;

    setSubmitting(true);
    const resolvedStore = store === '직접 입력' ? (customStore.trim() || '기타') : store;

    window.setTimeout(() => {
      onSave(
        {
          name: name.trim(),
          category,
          price: priceNum,
          date: date || getTodayISO(),
          store: resolvedStore,
          qty,
          cycleDays,
          icon,
          memo: memo.trim() || undefined
        },
        initialDraft?.id,
        initialDraft?.fromShoppingId
      );
      setSubmitting(false);
    }, 320);
  };

  return (
    <div
      ref={backdropRef}
      data-closing={closing || undefined}
      className="purchase-sheet-backdrop tds-backdrop fixed inset-0 z-40 flex items-end justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) dismiss();
      }}
    >
      <div
        ref={panelRef}
        inert={closing}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-sheet-title"
        className="purchase-sheet-panel tds-sheet-panel w-full max-w-[430px] rounded-t-[26px] pt-3 max-h-[90dvh] flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
      >
        <div className="w-9 h-1 rounded-full mx-auto mb-3 shrink-0" style={{ backgroundColor: 'var(--tds-grey300)' }} />

        {/* Header */}
        <div className="px-6 flex items-start justify-between pb-3 shrink-0">
          <div>
            <h2 id="add-sheet-title" className="tds-t4 font-bold">
              {isEdit ? '구매 기록 수정하기' : '무엇을 샀나요?'}
            </h2>
            <p className="tds-t7 font-normal mt-0.5" style={{ color: 'var(--tds-grey600)' }}>
              날짜와 금액을 남기면 다음 주기를 알려드려요
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            disabled={submitting}
            aria-label="닫기"
            className="tds-press w-11 h-11 -mr-2.5 -mt-1.5 rounded-full flex items-center justify-center"
            style={{ color: 'var(--tds-grey600)' }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div ref={scrollRef} className="tds-scroll overflow-y-auto overscroll-y-none px-6 pb-5 space-y-5 flex-1">
            {/* Quick Presets */}
            {!isEdit && (
              <div>
                <p className="tds-t7 font-medium mb-2" style={{ color: 'var(--tds-grey600)' }}>
                  자주 사는 생필품
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setName(p.name);
                        setCategory(p.category);
                        setPriceStr(String(p.price));
                        setCycleDays(p.cycleDays);
                        setIcon(getCategoryIcon(p.category, p.icon));
                      }}
                      className="tds-press min-h-[36px] px-3.5 rounded-full tds-t7 font-medium"
                      style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Item Name */}
            <div className={`tds-field-group ${showNameError ? 'has-error' : ''}`}>
              <label htmlFor="ds-name" className="tds-field-label block tds-t7 font-medium mb-1.5 transition-colors" style={{ color: 'var(--tds-grey700)' }}>
                품목 이름
              </label>
              <div className={`tds-field-box flex items-center pr-2 ${showNameError ? 'has-error' : ''}`}>
                <input
                  id="ds-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="예: 크리넥스 화장지 30롤"
                  className="w-full pl-4 pr-2 py-3 bg-transparent tds-t6 font-medium outline-none"
                  style={{ color: 'var(--tds-grey900)' }}
                />
                {name && (
                  <button
                    type="button"
                    aria-label="품목 이름 지우기"
                    onClick={() => setName('')}
                    className="tds-press w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--tds-grey300)', color: 'var(--tds-surface)' }}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
              {showNameError && (
                <p className="mt-1.5 tds-caption font-medium" style={{ color: 'var(--tds-red500)' }}>
                  품목 이름을 입력해 주세요
                </p>
              )}
            </div>

            {/* Price & Custom TDS Calendar Date Popup */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`tds-field-group ${showPriceError ? 'has-error' : ''}`}>
                <label htmlFor="ds-price" className="tds-field-label block tds-t7 font-medium mb-1.5 transition-colors" style={{ color: 'var(--tds-grey700)' }}>
                  결제 금액
                </label>
                <div className={`tds-field-box flex items-center pr-3.5 ${showPriceError ? 'has-error' : ''}`}>
                  <input
                    id="ds-price"
                    type="text"
                    inputMode="numeric"
                    value={groupPrice(priceStr)}
                    onChange={handlePriceChange}
                    onBlur={() => setTouched(true)}
                    placeholder="0"
                    className="w-full pl-4 pr-1 py-3 bg-transparent tds-t6 font-semibold tds-num outline-none"
                    style={{ color: 'var(--tds-grey900)' }}
                  />
                  <span className="tds-t6 font-medium shrink-0" style={{ color: 'var(--tds-grey600)' }}>
                    원
                  </span>
                </div>
                {showPriceError && (
                  <p className="mt-1.5 tds-caption font-medium" style={{ color: 'var(--tds-red500)' }}>
                    {priceNum > 0 ? '입력할 수 있는 금액 범위를 넘었어요' : '1원 이상 입력해 주세요'}
                  </p>
                )}
              </div>

              <TdsDateField
                label="구매한 날"
                value={date}
                open={datePickerOpen}
                onOpenChange={setDatePickerOpen}
                onChange={setDate}
              />
            </div>

            {/* Custom TDS Dropdowns: Category & Store */}
            <div className="grid grid-cols-2 gap-3">
              <TdsSelectField
                label="카테고리"
                sheetTitle="카테고리 선택"
                value={category}
                options={categoryOptions}
                open={catPickerOpen}
                onOpenChange={setCatPickerOpen}
                onChange={(next) => {
                  setCategory(next);
                  setIcon((current) => getCategoryIcon(next, current));
                }}
              />

              <TdsSelectField
                label="어디서 샀나요"
                sheetTitle="구매처 선택"
                value={store}
                options={storeOptions}
                open={storePickerOpen}
                onOpenChange={setStorePickerOpen}
                onChange={setStore}
              />
            </div>

            {store === '직접 입력' && (
              <div className="tds-field-group tds-enter" style={{ ['--d' as string]: '0ms' }}>
                <label htmlFor="ds-custom-store" className="tds-field-label block tds-t7 font-medium mb-1.5" style={{ color: 'var(--tds-grey700)' }}>
                  구매처 이름
                </label>
                <div className="tds-field-box">
                  <input
                    id="ds-custom-store"
                    type="text"
                    value={customStore}
                    onChange={(e) => setCustomStore(e.target.value)}
                    placeholder="예: 올리브영, 네이버쇼핑"
                    className="w-full px-4 py-3 bg-transparent tds-t6 font-medium outline-none"
                    style={{ color: 'var(--tds-grey900)' }}
                  />
                </div>
              </div>
            )}

            <div role="group" aria-labelledby="purchase-icon-label">
              <p id="purchase-icon-label" className="tds-t7 font-medium mb-2" style={{ color: 'var(--tds-grey700)' }}>
                아이콘 선택
              </p>
              <div className="grid grid-cols-4 gap-2">
                {CATEGORY_ICON_CHOICES[category].map((choice) => {
                  const selected = icon === choice.type;
                  return (
                    <button
                      key={choice.type}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setIcon(choice.type)}
                      className="tds-press flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] px-0.5 py-2"
                      style={{
                        backgroundColor: selected ? 'var(--tds-blue50)' : 'var(--tds-grey100)',
                        boxShadow: selected ? 'inset 0 0 0 1.5px var(--tds-blue500)' : 'inset 0 0 0 1.5px transparent'
                      }}
                    >
                      <ItemIcon type={choice.type} className="w-6 h-6" />
                      <span
                        className={`text-center text-[11.5px] leading-[14px] ${selected ? 'font-semibold' : 'font-medium'}`}
                        style={{ color: selected ? 'var(--tds-blue500)' : 'var(--tds-grey600)' }}
                      >
                        {choice.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Cycle */}
            <div className="p-4 rounded-[16px] space-y-4" style={{ backgroundColor: 'var(--tds-grey100)' }}>
              <div className="flex items-center justify-between">
                <span className="tds-t7 font-medium" style={{ color: 'var(--tds-grey700)' }}>
                  구매 수량
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="수량 줄이기"
                    onClick={() => {
                      setQty((q) => Math.max(1, q - 1));
                      setQtyPulse((n) => n + 1);
                    }}
                    className="tds-press w-9 h-9 rounded-[9px] flex items-center justify-center tds-t5 font-medium"
                    style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey700)' }}
                  >
                    −
                  </button>
                  <span key={qtyPulse} className="tds-t6 font-semibold tds-num w-6 text-center tds-pop">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="수량 늘리기"
                    onClick={() => {
                      setQty((q) => q + 1);
                      setQtyPulse((n) => n + 1);
                    }}
                    className="tds-press w-9 h-9 rounded-[9px] flex items-center justify-center tds-t5 font-medium"
                    style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
                  >
                    ＋
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="tds-t7 font-medium" style={{ color: 'var(--tds-grey700)' }}>
                    1개당 보통 얼마나 쓰나요?
                  </span>
                  <span className="tds-t7 font-semibold" style={{ color: 'var(--tds-blue500)' }}>
                    {cycleDays}일마다 사요
                  </span>
                </div>
                <input
                  type="range"
                  min="7"
                  max="120"
                  value={cycleDays}
                  onChange={(e) => setCycleDays(Number(e.target.value))}
                  className="w-full accent-[#3182F6]"
                />
              </div>
            </div>

            {/* Optional Memo */}
            <div className="tds-field-group">
              <label htmlFor="ds-memo" className="tds-field-label block tds-t7 font-medium mb-1.5" style={{ color: 'var(--tds-grey700)' }}>
                메모 (선택)
              </label>
              <div className="tds-field-box">
                <input
                  id="ds-memo"
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="예: 로켓와우 할인, 다음엔 대용량으로"
                  className="w-full px-4 py-3 bg-transparent tds-t6 font-normal outline-none"
                  style={{ color: 'var(--tds-grey900)' }}
                />
              </div>
            </div>
          </div>

          {/* FixedBottomCTA */}
          <div
            className="shrink-0 px-6 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] border-t"
            style={{ backgroundColor: 'var(--tds-surface)', borderColor: 'var(--tds-grey200)' }}
          >
            <button
              type="submit"
              disabled={!formValid || submitting}
              className="tds-cta-btn w-full h-[54px] rounded-[16px] tds-t5 font-semibold flex items-center justify-center gap-2"
            >
              {submitting && <span className="tds-spinner" />}
              <span>{ctaText()}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
