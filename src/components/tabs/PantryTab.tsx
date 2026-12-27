import { useState } from 'react';
import { CATEGORIES } from '../../data/catalog';
import type { Category, PurchaseItem } from '../../types';
import { formatWon, getDaysLeft } from '../../utils/format';
import { ItemIcon } from '../ui/Icons';

interface PantryTabProps {
  purchases: PurchaseItem[];
  onStepQty: (id: string, delta: number) => void;
  onSelectItem: (item: PurchaseItem) => void;
}

export function PantryTab({ purchases, onStepQty, onSelectItem }: PantryTabProps) {
  const [selectedCat, setSelectedCat] = useState<'전체' | Category>('전체');
  const [query, setQuery] = useState('');

  const filterList: ('전체' | Category)[] = ['전체', ...CATEGORIES];

  const filtered = purchases
    .filter((item) => {
      const okCat = selectedCat === '전체' || item.category === selectedCat;
      const okQ = !query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase());
      return okCat && okQ;
    })
    .sort((a, b) => getDaysLeft(a) - getDaysLeft(b));

  return (
    <div className="space-y-3">
      <section className="tds-card p-6 tds-enter" style={{ ['--d' as string]: '0ms' }}>
        <h1 className="tds-t3 font-bold" style={{ color: 'var(--tds-grey900)' }}>
          우리 집 보관함
        </h1>
        <p className="tds-t7 font-normal mt-1" style={{ color: 'var(--tds-grey600)' }}>
          지금 {purchases.length}가지 생필품을 관리하고 있어요
        </p>

        {/* Search Field */}
        <div className="tds-field-box relative mt-4 flex items-center">
          <svg
            className="w-4 h-4 ml-3.5 shrink-0"
            style={{ color: 'var(--tds-grey500)' }}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="품목 이름으로 찾아보세요"
            className="w-full pl-2.5 pr-3 py-2.5 bg-transparent tds-t6 font-normal outline-none"
            style={{ color: 'var(--tds-grey900)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="검색어 지우기"
              className="w-6 h-6 mr-2 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--tds-grey300)', color: 'var(--tds-surface)' }}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Category Filter Chips */}
        <div className="flex gap-2 overflow-x-auto tds-scroll mt-3 py-1 px-0.5 -mx-0.5">
          {filterList.map((cat) => {
            const active = selectedCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`tds-press shrink-0 min-h-[36px] px-3.5 rounded-full tds-t7 ${active ? 'font-semibold' : 'font-medium'} transition-colors`}
                style={
                  active
                    ? { backgroundColor: 'var(--tds-grey900)', color: 'var(--tds-surface)' }
                    : { backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }
                }
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      <section className="tds-card px-6 py-5 tds-enter" style={{ ['--d' as string]: '50ms' }}>
        {filtered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="tds-t6 font-semibold" style={{ color: 'var(--tds-grey700)' }}>
              찾는 생필품이 없어요
            </p>
            <p className="tds-t7 font-normal mt-1" style={{ color: 'var(--tds-grey600)' }}>
              새로 구매한 품목을 기록해 보세요
            </p>
          </div>
        ) : (
          <div className="-mx-2">
            {filtered.map((item) => {
              const daysLeft = getDaysLeft(item);
              const badgeBg =
                daysLeft <= 4
                  ? 'var(--tds-red50)'
                  : daysLeft <= 10
                    ? 'var(--tds-orange50)'
                    : 'var(--tds-blue50)';
              const badgeFg =
                daysLeft <= 4
                  ? 'var(--tds-red500)'
                  : daysLeft <= 10
                    ? 'var(--tds-orange500)'
                    : 'var(--tds-blue500)';

              return (
                <div key={item.id} className="tds-list-row px-2 py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--tds-grey100)' }}
                    >
                      <ItemIcon type={item.icon} />
                    </div>
                    <div className="min-w-0">
                      <p className="tds-t6 font-semibold truncate" style={{ color: 'var(--tds-grey900)' }}>
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className="px-1.5 py-0.5 rounded-[5px] tds-caption font-medium"
                          style={{ backgroundColor: badgeBg, color: badgeFg }}
                        >
                          {item.qty === 0 ? '소진 완료' : daysLeft === 0 ? '소진 임박' : `${daysLeft}일 남음`}
                        </span>
                        <span className="tds-t7 font-normal tds-num" style={{ color: 'var(--tds-grey600)' }}>
                          {formatWon(item.price)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* 36px Accessible Stepper */}
                  <div
                    className="flex items-center gap-1 shrink-0 p-1 rounded-[12px]"
                    style={{ backgroundColor: 'var(--tds-grey100)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onStepQty(item.id, -1)}
                      aria-label={`${item.name} 수량 줄이기`}
                      disabled={item.qty === 0}
                      className="tds-press disabled:opacity-40 w-9 h-9 rounded-[8px] flex items-center justify-center tds-t5 font-medium"
                      style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey700)' }}
                    >
                      −
                    </button>
                    <span key={`${item.id}-${item.qty}`} className="tds-t6 font-semibold tds-num w-6 text-center tds-pop" style={{ color: 'var(--tds-grey900)' }}>
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onStepQty(item.id, 1)}
                      aria-label={`${item.name} 수량 늘리기`}
                      className="tds-press w-9 h-9 rounded-[8px] flex items-center justify-center tds-t5 font-medium"
                      style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
                    >
                      ＋
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
