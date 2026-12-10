import { useState } from 'react';
import { CATEGORY_BAR_COLORS } from '../../data/catalog';
import type { Category, MonthlySeed, PurchaseItem } from '../../types';
import { formatWon, getMonthKey } from '../../utils/format';
import { ItemIcon } from '../ui/Icons';

interface SpendingTabProps {
  purchases: PurchaseItem[];
  pastMonths: MonthlySeed[];
  onSelectItem: (item: PurchaseItem) => void;
}

export function SpendingTab({ purchases, pastMonths, onSelectItem }: SpendingTabProps) {
  const now = new Date();
  const [subTab, setSubTab] = useState<'calendar' | 'chart'>('calendar');
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1); // 1-12
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const [selectedBarIdx, setSelectedBarIdx] = useState(5);

  const viewMonthKey = getMonthKey(viewYear, viewMonth);

  const monthPurchases = purchases.filter((p) => p.date.startsWith(viewMonthKey));
  const monthTotal = monthPurchases.reduce((s, p) => s + p.price, 0);

  const prevDt = new Date(viewYear, viewMonth - 2, 1);
  const prevMonthKey = getMonthKey(prevDt.getFullYear(), prevDt.getMonth() + 1);
  const lastMonthAmount = purchases
    .filter((p) => p.date.startsWith(prevMonthKey))
    .reduce((s, p) => s + p.price, 0);
  const hasPrevMonthData = lastMonthAmount > 0;
  const diffFromLast = lastMonthAmount - monthTotal;

  // Build 6-month series purely from real recorded purchases
  const sixMonths = Array.from({ length: 6 }, (_, i) => {
    const offset = 5 - i;
    const dt = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = getMonthKey(dt.getFullYear(), dt.getMonth() + 1);
    const actual = purchases.filter((p) => p.date.startsWith(key)).reduce((s, p) => s + p.price, 0);
    const seeded = pastMonths.find((m) => m.monthKey === key)?.amount ?? 0;
    return { label: `${dt.getMonth() + 1}월`, amount: Math.max(actual, seeded) };
  });
  const maxBar = Math.max(...sixMonths.map((m) => m.amount), 1);
  const hasAnyChartData = sixMonths.some((m) => m.amount > 0);

  // Calendar grid computation
  const firstDayOfWeek = new Date(viewYear, viewMonth - 1, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

  const byDay: Record<number, PurchaseItem[]> = {};
  monthPurchases.forEach((p) => {
    const d = Number(p.date.split('-')[2]);
    if (!byDay[d]) byDay[d] = [];
    byDay[d].push(p);
  });

  const selectedDayItems = byDay[selectedDay] ?? [];
  const selectedDaySum = selectedDayItems.reduce((s, i) => s + i.price, 0);

  // Category breakdown (for viewed month, or all purchases if viewed month is empty)
  const breakdownSource = monthPurchases.length > 0 ? monthPurchases : purchases;
  const catSums = breakdownSource.reduce<Partial<Record<Category, number>>>((acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + p.price;
    return acc;
  }, {});
  const catEntries = (Object.entries(catSums) as [Category, number][]).sort((a, b) => b[1] - a[1]);
  const catTotal = catEntries.reduce((s, [, v]) => s + v, 0) || 1;

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth - 1 + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth() + 1);
    setSelectedDay(1);
  };

  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
  const isCurrentMonthView = viewYear === now.getFullYear() && viewMonth === now.getMonth() + 1;

  return (
    <div className="space-y-3">
      {/* Top Card */}
      <section className="tds-card p-6 tds-enter" style={{ ['--d' as string]: '0ms' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="이전 달"
              className="tds-press w-8 h-8 -ml-2 rounded-full flex items-center justify-center tds-t5"
              style={{ color: 'var(--tds-grey600)' }}
            >
              ‹
            </button>
            <span className="tds-t7 font-medium" style={{ color: 'var(--tds-grey600)' }}>
              {viewYear}년 {viewMonth}월 생필품 소비
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="다음 달"
              className="tds-press w-8 h-8 rounded-full flex items-center justify-center tds-t5"
              style={{ color: 'var(--tds-grey600)' }}
            >
              ›
            </button>
          </div>
        </div>

        <p className="tds-t2 font-bold tds-num mt-1" style={{ color: 'var(--tds-grey900)' }}>
          {formatWon(monthTotal)}
        </p>

        {hasPrevMonthData && (
          <p
            className="tds-t7 font-medium mt-1"
            style={{ color: diffFromLast >= 0 ? 'var(--tds-green500)' : 'var(--tds-red500)' }}
          >
            {diffFromLast >= 0 ? (
              <>
                지난달보다 <span className="tds-num">{formatWon(diffFromLast)}</span> 덜 썼어요
              </>
            ) : (
              <>
                지난달보다 <span className="tds-num">{formatWon(Math.abs(diffFromLast))}</span> 더 썼어요
              </>
            )}
          </p>
        )}

        {/* TDS Segmented Control */}
        <div className="tds-segment-track grid grid-cols-2 mt-4">
          <button
            type="button"
            onClick={() => setSubTab('calendar')}
            className={`tds-press min-h-[38px] tds-t7 transition-all ${
              subTab === 'calendar' ? 'font-semibold tds-segment-active' : 'font-medium'
            }`}
            style={subTab === 'calendar' ? undefined : { color: 'var(--tds-grey600)' }}
          >
            달력으로 보기
          </button>
          <button
            type="button"
            onClick={() => setSubTab('chart')}
            className={`tds-press min-h-[38px] tds-t7 transition-all ${
              subTab === 'chart' ? 'font-semibold tds-segment-active' : 'font-medium'
            }`}
            style={subTab === 'chart' ? undefined : { color: 'var(--tds-grey600)' }}
          >
            월별 분석
          </button>
        </div>
      </section>

      {subTab === 'calendar' ? (
        <>
          {/* Calendar Grid */}
          <section className="tds-card px-5 py-5 tds-enter" style={{ ['--d' as string]: '50ms' }}>
            <div className="grid grid-cols-7 text-center tds-caption font-medium mb-2" style={{ color: 'var(--tds-grey600)' }}>
              {weekDays.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                <div key={`empty-${idx}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, idx) => {
                const d = idx + 1;
                const hasItems = Boolean(byDay[d]);
                const active = selectedDay === d;
                const isToday = isCurrentMonthView && d === now.getDate();

                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    aria-label={`${viewMonth}월 ${d}일`}
                    className="tds-press h-11 rounded-[12px] flex flex-col items-center justify-center transition-colors"
                    style={
                      active
                        ? { backgroundColor: 'var(--tds-blue500)', color: '#FFFFFF' }
                        : isToday
                          ? { backgroundColor: 'var(--tds-blue50)', color: 'var(--tds-blue500)' }
                          : { color: 'var(--tds-grey900)' }
                    }
                  >
                    <span className={`tds-t7 tds-num ${active || isToday ? 'font-semibold' : 'font-medium'}`}>{d}</span>
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-0.5"
                      style={{
                        backgroundColor: hasItems ? (active ? '#FFFFFF' : 'var(--tds-blue500)') : 'transparent'
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Day Items */}
          <section className="tds-card px-6 py-5 tds-enter" style={{ ['--d' as string]: '95ms' }}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="tds-t5 font-semibold" style={{ color: 'var(--tds-grey900)' }}>
                {viewMonth}월 {selectedDay}일
              </h2>
              <span className="tds-t6 font-semibold tds-num" style={{ color: 'var(--tds-blue500)' }}>
                {formatWon(selectedDaySum)}
              </span>
            </div>

            {selectedDayItems.length === 0 ? (
              <p className="tds-t7 font-normal py-2" style={{ color: 'var(--tds-grey600)' }}>
                이날은 구매한 생필품이 없어요
              </p>
            ) : (
              <div className="-mx-2">
                {selectedDayItems.map((item) => (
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
                        <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                          {item.store}
                        </p>
                      </div>
                    </div>
                    <span className="tds-t6 font-semibold tds-num shrink-0" style={{ color: 'var(--tds-grey900)' }}>
                      {formatWon(item.price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          {/* 6-Month Bar Chart */}
          <section className="tds-card p-6 tds-enter" style={{ ['--d' as string]: '50ms' }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="tds-t7 font-medium" style={{ color: 'var(--tds-grey600)' }}>
                  {sixMonths[selectedBarIdx]?.label} 지출
                </p>
                <p className="tds-t4 font-bold tds-num mt-0.5" style={{ color: 'var(--tds-grey900)' }}>
                  {formatWon(sixMonths[selectedBarIdx]?.amount ?? 0)}
                </p>
              </div>
              <span
                className="px-2.5 py-1 rounded-[8px] tds-caption font-medium"
                style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}
              >
                최근 6개월
              </span>
            </div>

            <div className="h-36 flex items-end justify-between gap-2.5 pt-2">
              {sixMonths.map((m, idx) => {
                const hPct = hasAnyChartData && m.amount > 0 ? Math.max(14, Math.round((m.amount / maxBar) * 100)) : 8;
                const active = idx === selectedBarIdx;
                return (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => setSelectedBarIdx(idx)}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <div
                      className="tds-bar w-full max-w-[30px] rounded-[8px] transition-colors"
                      style={{
                        ['--d' as string]: `${idx * 45}ms`,
                        height: `${hPct}%`,
                        backgroundColor: active && m.amount > 0 ? 'var(--tds-blue500)' : 'var(--tds-grey200)'
                      }}
                    />
                    <span
                      className={`tds-caption ${active ? 'font-semibold' : 'font-medium'}`}
                      style={{ color: active ? 'var(--tds-grey900)' : 'var(--tds-grey600)' }}
                    >
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Category Breakdown */}
          <section className="tds-card p-6 tds-enter" style={{ ['--d' as string]: '95ms' }}>
            <h2 className="tds-t5 font-semibold mb-3" style={{ color: 'var(--tds-grey900)' }}>
              어디에 가장 많이 썼나요
            </h2>

            {catEntries.length === 0 ? (
              <p className="tds-t7 font-normal py-2" style={{ color: 'var(--tds-grey600)' }}>
                구매 기록을 남기면 카테고리별 비중을 보여드려요
              </p>
            ) : (
              <>
                <div className="h-2.5 rounded-full overflow-hidden flex gap-0.5 mb-4">
                  {catEntries.map(([cat, sum]) => (
                    <div
                      key={cat}
                      style={{
                        width: `${Math.round((sum / catTotal) * 100)}%`,
                        backgroundColor: CATEGORY_BAR_COLORS[cat]
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-3">
                  {catEntries.map(([cat, sum]) => {
                    const pct = Math.round((sum / catTotal) * 100);
                    return (
                      <div key={cat} className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CATEGORY_BAR_COLORS[cat] }} />
                          <span className="tds-t6 font-medium" style={{ color: 'var(--tds-grey800)' }}>
                            {cat}
                          </span>
                          <span className="tds-t7 font-normal tds-num" style={{ color: 'var(--tds-grey600)' }}>
                            {pct}%
                          </span>
                        </div>
                        <span className="tds-t6 font-semibold tds-num" style={{ color: 'var(--tds-grey900)' }}>
                          {formatWon(sum)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
