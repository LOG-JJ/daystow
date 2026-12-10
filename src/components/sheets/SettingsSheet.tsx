import { DaystowMark } from '../ui/Icons';
import { useSheetDismiss } from '../ui/useSheetDismiss';

interface SettingsSheetProps {
  open: boolean;
  darkMode: boolean;
  onClose: () => void;
  onToggleDark: () => void;
  onExportJSON: () => void;
}

export function SettingsSheet({
  open,
  darkMode,
  onClose,
  onToggleDark,
  onExportJSON
}: SettingsSheetProps) {
  const { backdropProps, panelProps, dismiss } = useSheetDismiss(open, onClose);
  if (!open) return null;

  return (
    <div
      {...backdropProps}
      className="tds-backdrop fixed inset-0 z-40 flex items-end justify-center"
    >
      <div
        {...panelProps}
        role="dialog"
        aria-modal="true"
        aria-label="설정"
        className="tds-sheet-panel w-full max-w-[430px] rounded-t-[26px] pt-3 pb-[max(24px,env(safe-area-inset-bottom))] px-6"
        style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
      >
        <div className="w-9 h-1 rounded-full mx-auto mb-3" style={{ backgroundColor: 'var(--tds-grey300)' }} />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[9px] flex items-center justify-center" style={{ backgroundColor: '#122184' }}>
              <DaystowMark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="tds-t4 font-bold">설정</h2>
              <p className="tds-caption font-normal" style={{ color: 'var(--tds-grey600)' }}>
                Daystow · 오늘의 구매, 한 칸에
              </p>
            </div>
          </div>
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

        {/* Clean TDS ListRow: Only Dark Mode & Record Backup */}
        <div className="space-y-1 -mx-2">
          <button
            type="button"
            onClick={onToggleDark}
            className="tds-list-row w-full px-3 py-3.5 flex items-center justify-between"
          >
            <div className="text-left">
              <p className="tds-t6 font-semibold">다크 모드</p>
              <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                {darkMode ? '어두운 화면으로 보고 있어요' : '밝은 화면으로 보고 있어요'}
              </p>
            </div>
            <div
              className="w-12 h-7 rounded-full p-0.5 shrink-0 relative transition-colors duration-300"
              style={{
                backgroundColor: darkMode ? 'var(--tds-blue500)' : 'var(--tds-grey300)'
              }}
            >
              <span
                className="w-6 h-6 rounded-full bg-white shadow-sm block"
                style={{
                  transform: darkMode ? 'translateX(20px)' : 'translateX(0px)',
                  transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
                }}
              />
            </div>
          </button>

          <button
            type="button"
            onClick={onExportJSON}
            className="tds-list-row w-full px-3 py-3.5 flex items-center justify-between text-left"
          >
            <div>
              <p className="tds-t6 font-semibold">기록 백업</p>
              <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                내 기기에 JSON 파일로 저장해요
              </p>
            </div>
            <svg
              className="w-5 h-5 shrink-0"
              style={{ color: 'var(--tds-grey500)' }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
