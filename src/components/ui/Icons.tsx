import type { ReactNode } from 'react';
import type { ItemIconType } from '../../types';

export function DaystowMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M 16 10 L 46 10 A 40 40 0 0 1 46 90 L 16 90 Z" fill="#8CC8FF" />
      <rect x="24" y="29" width="49" height="18" fill="#122184" />
      <path d="M 31 47 L 31 41 Q 31 36 36 36 L 61 36 Q 66 36 66 41 L 66 47 Z" fill="#FFFFFF" />
    </svg>
  );
}

const ITEM_ICON_ART: Record<ItemIconType, ReactNode> = {
  tissue: (
    <>
      <rect x="6" y="8" width="16" height="16" rx="4" fill="#FFFFFF" stroke="#B0B8C1" strokeWidth="1.5" />
      <ellipse cx="14" cy="10" rx="8" ry="3.2" fill="#E8F3FF" stroke="#3182F6" strokeWidth="1.5" />
      <ellipse cx="14" cy="10" rx="2.6" ry="1.1" fill="#3182F6" />
      <path d="M22 12h4a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2h-3V12z" fill="#F2F4F6" stroke="#B0B8C1" strokeWidth="1.5" />
    </>
  ),
  water: (
    <>
      <path d="M16 4.5C16 4.5 8 13.4 8 19.2a8 8 0 0 0 16 0C24 13.4 16 4.5 16 4.5z" fill="#3182F6" />
      <path d="M12.5 19.5a3.5 3.5 0 0 0 3.5 3.5" stroke="#C9E2FF" strokeWidth="2" strokeLinecap="round" fill="none" />
    </>
  ),
  detergent: (
    <>
      <rect x="12" y="4" width="8" height="4" rx="1.5" fill="#1B64DA" />
      <path d="M10 10a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3l2 4v11a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V14l2-4z" fill="#3182F6" />
      <rect x="11" y="15" width="10" height="8" rx="2" fill="#E8F3FF" />
      <circle cx="16" cy="19" r="2.2" fill="#3182F6" />
    </>
  ),
  dish: (
    <>
      <circle cx="13" cy="18" r="7" fill="#03B26C" fillOpacity="0.22" stroke="#03B26C" strokeWidth="1.8" />
      <circle cx="21" cy="11" r="4.5" fill="#3182F6" fillOpacity="0.22" stroke="#3182F6" strokeWidth="1.8" />
      <circle cx="22.5" cy="21" r="2.5" fill="#03B26C" />
    </>
  ),
  rice: (
    <>
      <path d="M7 16h18a9 9 0 0 1-18 0z" fill="#4E5968" />
      <path d="M9 16c0-4 3.2-7 7-7s7 3 7 7H9z" fill="#FFF4E6" stroke="#F59F00" strokeWidth="1.6" />
      <circle cx="14" cy="13" r="1" fill="#F59F00" />
      <circle cx="18" cy="13.5" r="1" fill="#F59F00" />
    </>
  ),
  softener: (
    <>
      <circle cx="16" cy="11" r="4" fill="#FF8FA3" />
      <circle cx="21" cy="15" r="4" fill="#FF8FA3" />
      <circle cx="19" cy="21" r="4" fill="#FF8FA3" />
      <circle cx="13" cy="21" r="4" fill="#FF8FA3" />
      <circle cx="11" cy="15" r="4" fill="#FF8FA3" />
      <circle cx="16" cy="16" r="3.2" fill="#FFF4E6" />
    </>
  ),
  sponge: (
    <>
      <rect x="6" y="10" width="20" height="13" rx="4" fill="#FFD43B" />
      <rect x="6" y="19" width="20" height="4" rx="2" fill="#03B26C" />
      <circle cx="12" cy="14" r="1.2" fill="#F59F00" />
      <circle cx="18" cy="15" r="1.2" fill="#F59F00" />
      <circle cx="21" cy="13" r="1" fill="#F59F00" />
    </>
  ),
  toothpaste: (
    <>
      <rect x="6" y="14" width="16" height="8" rx="3" fill="#3182F6" />
      <rect x="22" y="16" width="4" height="4" rx="1" fill="#8B95A1" />
      <rect x="9" y="16.5" width="9" height="3" rx="1.5" fill="#FFFFFF" />
    </>
  ),
  towel: (
    <>
      <rect x="8" y="6" width="16" height="20" rx="3" fill="#FFFFFF" stroke="#8B95A1" strokeWidth="1.6" />
      <path d="M11 12h10M11 16h10M11 20h6" stroke="#3182F6" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  bag: (
    <>
      <path d="M9 11h14l1.5 14a2 2 0 0 1-2 2H9.5a2 2 0 0 1-2-2L9 11z" fill="#3182F6" />
      <path d="M12.5 11V9a3.5 3.5 0 0 1 7 0v2" stroke="#1B64DA" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  shampoo: (
    <>
      <rect x="12" y="4" width="8" height="5" rx="1.5" fill="#7553BA" />
      <rect x="9" y="8" width="14" height="20" rx="5" fill="#A884E1" />
      <rect x="12" y="15" width="8" height="7" rx="2" fill="#F5ECFF" />
    </>
  ),
  handSoap: (
    <>
      <path d="M16 12V6h5M13 6h3" fill="none" stroke="#1B64DA" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="8" y="11" width="16" height="16" rx="4" fill="#8CC8FF" stroke="#3182F6" strokeWidth="1.4" />
      <rect x="11" y="17" width="10" height="5" rx="1.5" fill="#EFF8FF" />
    </>
  ),
  toothbrush: (
    <g transform="rotate(39 16 16)">
      <rect x="14" y="12" width="4" height="16" rx="2" fill="#3182F6" />
      <rect x="13" y="4" width="6" height="11" rx="2" fill="#8CC8FF" />
      <path d="M14 7h4m-4 3h4" stroke="#F6FCFF" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  bathTowel: (
    <>
      <rect x="6" y="14" width="20" height="12" rx="4" fill="#BA8060" />
      <rect x="6" y="8" width="20" height="11" rx="4" fill="#EBC8AE" />
      <path d="M10 15h12m-12 8h12" stroke="#FFF0E3" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  paperTowel: (
    <>
      <path d="M9 9h12v14H9z" fill="#F1F6FD" stroke="#8B95A1" strokeWidth="1.4" />
      <ellipse cx="21" cy="16" rx="4" ry="7" fill="#DCE8F7" stroke="#8B95A1" strokeWidth="1.4" />
      <ellipse cx="21" cy="16" rx="1.6" ry="3.2" fill="#B08C73" />
      <path d="M9 9a4 7 0 0 0 0 14v4h8v-6" fill="#FFFFFF" stroke="#8B95A1" strokeWidth="1.4" strokeLinejoin="round" />
    </>
  ),
  zipBag: (
    <>
      <path d="M7 8h18l-1.4 16a2 2 0 0 1-2 1.8H10.4a2 2 0 0 1-2-1.8L7 8z" fill="#E8F3FF" stroke="#68A0D8" strokeWidth="1.6" />
      <path d="M8 11h16" stroke="#3182F6" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 21l5-5m0 6 3-3" stroke="#9DCAF0" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  gloves: (
    <path d="M11 28v-5L6 17a2 2 0 0 1 3-2.5l2 2.5V8a1.5 1.5 0 0 1 3 0v6.5l1-8a1.5 1.5 0 0 1 3 0L17 15l2-6a1.5 1.5 0 0 1 2.8.9L20 16l2.5-3.5a1.5 1.5 0 0 1 2.5 1.6L22 23v5z" fill="#FFD973" stroke="#C98413" strokeWidth="1.3" strokeLinejoin="round" />
  ),
  foodWrap: (
    <>
      <path d="M8 10h17l3 4H5z" fill="#A9D9BE" />
      <rect x="5" y="14" width="23" height="10" rx="2" fill="#16845A" />
      <path d="M9 18h12m-12 3h8" stroke="#DCF8E8" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  paperCup: (
    <>
      <path d="M8 9h16l-2.4 16a2 2 0 0 1-2 1.7h-7.2a2 2 0 0 1-2-1.7L8 9z" fill="#F6E4C6" stroke="#B78E62" strokeWidth="1.4" />
      <path d="M9.5 16h13l-1 6h-11z" fill="#C09361" />
      <ellipse cx="16" cy="9" rx="8" ry="2.6" fill="#FFF8EB" stroke="#B78E62" strokeWidth="1.4" />
    </>
  ),
  utensils: (
    <>
      <path d="M9 6v6a3 3 0 0 0 6 0V6m-3 0v20m9-20c-2 2-3 6-3 11h4m0-11v20" fill="none" stroke="#8A9AAB" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 20v6m10-6v6" stroke="#E19A4B" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  milk: (
    <>
      <path d="M11 5h10l4 6v15a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 7 26V11z" fill="#EAF4FF" stroke="#4386C2" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M7 11h18M21 5l-3 6v16" fill="none" stroke="#4386C2" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 18h16v4H8z" fill="#78B7F4" />
    </>
  ),
  coffee: (
    <>
      <path d="M22 13h2a3 3 0 0 1 0 6h-2" fill="none" stroke="#A46C4E" strokeWidth="2" />
      <path d="M8 12h15v6a7.5 7.5 0 0 1-15 0z" fill="#C88E69" />
      <ellipse cx="15.5" cy="12" rx="7.5" ry="2.1" fill="#784B3A" />
      <path d="M6 26h20m-12-18c-1-1-1-2 0-4m4 4c-1-1-1-2 0-4" stroke="#B78162" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </>
  ),
  eggs: (
    <>
      <path d="M17 10c0-3 2.3-5.6 4.4-5.6s5.8 4.8 5.8 9a5.7 5.7 0 0 1-11.4 0z" fill="#F7E0BF" stroke="#B88860" strokeWidth="1.3" />
      <path d="M5 20c0-4.5 3.8-9.5 6.7-9.5s6.7 5 6.7 9.5a6.7 6.7 0 0 1-13.4 0z" fill="#FFF1D9" stroke="#B88860" strokeWidth="1.4" />
    </>
  ),
  noodles: (
    <>
      <path d="M8 14h16l-2.5 11H10.5z" fill="#EC7953" />
      <ellipse cx="16" cy="14" rx="9" ry="3.5" fill="#FFD474" stroke="#C47A24" strokeWidth="1.5" />
      <path d="M12 13.5l13-6m-10 7L27 10" stroke="#8B5539" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 21h8" stroke="#FFEAC4" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  frozenFood: (
    <>
      <rect x="7" y="7" width="18" height="19" rx="3" fill="#56A4E1" />
      <path d="M7 11h18m-18 11h18" stroke="#CDEBFF" strokeWidth="1.5" />
      <path d="M16 12v9m-4-7 8 5m0-5-8 5" stroke="#F6FCFF" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  seasoning: (
    <>
      <rect x="11" y="5" width="10" height="6" rx="2" fill="#6D5445" />
      <rect x="9" y="10" width="14" height="17" rx="4" fill="#D98E53" />
      <rect x="11" y="15" width="10" height="7" rx="2" fill="#FFF1D9" />
      <path d="M14 18.5h4" stroke="#9F633C" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  battery: (
    <>
      <rect x="13" y="4" width="6" height="4" rx="1" fill="#798795" />
      <rect x="10" y="7" width="12" height="20" rx="2.8" fill="#466476" />
      <path d="M10 12V10a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2z" fill="#EAB857" />
      <path d="M17 14l-3 5h3l-2 4" fill="none" stroke="#FFF0BD" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  trashBag: (
    <>
      <path d="M13 11 10 5l6 2 6-2-3 6c2 2 7 7 7 11 0 3-3 5-6 5h-8c-3 0-6-2-6-5 0-4 5-9 7-11z" fill="#586877" />
      <path d="M12 11h8m-9 8c-.8 1.2-1 2.5-.5 3.5" fill="none" stroke="#A9B8C6" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  cleaner: (
    <>
      <path d="M12 6h11v4h-8l-3 3-2-2z" fill="#12846F" />
      <path d="M13 10h5l-1 5 4 3v7a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-6z" fill="#52BFA5" />
      <rect x="11" y="19" width="8" height="5" rx="1.5" fill="#DBFBF1" />
      <path d="M26 7h1m-1 4h1" stroke="#12846F" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  airFreshener: (
    <>
      <path d="M16 15 11 5m5 10 1-11m-1 11 6-9" fill="none" stroke="#A7774F" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 13h8v4l3 4v4a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2v-4l3-4z" fill="#DBA762" />
      <rect x="12" y="20" width="8" height="4.5" rx="1.5" fill="#FFF2DB" />
    </>
  ),
  petSupplies: (
    <g fill="#B87856">
      <ellipse cx="8.6" cy="14" rx="2.8" ry="3.5" transform="rotate(-23 8.6 14)" />
      <ellipse cx="13.5" cy="9.5" rx="2.6" ry="3.6" />
      <ellipse cx="19.1" cy="9.5" rx="2.6" ry="3.6" />
      <ellipse cx="24.1" cy="14" rx="2.8" ry="3.5" transform="rotate(23 24.1 14)" />
      <path d="M16 15c3 0 4 2 6 4s2.5 7-1.7 7c-2 0-2.5-1-4.3-1s-2.5 1-4.3 1C7.5 26 8 21 10 19s3-4 6-4z" />
    </g>
  ),
  stationery: (
    <>
      <rect x="7" y="7" width="14" height="19" rx="2" fill="#C5D9FD" stroke="#7194C6" strokeWidth="1.5" />
      <path d="M11 7v19m3-14h4m-4 4h4" stroke="#7194C6" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M22.5 10h3v12l-1.5 3-1.5-3z" fill="#F5BA55" stroke="#AE7223" strokeWidth="1.2" strokeLinejoin="round" />
    </>
  )
};

export function ItemIcon({ type, className = 'w-6 h-6' }: { type: ItemIconType; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {ITEM_ICON_ART[type] ?? ITEM_ICON_ART.bag}
    </svg>
  );
}

const STORE_IMAGE_MAP: Record<string, string> = {
  쿠팡: '/stores/coupang.jpg',
  네이버쇼핑: '/stores/naver.jpg',
  G마켓: '/stores/gmarket.jpg',
  '11번가': '/stores/11st.jpg',
  옥션: '/stores/auction.jpg',
  SSG닷컴: '/stores/ssg.jpg',
  알리익스프레스: '/stores/aliexpress.jpg',
  이마트: '/stores/emart.jpg',
  다이소: '/stores/daiso.jpg'
};

export function StoreLogo({ store, className = 'w-9 h-9' }: { store: string; className?: string }) {
  const imgSrc = STORE_IMAGE_MAP[store];
  if (imgSrc) {
    return (
      <img
        src={imgSrc}
        alt={store}
        loading="eager"
        decoding="async"
        className={`${className} shrink-0 rounded-[28%] object-cover ring-1 ring-black/8 dark:ring-white/10`}
      />
    );
  }

  if (store === '동네마트') {
    return (
      <svg viewBox="0 0 36 36" className={`${className} shrink-0 rounded-[28%]`} aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="#E6F9F1" />
        <path d="M9.5 15.5h17l-1.4-4.5H10.9l-1.4 4.5z" fill="#03B26C" />
        <rect x="11" y="16.5" width="14" height="9" rx="1.5" fill="#FFFFFF" stroke="#03B26C" strokeWidth="1.6" />
        <rect x="16" y="20" width="4" height="5.5" rx="1" fill="#03B26C" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" className={`${className} shrink-0 rounded-[28%]`} aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#EEF2F6" />
      <path
        d="M12 24h2.5l8.8-8.8-2.5-2.5L12 21.5V24zm11.9-10.2-2.5-2.5 1.3-1.3a1.2 1.2 0 0 1 1.7 0l.8.8a1.2 1.2 0 0 1 0 1.7l-1.3 1.3z"
        fill="#6B7684"
      />
    </svg>
  );
}
