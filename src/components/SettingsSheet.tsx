import { useState } from 'react';
import { formatWon } from '../utils/format';
import { DaystowMark } from './Icons';

interface SettingsSheetProps {
  open: boolean;
  budget: number;
  darkMode: boolean;
  canInstallPWA: boolean;
  isStandalone: boolean;
  onClose: () => void;
  onUpdateBudget: (budget: number) => void;
  onToggleDark: () => void;
  onReplaySplash: () => void;
  onInstallPWA: () => void;
  onExportJSON: () => void;
  onResetData: () => void;
}

export function SettingsSheet({
  open,
  budget,
  darkMode,
  canInstallPWA,
  isStandalone,
  onClose,
  onUpdateBudget,
  onToggleDark,
  onReplaySplash,
  onInstallPWA,
  onExportJSON,
  onResetData
}: SettingsSheetProps) {
  const [budgetStr, setBudgetStr] = useState(String(budget));
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const handleBudgetSave = () => {
    const val = Number(budgetStr);
    if (val >= 10000) {
      onUpdateBudget(val);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmReset(false);
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="tds-sheet-panel w-full max-w-[430px] rounded-t-[26px] pt-3 pb-[max(24px,env(safe-area-inset-bottom))] px-6 max-h-[86dvh] overflow-y-auto tds-scroll"
        style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey900)' }}
      >
        <div className="w-9 h-1 rounded-full mx-auto mb-3" style={{ backgroundColor: 'var(--tds-grey300)' }} />

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[9px] flex items-center justify-center" style={{ backgroundColor: '#122184' }}>
              <DaystowMark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="tds-t4 font-bold">설정</h2>
              <p className="tds-caption font-normal" style={{ color: 'var(--tds-grey600)' }}>
                오늘의 구매, 한 칸에 · PWA
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            aria-label="닫기"
            className="tds-press w-11 h-11 -mr-2.5 rounded-full flex items-center justify-center"
            style={{ color: 'var(--tds-grey600)' }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Monthly Budget Setting */}
        <div className="p-4 rounded-[18px] mb-4" style={{ backgroundColor: 'var(--tds-grey100)' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="tds-t7 font-medium" style={{ color: 'var(--tds-grey700)' }}>월간 생필품 예산</span>
            <span className="tds-t7 font-semibold tds-num" style={{ color: 'var(--tds-blue500)' }}>{formatWon(budget)}</span>
          </div>
          <div className="flex gap-2">
            <div className="tds-field-box flex-1 flex items-center pr-3" style={{ backgroundColor: 'var(--tds-surface)' }}>
              <input
                type="number"
                inputMode="numeric"
                step="10000"
                min="10000"
                value={budgetStr}
                onChange={(e) => setBudgetStr(e.target.value)}
                className="w-full pl-3.5 pr-1 py-2.5 bg-transparent tds-t6 font-semibold tds-num outline-none"
                style={{ color: 'var(--tds-grey900)' }}
              />
              <span className="tds-t7 font-medium" style={{ color: 'var(--tds-grey600)' }}>원</span>
            </div>
            <button
              type="button"
              onClick={handleBudgetSave}
              className="tds-cta-btn px-4 rounded-[12px] tds-t7 font-semibold shrink-0"
            >
              저장
            </button>
          </div>
        </div>

        {/* Clean TDS ListRow Settings */}
        <div className="space-y-1 -mx-2">
          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            className="tds-list-row w-full px-2 py-3.5 flex items-center justify-between"
          >
            <div className="text-left">
              <p className="tds-t6 font-semibold">다크 모드</p>
              <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                {darkMode ? '어두운 화면으로 보고 있어요' : '밝은 화면으로 보고 있어요'}
              </p>
            </div>
            <div
              className="w-12 h-7 rounded-full p-0.5 transition-colors flex items-center"
              style={{
                backgroundColor: darkMode ? 'var(--tds-blue500)' : 'var(--tds-grey300)',
                justifyContent: darkMode ? 'flex-end' : 'flex-start'
              }}
            >
              <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
            </div>
          </button>

          {/* PWA Install */}
          {!isStandalone && (
            <button
              type="button"
              onClick={onInstallPWA}
              className="tds-list-row w-full px-2 py-3.5 flex items-center justify-between text-left"
            >
              <div>
                <p className="tds-t6 font-semibold">홈 화면에 앱 설치</p>
                <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                  {canInstallPWA ? '바로 설치해서 앱처럼 쓸 수 있어요' : '브라우저 메뉴에서 홈 화면에 추가해 보세요'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-[8px] tds-caption font-semibold" style={{ backgroundColor: 'var(--tds-blue50)', color: 'var(--tds-blue500)' }}>
                PWA
              </span>
            </button>
          )}

          {/* Replay Splash */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onReplaySplash();
            }}
            className="tds-list-row w-full px-2 py-3.5 flex items-center justify-between text-left"
          >
            <div>
              <p className="tds-t6 font-semibold">스플래시 모션 다시 보기</p>
              <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                흰 기록 카드가 D 서랍으로 들어가는 인트로
              </p>
            </div>
            <span className="tds-t6" style={{ color: 'var(--tds-grey500)' }}>›</span>
          </button>

          {/* Export JSON */}
          <button
            type="button"
            onClick={onExportJSON}
            className="tds-list-row w-full px-2 py-3.5 flex items-center justify-between text-left"
          >
            <div>
              <p className="tds-t6 font-semibold">기록 백업하기</p>
              <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                내 기기에 JSON 파일로 저장해요
              </p>
            </div>
            <span className="tds-t6" style={{ color: 'var(--tds-grey500)' }}>›</span>
          </button>

          {/* Reset Sample Data */}
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="tds-list-row w-full px-2 py-3.5 flex items-center justify-between text-left"
            >
              <div>
                <p className="tds-t6 font-semibold" style={{ color: 'var(--tds-red500)' }}>샘플 데이터로 초기화</p>
                <p className="tds-t7 font-normal" style={{ color: 'var(--tds-grey600)' }}>
                  저장된 모든 기록을 처음 상태로 되돌려요
                </p>
              </div>
            </button>
          ) : (
            <div className="mt-2 p-4 rounded-[16px] space-y-3" style={{ backgroundColor: 'var(--tds-red50)' }}>
              <p className="tds-t7 font-semibold" style={{ color: 'var(--tds-red500)' }}>
                정말 모든 기록을 초기화할까요?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="tds-press h-10 rounded-[10px] tds-t7 font-medium"
                  style={{ backgroundColor: 'var(--tds-surface)', color: 'var(--tds-grey700)' }}
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetData();
                    onClose();
                  }}
                  className="tds-press h-10 rounded-[10px] tds-t7 font-semibold text-white"
                  style={{ backgroundColor: 'var(--tds-red500)' }}
                >
                  초기화하기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
