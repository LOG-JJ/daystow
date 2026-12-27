import type { PurchaseItem } from '../types';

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

export function getDaysLeft(purchase: Pick<PurchaseItem, 'date' | 'stockDate' | 'qty' | 'cycleDays'>, todayISO = getTodayISO()): number {
  if (purchase.qty <= 0) return 0;
  // ISO calendar dates parse at UTC midnight, so DST cannot change the day count.
  const elapsed = (Date.parse(todayISO) - Date.parse(purchase.stockDate ?? purchase.date)) / 86400000;
  return Math.max(0, purchase.cycleDays * purchase.qty - Math.max(0, elapsed));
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
