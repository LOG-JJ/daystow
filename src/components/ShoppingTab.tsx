import { useState } from 'react';
import type { ShoppingItem } from '../types';
import { formatWon } from '../utils/format';

interface ShoppingTabProps {
  items: ShoppingItem[];
  onAdd: (name: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onConvertToPurchase: (item: ShoppingItem) => void;
}

export function ShoppingTab({ items, onAdd, onToggle, onRemove, onConvertToPurchase }: ShoppingTabProps) {
  const [text, setText] = useState('');

  const remaining = items.filter((i) => !i.done);
  const estTotal = remaining.reduce((sum, i) => sum + i.estPrice, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setText('');
  };

  return (
    <div className="space-y-3">
      <section className="tds-card p-6 tds-enter" style={{ ['--d' as string]: '0ms' }}>
        <h1 className="tds-t3 font-bold" style={{ color: 'var(--tds-grey900)' }}>
          장보기 메모
        </h1>
        <p className="tds-t7 font-normal mt-1" style={{ color: 'var(--tds-grey600)' }}>
          남은 {remaining.length}개 · 예상 금액{' '}
          <span className="font-semibold tds-num" style={{ color: 'var(--tds-grey900)' }}>
            {formatWon(estTotal)}
          </span>
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="tds-field-box flex-1">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="필요한 생필품을 적어두세요"
              className="w-full px-3.5 py-2.5 bg-transparent tds-t6 font-normal outline-none"
              style={{ color: 'var(--tds-grey900)' }}
            />
          </div>
          <button
            type="submit"
            disabled={!text.trim()}
            className="tds-cta-btn px-4 min-h-[44px] rounded-[12px] tds-t6 font-semibold shrink-0"
          >
            추가
          </button>
        </form>
      </section>

      <section className="tds-card px-6 py-5 tds-enter" style={{ ['--d' as string]: '50ms' }}>
        {items.length === 0 ? (
          <div className="py-10 text-center">
            <p className="tds-t6 font-semibold" style={{ color: 'var(--tds-grey700)' }}>
              장보기 메모가 비어 있어요
            </p>
            <p className="tds-t7 font-normal mt-1" style={{ color: 'var(--tds-grey600)' }}>
              필요한 생필품을 미리 적어두면 잊지 않아요
            </p>
          </div>
        ) : (
          <div className="-mx-2">
            {items.map((item) => (
              <div key={item.id} className="tds-list-row px-2 py-3 flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggle(item.id)}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                >
                  <div
                    key={item.done ? 'checked' : 'unchecked'}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      item.done ? 'tds-pop' : ''
                    }`}
                    style={
                      item.done
                        ? { backgroundColor: 'var(--tds-blue500)', borderColor: 'var(--tds-blue500)' }
                        : { borderColor: 'var(--tds-grey300)' }
                    }
                  >
                    {item.done && (
                      <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path className="tds-check-mini" d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`tds-t6 font-semibold truncate ${item.done ? 'line-through opacity-50' : ''}`}
                      style={{ color: 'var(--tds-grey900)' }}
                    >
                      {item.name}
                    </p>
                    <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                      {item.hint} · <span className="tds-num">{formatWon(item.estPrice)}</span>
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {item.done && (
                    <button
                      type="button"
                      onClick={() => onConvertToPurchase(item)}
                      className="tds-press min-h-[36px] px-3 rounded-[10px] tds-t7 font-semibold"
                      style={{ backgroundColor: 'var(--tds-blue50)', color: 'var(--tds-blue500)' }}
                    >
                      기록하기
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`${item.name} 삭제`}
                    className="tds-press w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ color: 'var(--tds-grey500)' }}
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
