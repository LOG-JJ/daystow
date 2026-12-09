import type { ItemIconType } from '../types';

export function DaystowMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M 16 10 L 46 10 A 40 40 0 0 1 46 90 L 16 90 Z" fill="#8CC8FF" />
      <rect x="24" y="29" width="49" height="18" fill="#122184" />
      <path d="M 31 47 L 31 41 Q 31 36 36 36 L 61 36 Q 66 36 66 41 L 66 47 Z" fill="#FFFFFF" />
    </svg>
  );
}

export function ItemIcon({ type, className = 'w-6 h-6' }: { type: ItemIconType; className?: string }) {
  switch (type) {
    case 'tissue':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="8" width="16" height="16" rx="4" fill="#FFFFFF" stroke="#B0B8C1" strokeWidth="1.5" />
          <ellipse cx="14" cy="10" rx="8" ry="3.2" fill="#E8F3FF" stroke="#3182F6" strokeWidth="1.5" />
          <ellipse cx="14" cy="10" rx="2.6" ry="1.1" fill="#3182F6" />
          <path d="M22 12h4a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2h-3V12z" fill="#F2F4F6" stroke="#B0B8C1" strokeWidth="1.5" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 4.5C16 4.5 8 13.4 8 19.2a8 8 0 0 0 16 0C24 13.4 16 4.5 16 4.5z" fill="#3182F6" />
          <path d="M12.5 19.5a3.5 3.5 0 0 0 3.5 3.5" stroke="#C9E2FF" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'detergent':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="12" y="4" width="8" height="4" rx="1.5" fill="#1B64DA" />
          <path d="M10 10a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3l2 4v11a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V14l2-4z" fill="#3182F6" />
          <rect x="11" y="15" width="10" height="8" rx="2" fill="#E8F3FF" />
          <circle cx="16" cy="19" r="2.2" fill="#3182F6" />
        </svg>
      );
    case 'dish':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="13" cy="18" r="7" fill="#03B26C" fillOpacity="0.22" stroke="#03B26C" strokeWidth="1.8" />
          <circle cx="21" cy="11" r="4.5" fill="#3182F6" fillOpacity="0.22" stroke="#3182F6" strokeWidth="1.8" />
          <circle cx="22.5" cy="21" r="2.5" fill="#03B26C" />
        </svg>
      );
    case 'rice':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 16h18a9 9 0 0 1-18 0z" fill="#4E5968" />
          <path d="M9 16c0-4 3.2-7 7-7s7 3 7 7H9z" fill="#FFF4E6" stroke="#F59F00" strokeWidth="1.6" />
          <circle cx="14" cy="13" r="1" fill="#F59F00" />
          <circle cx="18" cy="13.5" r="1" fill="#F59F00" />
        </svg>
      );
    case 'softener':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="11" r="4" fill="#FF8FA3" />
          <circle cx="21" cy="15" r="4" fill="#FF8FA3" />
          <circle cx="19" cy="21" r="4" fill="#FF8FA3" />
          <circle cx="13" cy="21" r="4" fill="#FF8FA3" />
          <circle cx="11" cy="15" r="4" fill="#FF8FA3" />
          <circle cx="16" cy="16" r="3.2" fill="#FFF4E6" />
        </svg>
      );
    case 'sponge':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="10" width="20" height="13" rx="4" fill="#FFD43B" />
          <rect x="6" y="19" width="20" height="4" rx="2" fill="#03B26C" />
          <circle cx="12" cy="14" r="1.2" fill="#F59F00" />
          <circle cx="18" cy="15" r="1.2" fill="#F59F00" />
          <circle cx="21" cy="13" r="1" fill="#F59F00" />
        </svg>
      );
    case 'toothpaste':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="14" width="16" height="8" rx="3" fill="#3182F6" />
          <rect x="22" y="16" width="4" height="4" rx="1" fill="#8B95A1" />
          <rect x="9" y="16.5" width="9" height="3" rx="1.5" fill="#FFFFFF" />
        </svg>
      );
    case 'towel':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="8" y="6" width="16" height="20" rx="3" fill="#FFFFFF" stroke="#8B95A1" strokeWidth="1.6" />
          <path d="M11 12h10M11 16h10M11 20h6" stroke="#3182F6" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'bag':
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M9 11h14l1.5 14a2 2 0 0 1-2 2H9.5a2 2 0 0 1-2-2L9 11z" fill="#3182F6" />
          <path d="M12.5 11V9a3.5 3.5 0 0 1 7 0v2" stroke="#1B64DA" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
}

export const ICON_CHOICES: { type: ItemIconType; label: string }[] = [
  { type: 'tissue', label: '화장지' },
  { type: 'detergent', label: '세제' },
  { type: 'water', label: '생수' },
  { type: 'dish', label: '주방' },
  { type: 'toothpaste', label: '욕실' },
  { type: 'softener', label: '유연제' },
  { type: 'towel', label: '티슈' },
  { type: 'sponge', label: '수세미' },
  { type: 'rice', label: '식료품' },
  { type: 'bag', label: '기타' }
];

export function StoreLogo({ store, className = 'w-9 h-9' }: { store: string; className?: string }) {
  switch (store) {
    case '쿠팡':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#FFF3F2" />
          {/* Coupang iconic C + 4-color accent dots */}
          <path
            d="M21.8 13.6a6.2 6.2 0 1 0 0 8.8"
            fill="none"
            stroke="#E52620"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle cx="24.2" cy="14" r="2" fill="#F5A623" />
          <circle cx="26.4" cy="18" r="2" fill="#6CC24A" />
          <circle cx="24.2" cy="22" r="2" fill="#29ABE2" />
        </svg>
      );
    case '네이버쇼핑':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#03C75A" />
          <path d="M11.5 11.2h4.2l4.6 6.7v-6.7h4.2v13.6h-4.2l-4.6-6.7v6.7h-4.2V11.2z" fill="#FFFFFF" />
        </svg>
      );
    case 'G마켓':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#00C43B" />
          <path
            d="M24.2 14.2a7.2 7.2 0 1 0 1.2 4.3h-7.2v-2.9h10.2v2.4a10 10 0 0 1-10.2 8.2 9.8 9.8 0 1 1 8.5-14.6l-2.5 2.6z"
            fill="#FFFFFF"
            transform="scale(0.84) translate(3.4 3.4)"
          />
        </svg>
      );
    case '11번가':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#FF0038" />
          <path d="M12 12.2h3.4v11.6H12V15.4h-2v-2.2l2-1zm8.4 0h3.4v11.6h-3.4V15.4h-2v-2.2l2-1z" fill="#FFFFFF" />
        </svg>
      );
    case '옥션':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#E60012" />
          <path
            d="M18 9.8 25.4 25h-3.7l-1.4-3.1h-4.6L14.3 25h-3.7L18 9.8zm0 5.3-1.4 3.7h2.8L18 15.1z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'SSG닷컴':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#222222" />
          <text
            x="18"
            y="21.5"
            textAnchor="middle"
            fill="#FFD43B"
            fontSize="11.5"
            fontWeight="800"
            fontFamily="Inter, Pretendard, sans-serif"
            letterSpacing="-0.04em"
          >
            SSG
          </text>
        </svg>
      );
    case '알리익스프레스':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#FF4747" />
          {/* Shopping bag silhouette with Ali smile */}
          <path d="M10.5 14h15l1 11.5a2 2 0 0 1-2 2.2h-13a2 2 0 0 1-2-2.2L10.5 14z" fill="#FFFFFF" />
          <path d="M14 14v-2a4 4 0 0 1 8 0v2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M14.5 19.5c1 1.8 6 1.8 7 0" fill="none" stroke="#FF4747" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case '이마트':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#FFB81C" />
          <path
            d="M23.2 21.8a6.8 6.8 0 1 1 1.4-4.8h-9.4a3.2 3.2 0 0 0 5.6 1.9l2.4 2.9zm-8-6.4h5.6a2.9 2.9 0 0 0-5.6 0z"
            fill="#191F28"
          />
        </svg>
      );
    case '다이소':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#E60012" />
          <path
            d="M20.4 10.5h3.2v14.8h-3v-1.5a4.8 4.8 0 0 1-3.8 1.8c-3 0-5.3-2.3-5.3-5.6s2.3-5.6 5.3-5.6a4.7 4.7 0 0 1 3.6 1.6v-5.5zm-3 6.8c-1.5 0-2.6 1.1-2.6 2.7s1.1 2.7 2.6 2.7 2.7-1.1 2.7-2.7-1.1-2.7-2.7-2.7z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case '동네마트':
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#E6F9F1" />
          <path d="M9.5 15.5h17l-1.4-4.5H10.9l-1.4 4.5z" fill="#03B26C" />
          <rect x="11" y="16.5" width="14" height="9" rx="1.5" fill="#FFFFFF" stroke="#03B26C" strokeWidth="1.6" />
          <rect x="16" y="20" width="4" height="5.5" rx="1" fill="#03B26C" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" className={`${className} shrink-0`} aria-hidden="true">
          <rect width="36" height="36" rx="11" fill="#EEF2F6" />
          <path
            d="M12 24h2.5l8.8-8.8-2.5-2.5L12 21.5V24zm11.9-10.2-2.5-2.5 1.3-1.3a1.2 1.2 0 0 1 1.7 0l.8.8a1.2 1.2 0 0 1 0 1.7l-1.3 1.3z"
            fill="#6B7684"
          />
        </svg>
      );
  }
}
