import type { DaystowState, PurchaseItem, ShoppingItem } from '../types';
import { getTodayISO } from '../utils/format';

const DEPLETED_HINT = '다 써서 담았어요';

export function recordId(prefix: 'p' | 'shop') {
  // Also works on a local HTTP development origin without randomUUID().
  return prefix + '-' + crypto.getRandomValues(new Uint32Array(4)).join('-');
}

export function currentStock(purchases: PurchaseItem[]) {
  const replaced = new Set(purchases.map((item) => item.replacesId));
  return purchases.filter((item) => !replaced.has(item.id));
}

function linkedTo(memo: ShoppingItem, item: PurchaseItem) {
  if (memo.depletedPurchaseId !== undefined) return memo.depletedPurchaseId === item.id;
  // Legacy automatic memos did not have a source ID. Never match a manual memo by name.
  return (
    memo.hint === DEPLETED_HINT &&
    memo.name === item.name &&
    memo.category === item.category &&
    memo.icon === item.icon
  );
}

export function changeStock(state: DaystowState, prior: PurchaseItem, next: PurchaseItem): DaystowState {
  const updated = { ...next, stockDate: prior.stockDate, replacesId: prior.replacesId };
  if (next.date !== prior.date) updated.stockDate = undefined;
  else if (next.qty !== prior.qty) updated.stockDate = getTodayISO();

  const purchases = state.purchases.map((p) => (p.id === prior.id ? updated : p));
  if (state.purchases.some((p) => p.replacesId === prior.id)) return { ...state, purchases };

  let shopping = state.shopping;
  if (prior.qty === 0 && next.qty > 0) {
    shopping = shopping.filter((memo) => !linkedTo(memo, prior));
  } else if (
    prior.qty > 0 &&
    next.qty === 0 &&
    !shopping.some((memo) => !memo.done && memo.name === next.name)
  ) {
    shopping = [
      {
        id: recordId('shop'),
        depletedPurchaseId: next.id,
        name: next.name,
        category: next.category,
        icon: next.icon,
        hint: DEPLETED_HINT,
        done: false
      },
      ...shopping
    ];
  }
  return { ...state, purchases, shopping };
}

export function addPurchase(
  state: DaystowState,
  item: Omit<PurchaseItem, 'id'>,
  fromShoppingId?: string,
  repurchaseId?: string
): DaystowState | null {
  const memo = state.shopping.find((m) => m.id === fromShoppingId);
  if (fromShoppingId && !memo) return null;
  const sourceId = repurchaseId ?? memo?.depletedPurchaseId;
  const stock = currentStock(state.purchases);
  const previous = sourceId
    ? stock.find((p) => p.id === sourceId)
    : memo && stock.find((p) => p.qty === 0 && linkedTo(memo, p));
  if (repurchaseId && !previous) return null;

  const shopping = state.shopping.filter(
    (m) => m.id !== fromShoppingId && !(previous && linkedTo(m, previous))
  );
  const purchase = { ...item, id: recordId('p'), replacesId: previous?.id };
  return { ...state, purchases: [purchase, ...state.purchases], shopping };
}

export function deletePurchase(state: DaystowState, id: string): DaystowState | null {
  const deleted = state.purchases.find((item) => item.id === id);
  if (!deleted) return null;
  // Retain the chain when deleting a transaction between two repurchases.
  const purchases = state.purchases
    .filter((p) => p.id !== id)
    .map((p) => (p.replacesId === id ? { ...p, replacesId: deleted.replacesId } : p));
  return { ...state, purchases, shopping: state.shopping.filter((m) => !linkedTo(m, deleted)) };
}
