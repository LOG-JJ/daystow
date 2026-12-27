export type Category = '욕실·세탁' | '주방' | '식료품' | '생활잡화';

export type ItemIconType =
  | 'tissue'
  | 'water'
  | 'detergent'
  | 'dish'
  | 'rice'
  | 'softener'
  | 'sponge'
  | 'toothpaste'
  | 'towel'
  | 'bag'
  | 'shampoo'
  | 'handSoap'
  | 'toothbrush'
  | 'bathTowel'
  | 'paperTowel'
  | 'zipBag'
  | 'gloves'
  | 'foodWrap'
  | 'paperCup'
  | 'utensils'
  | 'milk'
  | 'coffee'
  | 'eggs'
  | 'noodles'
  | 'frozenFood'
  | 'seasoning'
  | 'battery'
  | 'trashBag'
  | 'cleaner'
  | 'airFreshener'
  | 'petSupplies'
  | 'stationery';

export type TabId = 'home' | 'pantry' | 'spending' | 'shopping';

export interface PurchaseItem {
  id: string;
  name: string;
  category: Category;
  price: number;
  date: string; // YYYY-MM-DD
  store: string;
  qty: number;
  /** Date from which the current remaining quantity is measured. */
  stockDate?: string;
  /** Explicit repurchase link. Older transactions remain in spending history. */
  replacesId?: string;
  cycleDays: number;
  icon: ItemIconType;
  memo?: string;
}

export interface ShoppingItem {
  id: string;
  depletedPurchaseId?: string;
  name: string;
  category: Category;
  icon: ItemIconType;
  hint: string;
  done: boolean;
}

export interface MonthlySeed {
  monthKey: string; // YYYY-MM
  label: string;
  amount: number;
}

export interface DaystowState {
  darkMode: boolean;
  purchases: PurchaseItem[];
  shopping: ShoppingItem[];
  pastMonths: MonthlySeed[];
}
