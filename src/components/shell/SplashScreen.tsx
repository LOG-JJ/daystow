import { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onExitStart?: () => void;
  onDone: () => void;
}

/**
 * Daystow Splash Screen
 * "하루치 기록을 서랍에 넣어 둔다는 뜻. 카드가 꽂힌 서랍을 알파벳 D로 만들었어요."
 * White record card flies down smoothly and tucks into the D-drawer slot.
 */
export function SplashScreen({ onExitStart, onDone }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const onExitStartRef = useRef(onExitStart);
  const onDoneRef = useRef(onDone);
  onExitStartRef.current = onExitStart;
  onDoneRef.current = onDone;

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
      onExitStartRef.current?.();
    }, 1220);
    const doneTimer = window.setTimeout(() => onDoneRef.current(), 1500);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    onExitStartRef.current?.();
    window.setTimeout(() => onDoneRef.current(), 280);
  };

  return (
    <div
      onClick={handleSkip}
      role="status"
      aria-label="Daystow 로딩 중"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center select-none cursor-pointer ${
        exiting ? 'anim-splash-exit' : ''
      }`}
      style={{ backgroundColor: '#122184' }}
    >
      <div className="flex flex-col items-center -translate-y-4">
        {/* D-Drawer + Flying White Record Card SVG
            viewBox tightly wraps the visible D (x=16..86, y=10..90) so flexbox centers
            the actual logo rather than invisible headroom above the flying card. */}
        <div className="anim-drawer-enter">
          <svg
            viewBox="16 10 70 80"
            className="w-[102px] h-[116px] overflow-visible"
            aria-hidden="true"
          >
            <defs>
              {/* Pocket mask: card is visible above & inside slot, clipped cleanly at y=47 (bottom of slot) */}
              <clipPath id="daystow-slot-clip">
                <rect x="-20" y="-120" width="140" height="167" />
              </clipPath>
            </defs>

            <g className="anim-drawer-settle">
              {/* Sky Blue D-shaped Drawer Body */}
              <path
                d="M 16 10 L 46 10 A 40 40 0 0 1 46 90 L 16 90 Z"
                fill="#8CC8FF"
              />

              {/* Deep Navy Recess Slot */}
              <rect x="24" y="29" width="49" height="18" fill="#122184" />

              {/* Flying White Record Card — tucked into the slot via clipPath */}
              <g clipPath="url(#daystow-slot-clip)">
                <g className="anim-card-fly">
                  {/* White Record Card (rounded top corners, tall body that slides into the pocket) */}
                  <rect
                    x="31"
                    y="36"
                    width="35"
                    height="46"
                    rx="5"
                    fill="#FFFFFF"
                  />
                  {/* Subtle record-card lines that fade out as card settles flush into the logo */}
                  <g className="anim-card-lines">
                    <rect x="37" y="44" width="14" height="2.4" rx="1.2" fill="#8CC8FF" />
                    <rect x="37" y="50" width="23" height="2.2" rx="1.1" fill="#DCE8FA" />
                    <rect x="37" y="55.5" width="18" height="2.2" rx="1.1" fill="#DCE8FA" />
                  </g>
                </g>
              </g>

              {/* Subtle Sky Blue Rim Flash when card clicks into drawer */}
              <rect
                className="anim-slot-flash"
                x="24"
                y="45.8"
                width="49"
                height="2"
                rx="1"
                fill="#D4EBFF"
              />
            </g>
          </svg>
        </div>

        <h1
          className="anim-text-rise mt-3 text-white text-[40px] leading-[46px] font-extrabold tracking-[-0.03em]"
        >
          Daystow
        </h1>
        <p
          className="anim-sub-rise mt-2.5 text-[16px] leading-[24px] font-medium tracking-[-0.02em]"
          style={{ color: '#C6DCFF' }}
        >
          오늘의 구매, 한 칸에.
        </p>
      </div>
    </div>
  );
}
