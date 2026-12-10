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
