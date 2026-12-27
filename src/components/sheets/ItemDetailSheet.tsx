import type { PurchaseItem } from '../../types';
import { formatFullDate, formatWon, getDaysLeft } from '../../utils/format';
import { ItemIcon, StoreLogo } from '../ui/Icons';
import { useSheetDismiss } from '../ui/useSheetDismiss';

interface ItemDetailSheetProps {
  item: PurchaseItem | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onEdit: (item: PurchaseItem) => void;
  onRepurchase?: (item: PurchaseItem) => void;
}

export function ItemDetailSheet({ item, onClose, onDelete, onEdit, onRepurchase }: ItemDetailSheetProps) {
  const { backdropProps, panelProps, dismiss } = useSheetDismiss(Boolean(item), onClose);
  if (!item) return null;

  const daysLeft = getDaysLeft(item);

  return (
    <div
      {...backdropProps}
      className="tds-backdrop fixed inset-0 z-40 flex items-end justify-center"
    >
      <div
        {...panelProps}
        role="dialog"
        aria-modal="true"
        className="tds-sheet-panel w-full max-w-[430px] rounded-t-[26px] pt-3 pb-[max(24px,env(safe-area-inset-bottom))] px-6"
        style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
      >
        <div className="w-9 h-1 rounded-full mx-auto mb-3" style={{ backgroundColor: 'var(--tds-grey300)' }} />

        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--tds-grey100)' }}>
              <ItemIcon type={item.icon} className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <StoreLogo store={item.store} className="w-4 h-4" />
                <span className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                  {item.category} · {item.store}
                </span>
              </div>
              <h3 className="tds-t4 font-bold mt-0.5 leading-snug" style={{ color: 'var(--tds-grey900)' }}>
                {item.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label="닫기"
            className="tds-press w-11 h-11 -mr-2.5 -mt-1.5 rounded-full flex items-center justify-center shrink-0"
            style={{ color: 'var(--tds-grey600)' }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-3 mb-6 tds-t6">
          <div className="flex justify-between py-1">
            <span className="font-normal" style={{ color: 'var(--tds-grey600)' }}>결제한 금액</span>
            <span className="font-semibold tds-num" style={{ color: 'var(--tds-grey900)' }}>{formatWon(item.price)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="font-normal" style={{ color: 'var(--tds-grey600)' }}>구매한 날</span>
            <span className="font-medium tds-num" style={{ color: 'var(--tds-grey900)' }}>{formatFullDate(item.date)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="font-normal" style={{ color: 'var(--tds-grey600)' }}>{onRepurchase ? '보유 수량' : '이전 기록 수량'}</span>
            <span className="font-medium tds-num" style={{ color: 'var(--tds-grey900)' }}>{item.qty}개</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="font-normal" style={{ color: 'var(--tds-grey600)' }}>예상 교체 주기</span>
            <span className="font-medium" style={{ color: daysLeft <= 4 ? 'var(--tds-red500)' : 'var(--tds-blue500)' }}>
              {item.cycleDays}일 ({!onRepurchase ? '재구매 완료' : item.qty === 0 ? '소진 완료' : `${daysLeft}일 남음`})
            </span>
          </div>
          {item.memo && (
            <div className="p-3.5 rounded-[14px] tds-t7 font-normal" style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}>
              {item.memo}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          {onRepurchase && (
            <button
              type="button"
              onClick={() => onRepurchase(item)}
              className="tds-cta-btn w-full h-[52px] rounded-[14px] tds-t6 font-semibold"
            >
              다시 샀어요
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="tds-press h-[48px] rounded-[14px] tds-t6 font-medium"
              style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-grey700)' }}
            >
              내용 수정
            </button>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="tds-press h-[48px] rounded-[14px] tds-t6 font-medium"
              style={{ backgroundColor: 'var(--tds-grey100)', color: 'var(--tds-red500)' }}
            >
              지우기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
