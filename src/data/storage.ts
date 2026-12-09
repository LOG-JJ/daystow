import type { DaystowState } from '../types';
import { addDaysISO, getMonthKey, getTodayISO } from '../utils/format';

const STORAGE_KEY = 'daystow_pwa_state_v1';

export function createInitialState(): DaystowState {
  const today = getTodayISO();
  const now = new Date();

  const pastMonths = [];
  const sampleTotals = [162000, 141500, 178000, 154200, 160900];
  for (let offset = 5; offset >= 1; offset--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    pastMonths.push({
      monthKey: getMonthKey(dt.getFullYear(), dt.getMonth() + 1),
      label: `${dt.getMonth() + 1}월`,
      amount: sampleTotals[5 - offset]
    });
  }

  return {
    budget: 200000,
    darkMode: false,
    pastMonths,
    purchases: [
      {
        id: 'seed-1',
        name: '크리넥스 3겹 화장지 30롤',
        category: '욕실·세탁',
        price: 21900,
        date: today,
        store: '쿠팡',
        qty: 1,
        cycleDays: 45,
        icon: 'tissue'
      },
      {
        id: 'seed-2',
        name: '삼다수 무라벨 2L 12병',
        category: '식료품',
        price: 11800,
        date: today,
        store: '쿠팡',
        qty: 2,
        cycleDays: 14,
        icon: 'water'
      },
      {
        id: 'seed-3',
        name: '퍼실 파워젤 세탁세제 2.7L',
        category: '욕실·세탁',
        price: 16900,
        date: addDaysISO(today, -37),
        store: '이마트',
        qty: 1,
        cycleDays: 40,
        icon: 'detergent'
      },
      {
        id: 'seed-4',
        name: '프로쉬 알로에 주방세제',
        category: '주방',
        price: 7900,
        date: addDaysISO(today, -29),
        store: '마켓컬리',
        qty: 1,
        cycleDays: 35,
        icon: 'dish'
      },
      {
        id: 'seed-5',
        name: '유기농 현미 4kg',
        category: '식료품',
        price: 24500,
        date: addDaysISO(today, -3),
        store: '마켓컬리',
        qty: 1,
        cycleDays: 30,
        icon: 'rice'
      },
      {
        id: 'seed-6',
        name: '다우니 실내건조 섬유유연제',
        category: '욕실·세탁',
        price: 13400,
        date: addDaysISO(today, -5),
        store: '쿠팡',
        qty: 1,
        cycleDays: 35,
        icon: 'softener'
      },
      {
        id: 'seed-7',
        name: '지퍼백 중형 100매',
        category: '주방',
        price: 6500,
        date: addDaysISO(today, -5),
        store: '다이소',
        qty: 2,
        cycleDays: 45,
        icon: 'sponge'
      },
      {
        id: 'seed-8',
        name: '센소다인 치약 3입',
        category: '생활잡화',
        price: 15800,
        date: addDaysISO(today, -56),
        store: '코스트코',
        qty: 1,
        cycleDays: 60,
        icon: 'toothpaste'
      },
      {
        id: 'seed-9',
        name: '키친타월 150매 6롤',
        category: '주방',
        price: 8900,
        date: addDaysISO(today, -2),
        store: '쿠팡',
        qty: 1,
        cycleDays: 25,
        icon: 'towel'
      }
    ],
    shopping: [
      {
        id: 'shop-1',
        name: '퍼실 세탁세제 2.7L',
        category: '욕실·세탁',
        estPrice: 16900,
        icon: 'detergent',
        hint: '3일 뒤에 떨어져요',
        done: false
      },
      {
        id: 'shop-2',
        name: '센소다인 치약 3입',
        category: '생활잡화',
        estPrice: 15800,
        icon: 'toothpaste',
        hint: '4일 뒤에 떨어져요',
        done: false
      },
      {
        id: 'shop-3',
        name: '프로쉬 주방세제',
        category: '주방',
        estPrice: 7900,
        icon: 'dish',
        hint: '6일 뒤에 떨어져요',
        done: false
      },
      {
        id: 'shop-4',
        name: '캡형 물티슈 10팩',
        category: '생활잡화',
        estPrice: 11500,
        icon: 'towel',
        hint: '직접 적었어요',
        done: true
      }
    ]
  };
}

export function loadState(): DaystowState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<DaystowState>;
    const fallback = createInitialState();
    return {
      budget: typeof parsed.budget === 'number' && parsed.budget > 0 ? parsed.budget : fallback.budget,
      darkMode: Boolean(parsed.darkMode),
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : fallback.purchases,
      shopping: Array.isArray(parsed.shopping) ? parsed.shopping : fallback.shopping,
      pastMonths: Array.isArray(parsed.pastMonths) && parsed.pastMonths.length > 0 ? parsed.pastMonths : fallback.pastMonths
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: DaystowState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}
