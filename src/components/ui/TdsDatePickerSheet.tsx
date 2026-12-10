import { useEffect, useState } from 'react';
import { addDaysISO, formatFullDate, getTodayISO, toISODate } from '../../utils/format';

interface TdsDateFieldProps {
  label: string;
  value: string; // YYYY-MM-DD
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (isoDate: string) => void;
}

export function TdsDateField({ label, value, open, onOpenChange, onChange }: TdsDateFieldProps) {
  const todayISO = getTodayISO();
  const [viewYear, setViewYear] = useState(() => Number(value.split('-')[0]) || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => Number(value.split('-')[1]) || new Date().getMonth() + 1);

  useEffect(() => {
    if (!open || !value) return;
    const [y, m] = value.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m);
    }
  }, [open, value]);

  const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
  const weekendColors: Record<number, string> = { 0: 'var(--tds-red500)', 6: 'var(--tds-blue500)' };

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth - 1 + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth() + 1);
  };

  const quickPicks = [
    { label: '오늘', iso: todayISO },
    { label: '어제', iso: addDaysISO(todayISO, -1) },
    { label: '2일 전', iso: addDaysISO(todayISO, -2) }
  ];

  const handleSelectDate = (iso: string) => {
    onChange(iso);
    onOpenChange(false);
  };

  return (
    <div className="tds-field-group">
      <span
        className="block tds-t7 font-medium mb-1.5 transition-colors"
        style={{ color: open ? 'var(--tds-blue500)' : 'var(--tds-grey700)' }}
      >
        {label}
      </span>

      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="tds-press w-full px-3.5 py-3 rounded-[14px] flex items-center justify-between gap-2 text-left transition-all"
        style={{
          backgroundColor: open ? 'var(--tds-surface)' : 'var(--tds-grey100)',
          boxShadow: open ? 'inset 0 0 0 1.5px var(--tds-blue500)' : 'inset 0 0 0 1.5px transparent',
          color: 'var(--tds-grey900)'
        }}
      >
        <span className="tds-t7 font-medium tds-num truncate">{formatFullDate(value)}</span>
        <svg
          className="w-4 h-4 shrink-0"
          style={{ color: open ? 'var(--tds-blue500)' : 'var(--tds-grey500)' }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      </button>

      {/* TDS Calendar Popup Sheet */}
      {open && (
        <div
          className="tds-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onOpenChange(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="구매한 날 선택"
            className="tds-popup-panel tds-scroll w-full max-w-[390px] max-h-full overflow-y-auto rounded-t-[26px] sm:rounded-[26px] pt-3 pb-[max(24px,env(safe-area-inset-bottom))] sm:pb-6 px-6 shadow-2xl"
            style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
          >
            <div className="w-9 h-1 rounded-full mx-auto mb-3 sm:hidden" style={{ backgroundColor: 'var(--tds-grey300)' }} />

            {/* Popup Header */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="tds-t4 font-bold">구매한 날 선택</h3>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="닫기"
                className="tds-press w-10 h-10 -mr-2 rounded-full flex items-center justify-center"
                style={{ color: 'var(--tds-grey600)' }}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Quick Date Chips */}
            <div className="flex gap-2 mb-4">
              {quickPicks.map((q) => {
                const active = value === q.iso;
                return (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => handleSelectDate(q.iso)}
                    className={`tds-press min-h-[34px] px-3.5 rounded-full tds-t7 ${active ? 'font-semibold' : 'font-medium'}`}
                    style={
                      active
                        ? { backgroundColor: 'var(--tds-blue50)', color: 'var(--tds-blue500)' }
                        : { backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }
                    }
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>

            {/* Month Selector */}
            <div className="flex items-center justify-between mb-3 px-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="이전 달"
                className="tds-press w-9 h-9 rounded-full flex items-center justify-center tds-t5"
                style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}
              >
                ‹
              </button>
              <span aria-live="polite" className="tds-t5 font-bold tds-num">
                {viewYear}년 {viewMonth}월
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="다음 달"
                className="tds-press w-9 h-9 rounded-full flex items-center justify-center tds-t5"
                style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}
              >
                ›
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 text-center tds-caption font-medium mb-1.5">
              {weekDays.map((w, idx) => (
                <div
                  key={w}
                  style={{
                    color: weekendColors[idx] ?? 'var(--tds-grey600)'
                  }}
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Fill six complete weeks so the month controls stay in place. */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 42 }, (_, idx) => {
                const date = new Date(viewYear, viewMonth - 1, idx + 1 - firstWeekday);
                const day = date.getDate();
                const month = date.getMonth() + 1;
                const iso = toISODate(date);
                const isOutsideMonth = month !== viewMonth;
                const showMonth = isOutsideMonth && (idx === 0 || day === 1);
                const isSelected = value === iso;
                const isToday = todayISO === iso;
                const dayColor = isOutsideMonth ? 'var(--tds-grey600)' : weekendColors[idx % 7] ?? 'var(--tds-grey900)';

                return (
                  <button
                    key={iso}
                    type="button"
                    aria-label={`${date.getFullYear()}년 ${month}월 ${day}일`}
                    aria-current={isToday ? 'date' : undefined}
                    onClick={() => handleSelectDate(iso)}
                    className={`tds-press h-10 rounded-[12px] flex flex-col items-center justify-center tds-t7 tds-num ${
                      isSelected ? 'font-bold tds-pop' : isToday ? 'font-semibold' : 'font-medium'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: 'var(--tds-blue500)', color: '#FFFFFF' }
                        : isToday
                          ? { backgroundColor: 'var(--tds-blue50)', color: 'var(--tds-blue500)' }
                          : { color: dayColor }
                    }
                  >
                    {showMonth && <span className="absolute inset-x-0 top-0 text-[10px] leading-none">{month}월</span>}
                    <span className="leading-[18px]">{day}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
