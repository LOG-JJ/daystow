import type { DaystowState, PurchaseItem, ShoppingItem } from '../types';
import { CATEGORIES } from './catalog';

const LEGACY_STORAGE_KEY = 'daystow_pwa_state_v1';
const STORAGE_KEY = 'daystow_pwa_state_v2';
const SAMPLE_SHOP_IDS = new Set(['shop-1', 'shop-2', 'shop-3', 'shop-4']);

export type Snapshot =
  { state: DaystowState; error?: undefined; legacy?: boolean } | { state: null; error: string; raw?: string };

function validDate(value: string) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

function validItem(item: PurchaseItem | ShoppingItem) {
  return (
    item &&
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    CATEGORIES.includes(item.category) &&
    typeof item.icon === 'string'
  );
}

function validPurchase(item: PurchaseItem) {
  return (
    validItem(item) &&
    validDate(item.date) &&
    typeof item.store === 'string' &&
    Number.isSafeInteger(item.price) &&
    item.price >= 0 &&
    Number.isSafeInteger(item.qty) &&
    item.qty >= 0 &&
    Number.isSafeInteger(item.cycleDays) &&
    item.cycleDays > 0 &&
    (item.memo === undefined || typeof item.memo === 'string') &&
    (item.stockDate === undefined || validDate(item.stockDate)) &&
    (item.replacesId === undefined || typeof item.replacesId === 'string')
  );
}

function validShopping(item: ShoppingItem) {
  return (
    validItem(item) &&
    typeof item.hint === 'string' &&
    typeof item.done === 'boolean' &&
    (item.depletedPurchaseId === undefined || typeof item.depletedPurchaseId === 'string')
  );
}

// Loading is read-only, including during StrictMode initialization. Commit a legacy
// migration only when the user's first change has been saved successfully.
export function loadState(): Snapshot {
  let raw: string | null = null;
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    raw = current ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw === null) return { state: { darkMode: false, purchases: [], shopping: [], pastMonths: [] } };

    const parsed: DaystowState = JSON.parse(raw);
    if (!Array.isArray(parsed.purchases) || !Array.isArray(parsed.shopping)) throw new Error();
    const purchases =
      current === null ? parsed.purchases.filter((p) => !p.id.startsWith('seed-')) : parsed.purchases;
    const shopping =
      current === null ? parsed.shopping.filter((s) => !SAMPLE_SHOP_IDS.has(s.id)) : parsed.shopping;
    if (!purchases.every(validPurchase) || !shopping.every(validShopping)) throw new Error();
    return {
      state: { darkMode: Boolean(parsed.darkMode), purchases, shopping, pastMonths: [] },
      legacy: current === null
    };
  } catch {
    return raw === null
      ? { state: null, error: '저장소에 접근할 수 없어요. 브라우저의 저장 권한을 확인해 주세요.' }
      : { state: null, raw, error: '저장된 기록을 읽을 수 없어요. 원본을 보호하기 위해 저장을 중지했어요.' };
  }
}

export function syncStorage(refresh: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY || event.key === LEGACY_STORAGE_KEY) refresh();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', refresh);
  refresh();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', refresh);
  };
}

export type Change = (current: DaystowState) => DaystowState | null;

export async function saveChange(change: Change, publish: (snapshot: Snapshot) => void) {
  const write = () => {
    const current = loadState();
    if (!current.state) {
      publish(current);
      return false;
    }
    const state = change(current.state);
    if (!state) {
      publish(current);
      return false;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (current.legacy) {
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // The new data is durable even if the legacy copy cannot be removed.
      }
    }
    publish({ state });
    return true;
  };
  // Serialize the entire read-modify-write across windows where Web Locks is available.
  return navigator.locks ? navigator.locks.request(STORAGE_KEY, write) : write();
}
