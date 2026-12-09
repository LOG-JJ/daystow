import { useEffect, useState } from 'react';
import type { PurchaseItem } from '../types';
import { formatShortDate, formatWon, getDaysLeft, getMonthKey } from '../utils/format';
import { ItemIcon } from './Icons';

interface HomeTabProps {
  purchases: PurchaseItem[];
  budget: number;
  onOpenAdd: () => void;
  onRepurchase: (item: PurchaseItem) => void;
  onSelectItem: (item: PurchaseItem) => void;
  onGoSpending: () => void;
}

export function HomeTab({
  purchases,
  budget,
  onOpenAdd,
  onRepurchase,
  onSelectItem,
  onGoSpending
}: HomeTabProps) {
  const now = new Date();
  const currentMonthKey = getMonthKey(now.getFullYear(), now.getMonth() + 1);
  const currentMonthLabel = `${now.getMonth() + 1}월`;

  const monthTotal = purchases
    .filter((p) => p.date.startsWith(currentMonthKey))
    .reduce((sum, p) => sum + p.price, 0);

  const [displayTotal, setDisplayTotal] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 460;
    let rafId = 0;

    const tick = (t: number) => {
      const progress = Math.min((t - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayTotal(Math.round(monthTotal * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [monthTotal]);

  const remain = Math.max(0, budget - monthTotal);
  const over = monthTotal > budget ? monthTotal - budget : 0;
  const pct = Math.min(100, Math.round((monthTotal / Math.max(1, budget)) * 100));

  const urgentItems = [...purchases]
    .map((item) => ({ item, daysLeft: getDaysLeft(item) }))
    .filter(({ daysLeft }) => daysLeft <= 10)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const recentItems = [...purchases]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <div className="space-y-3">
      {/* Card 1: Monthly Spending Summary + Single Primary CTA */}
      <section className="tds-card p-6 tds-enter" style={{ ['--d' as string]: '0ms' }}>
        <div className="flex items-center justify-between">
          <span className="tds-t7 font-medium" style={{ color: 'var(--tds-grey600)' }}>
            {currentMonthLabel}에 쓴 생필품
          </span>
          <button
            type="button"
            onClick={onGoSpending}
            className="tds-press py-1 -mr-1 px-1 tds-t7 font-medium"
            style={{ color: 'var(--tds-grey600)' }}
          >
            내역 보기 ›
          </button>
        </div>

        <div className="mt-1">
          <span className="tds-t2 font-bold tds-num" style={{ color: 'var(--tds-grey900)' }}>
            {formatWon(displayTotal)}
          </span>
        </div>

        <p className="mt-1.5 tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
          {over > 0 ? (
            <>
              이번 달 예산을{' '}
              <span className="font-semibold tds-num" style={{ color: 'var(--tds-red500)' }}>
                {formatWon(over)}
              </span>{' '}
              넘겼어요
            </>
          ) : (
            <>
              이번 달 예산이{' '}
              <span className="font-semibold tds-num" style={{ color: 'var(--tds-blue500)' }}>
                {formatWon(remain)}
              </span>{' '}
              남았어요
            </>
          )}
        </p>

        <div className="mt-4 h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--tds-grey100)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              backgroundColor: over > 0 ? 'var(--tds-red500)' : 'var(--tds-blue500)'
            }}
          />
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="tds-cta-btn mt-5 w-full h-[50px] rounded-[14px] tds-t6 font-semibold"
        >
          생필품 구매 기록하기
        </button>
      </section>

      {/* Card 2: Soon Out of Stock */}
      {urgentItems.length > 0 && (
        <section className="tds-card px-6 py-5 tds-enter" style={{ ['--d' as string]: '50ms' }}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="tds-t5 font-semibold" style={{ color: 'var(--tds-grey900)' }}>
              곧 다 떨어져요
            </h2>
            <span
              className="px-2 py-0.5 rounded-[6px] tds-caption font-semibold tds-num"
              style={{ backgroundColor: 'var(--tds-red50)', color: 'var(--tds-red500)' }}
            >
              {urgentItems.length}개
            </span>
          </div>

          <div className="-mx-2">
            {urgentItems.map(({ item, daysLeft }) => (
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
                    <p
                      className="tds-t7 font-medium"
                      style={{ color: daysLeft <= 4 ? 'var(--tds-red500)' : 'var(--tds-orange500)' }}
                    >
                      {daysLeft === 0 ? '오늘 다 떨어질 때가 됐어요' : `${daysLeft}일 뒤에 떨어져요`}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRepurchase(item)}
                  className="tds-press shrink-0 min-h-[36px] px-3 rounded-[10px] tds-t7 font-medium"
                  style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}
                >
                  다시 샀어요
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Card 3: Recent Purchases */}
      <section className="tds-card px-6 py-5 tds-enter" style={{ ['--d' as string]: '100ms' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="tds-t5 font-semibold" style={{ color: 'var(--tds-grey900)' }}>
            최근 구매 내역
          </h2>
          <button
            type="button"
            onClick={onGoSpending}
            className="tds-press py-1 -mr-1 px-1 tds-t7 font-medium"
            style={{ color: 'var(--tds-grey600)' }}
          >
            전체 ›
          </button>
        </div>

        {recentItems.length === 0 ? (
          <div className="py-8 text-center">
            <p className="tds-t6 font-medium" style={{ color: 'var(--tds-grey700)' }}>
              아직 기록한 생필품이 없어요
            </p>
            <p className="tds-t7 font-normal mt-1" style={{ color: 'var(--tds-grey600)' }}>
              첫 구매를 기록해 서랍에 넣어보세요
            </p>
          </div>
        ) : (
          <div className="-mx-2">
            {recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="tds-list-row w-full px-2 py-3 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3.5 min-w-0">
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
                    <p className="tds-t7 font-normal truncate" style={{ color: 'var(--tds-grey600)' }}>
                      <span className="tds-num">{formatShortDate(item.date)}</span> · {item.store}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="tds-t6 font-semibold tds-num" style={{ color: 'var(--tds-grey900)' }}>
                    {formatWon(item.price)}
                  </p>
                  <p className="tds-caption font-normal" style={{ color: 'var(--tds-grey600)' }}>
                    {item.cycleDays}일 주기
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
