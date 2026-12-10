import type { ReactNode } from 'react';
import { useSheetDismiss } from './useSheetDismiss';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  leading?: ReactNode;
  triggerLeading?: ReactNode;
}

interface TdsSelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: SelectOption<T>[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: T) => void;
  sheetTitle: string;
}

export function TdsSelectField<T extends string>({
  label,
  value,
  options,
  open,
  onOpenChange,
  onChange,
  sheetTitle
}: TdsSelectFieldProps<T>) {
  const { backdropProps, panelProps, dismiss } = useSheetDismiss(open, () => onOpenChange(false));
  const selectedOpt = options.find((o) => o.value === value);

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
        aria-haspopup="listbox"
        aria-expanded={open}
        className="tds-press w-full px-3.5 py-3 rounded-[14px] flex items-center justify-between gap-2 text-left transition-all"
        style={{
          backgroundColor: open ? 'var(--tds-surface)' : 'var(--tds-grey100)',
          boxShadow: open ? 'inset 0 0 0 1.5px var(--tds-blue500)' : 'inset 0 0 0 1.5px transparent',
          color: 'var(--tds-grey900)'
        }}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedOpt?.triggerLeading}
          <span className="tds-t6 font-medium truncate">{selectedOpt?.label ?? value}</span>
        </span>
        <svg
          className="w-4 h-4 shrink-0 transition-transform duration-200"
          style={{
            color: open ? 'var(--tds-blue500)' : 'var(--tds-grey500)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)'
          }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* TDS Option Bottom Sheet Popup */}
      {open && (
        <div
          {...backdropProps}
          className="tds-backdrop fixed inset-0 z-50 flex items-end justify-center"
        >
          <div
            {...panelProps}
            role="listbox"
            aria-label={sheetTitle}
            className="tds-sheet-panel w-full max-w-[430px] rounded-t-[26px] pt-3 pb-[max(24px,env(safe-area-inset-bottom))] px-6 max-h-[70dvh] flex flex-col"
            style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
          >
            <div className="w-9 h-1 rounded-full mx-auto mb-3 shrink-0" style={{ backgroundColor: 'var(--tds-grey300)' }} />

            <div className="flex items-center justify-between mb-3 shrink-0">
              <h3 className="tds-t4 font-bold">{sheetTitle}</h3>
              <button
                type="button"
                onClick={dismiss}
                aria-label="닫기"
                className="tds-press w-11 h-11 -mr-2.5 rounded-full flex items-center justify-center"
                style={{ color: 'var(--tds-grey600)' }}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="tds-scroll overflow-y-auto overscroll-y-none -mx-2 space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      onOpenChange(false);
                    }}
                    className="tds-list-row w-full px-3 py-3.5 flex items-center justify-between gap-3 text-left"
                    style={isSelected ? { backgroundColor: 'var(--tds-blue50)' } : undefined}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {opt.leading}
                      <div className="min-w-0">
                        <p
                          className={`tds-t6 ${isSelected ? 'font-semibold' : 'font-medium'}`}
                          style={{ color: isSelected ? 'var(--tds-blue500)' : 'var(--tds-grey900)' }}
                        >
                          {opt.label}
                        </p>
                        {opt.description && (
                          <p className="tds-caption font-normal mt-0.5" style={{ color: 'var(--tds-grey600)' }}>
                            {opt.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <svg
                        className="w-5 h-5 shrink-0"
                        style={{ color: 'var(--tds-blue500)' }}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path className="tds-check-mini" d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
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
