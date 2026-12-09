import type { DaystowState } from '../types';

const LEGACY_STORAGE_KEY = 'daystow_pwa_state_v1';
const STORAGE_KEY = 'daystow_pwa_state_v2';

const SAMPLE_SHOP_IDS = new Set(['shop-1', 'shop-2', 'shop-3', 'shop-4']);

export function createInitialState(): DaystowState {
  return {
    budget: 200000,
    darkMode: false,
    pastMonths: [],
    purchases: [],
    shopping: []
  };
}

export function loadState(): DaystowState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<DaystowState>;
      return {
        budget: typeof parsed.budget === 'number' && parsed.budget > 0 ? parsed.budget : 200000,
        darkMode: Boolean(parsed.darkMode),
        purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
        shopping: Array.isArray(parsed.shopping) ? parsed.shopping : [],
        pastMonths: []
      };
    }

    // Migrate from v1 if present: strip all old seed/sample records, keep only real user entries
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as Partial<DaystowState>;
      const migrated: DaystowState = {
        budget: typeof parsed.budget === 'number' && parsed.budget > 0 ? parsed.budget : 200000,
        darkMode: Boolean(parsed.darkMode),
        purchases: Array.isArray(parsed.purchases)
          ? parsed.purchases.filter((p) => !String(p.id).startsWith('seed-'))
          : [],
        shopping: Array.isArray(parsed.shopping)
          ? parsed.shopping.filter((s) => !SAMPLE_SHOP_IDS.has(String(s.id)))
          : [],
        pastMonths: []
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return migrated;
    }

    return createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state: DaystowState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
