import type { Category, ItemIconType, PurchaseItem } from '../types';

export function formatWon(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(baseISO: string, deltaDays: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toISODate(dt);
}

export function getDaysLeft(purchase: PurchaseItem, todayISO: string = getTodayISO()): number {
  const [py, pm, pd] = purchase.date.split('-').map(Number);
  const [ty, tm, td] = todayISO.split('-').map(Number);
  const pDate = new Date(py, pm - 1, pd);
  const tDate = new Date(ty, tm - 1, td);
  const elapsed = Math.floor((tDate.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
  const totalLife = purchase.cycleDays * Math.max(1, purchase.qty);
  return Math.max(0, totalLife - Math.max(0, elapsed));
}

export function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${Number(m)}.${Number(d)}`;
}

export function formatFullDate(iso: string): string {
  return iso.replace(/-/g, '.');
}

export function getMonthKey(year: number, month1Based: number): string {
  return `${year}-${String(month1Based).padStart(2, '0')}`;
}

export const CATEGORIES: Category[] = ['욕실·세탁', '주방', '식료품', '생활잡화'];

export const STORES = [
  '쿠팡',
  '네이버쇼핑',
  'G마켓',
  '11번가',
  '옥션',
  'SSG닷컴',
  '알리익스프레스',
  '이마트',
  '다이소',
  '동네마트',
  '직접 입력'
];

export const STORE_DESCRIPTIONS: Record<string, string> = {
  쿠팡: '로켓배송 · 정기배송',
  네이버쇼핑: '네이버플러스 · 오픈마켓',
  G마켓: '스마일배송 · 오픈마켓',
  '11번가': '슈팅배송 · 오픈마켓',
  옥션: '오픈마켓',
  SSG닷컴: '쓱배송 · 새벽배송',
  알리익스프레스: '초저가 · 직구/국내배송',
  이마트: '대형마트 · 오프라인',
  다이소: '생활용품 균일가',
  동네마트: '슈퍼 · 편의점',
  '직접 입력': '목록에 없는 구매처'
};

type IconChoice = { type: ItemIconType; label: string };

export const CATEGORY_ICON_CHOICES: Record<Category, readonly [IconChoice, ...IconChoice[]]> = {
  '욕실·세탁': [
    { type: 'detergent', label: '세탁세제' },
    { type: 'tissue', label: '화장지' },
    { type: 'toothpaste', label: '치약' },
    { type: 'softener', label: '유연제' },
    { type: 'shampoo', label: '샴푸' },
    { type: 'handSoap', label: '핸드워시' },
    { type: 'toothbrush', label: '칫솔' },
    { type: 'bathTowel', label: '수건' }
  ],
  주방: [
    { type: 'dish', label: '주방세제' },
    { type: 'sponge', label: '수세미' },
    { type: 'paperTowel', label: '키친타월' },
    { type: 'zipBag', label: '지퍼백' },
    { type: 'gloves', label: '위생장갑' },
    { type: 'foodWrap', label: '랩·호일' },
    { type: 'paperCup', label: '종이컵' },
    { type: 'utensils', label: '주방도구' }
  ],
  식료품: [
    { type: 'water', label: '생수' },
    { type: 'rice', label: '쌀' },
    { type: 'milk', label: '우유' },
    { type: 'coffee', label: '커피' },
    { type: 'eggs', label: '달걀' },
    { type: 'noodles', label: '라면' },
    { type: 'frozenFood', label: '냉동식품' },
    { type: 'seasoning', label: '조미료' }
  ],
  생활잡화: [
    { type: 'bag', label: '기타' },
    { type: 'towel', label: '물티슈' },
    { type: 'battery', label: '건전지' },
    { type: 'trashBag', label: '쓰레기봉투' },
    { type: 'cleaner', label: '청소용품' },
    { type: 'airFreshener', label: '방향제' },
    { type: 'petSupplies', label: '반려용품' },
    { type: 'stationery', label: '문구' }
  ]
};

export function getCategoryIcon(category: Category, icon?: ItemIconType): ItemIconType {
  const choices = CATEGORY_ICON_CHOICES[category];
  return choices.find((choice) => choice.type === icon)?.type ?? choices[0].type;
}

export const CATEGORY_BAR_COLORS: Record<Category, string> = {
  '욕실·세탁': '#3182F6',
  식료품: '#64A8FF',
  주방: '#9AC7FF',
  생활잡화: '#B0B8C1'
};
