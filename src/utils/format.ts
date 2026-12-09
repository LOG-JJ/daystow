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

export const STORES = ['쿠팡', '이마트', '마켓컬리', '다이소', '코스트코', '동네마트', '직접 입력'];

export const CATEGORY_DEFAULT_ICON: Record<Category, ItemIconType> = {
  '욕실·세탁': 'detergent',
  주방: 'dish',
  식료품: 'water',
  생활잡화: 'toothpaste'
};

export const CATEGORY_BAR_COLORS: Record<Category, string> = {
  '욕실·세탁': '#3182F6',
  식료품: '#64A8FF',
  주방: '#9AC7FF',
  생활잡화: '#B0B8C1'
};
