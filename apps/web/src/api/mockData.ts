import type { Product, ProductCategory, ProductFilters, ProductsResponse } from '@repo/shared-types';

// ─── Seeded pseudo-random (deterministic, no external deps) ────────────────
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(42);

const rand = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const pick = <T>(arr: T[]): T => arr[rand(0, arr.length - 1)];

// ─── Product data pools ────────────────────────────────────────────────────
const CATEGORIES: ProductCategory[] = [
  'electronics',
  'clothing',
  'books',
  'home',
  'sports',
  'toys',
  'automotive',
  'health',
];

const NAMES: Record<ProductCategory, string[]> = {
  electronics: [
    'Смартфон Galaxy Pro',
    'Ноутбук UltraBook X1',
    'Наушники AirPods Max',
    'Планшет iPad Air',
    'Монитор 4K UltraWide',
    'Клавиатура механическая',
    'Веб-камера HD',
    'SSD накопитель 1TB',
    'Маршрутизатор Wi-Fi 6',
    'Умная колонка Echo',
    'Фитнес-браслет',
    'Электронная книга',
    'Зарядная станция',
    'USB-C хаб',
    'Игровая мышь',
  ],
  clothing: [
    'Куртка зимняя',
    'Джинсы Slim Fit',
    'Платье летнее',
    'Кроссовки беговые',
    'Пальто классическое',
    'Худи оверсайз',
    'Рубашка Oxford',
    'Спортивные шорты',
    'Шарф шерстяной',
    'Сумка кожаная',
    'Кепка бейсболка',
    'Носки теплые',
  ],
  books: [
    'Clean Code — Мартин',
    'Паттерны проектирования',
    'JavaScript: хорошие части',
    'Атомные привычки',
    'Думай медленно... решай быстро',
    'Сапиенс: краткая история',
    'Мастер и Маргарита',
    'Война и мир',
    'Гарри Поттер и камень',
    '1984 — Оруэлл',
  ],
  home: [
    'Диван угловой',
    'Кофемашина эспрессо',
    'Робот-пылесос',
    'Умный термостат',
    'Блендер мощный',
    'Постельное бельё',
    'Лампа настольная',
    'Фоторамка цифровая',
    'Органайзер для кухни',
    'Коврик для йоги',
  ],
  sports: [
    'Гантели разборные 20кг',
    'Беговая дорожка',
    'Велосипед горный',
    'Мяч футбольный Nike',
    'Ракетка для тенниса',
    'Шлем велосипедный',
    'Перчатки боксерские',
    'Скакалка скоростная',
    'Коврик для фитнеса',
    'Гиря 24кг',
  ],
  toys: [
    'Конструктор LEGO',
    'Настольная игра Catan',
    'Кукла Barbie',
    'Пазл 1000 деталей',
    'Радиоуправляемая машина',
    'Набор для рисования',
    'Мягкая игрушка медведь',
    'Монополия',
  ],
  automotive: [
    'Видеорегистратор 4K',
    'Автомобильный пылесос',
    'GPS навигатор',
    'Автомобильное зарядное',
    'Чехлы на сиденья',
    'Компрессор насос',
    'Ароматизатор',
  ],
  health: [
    'Тонометр электронный',
    'Витамины D3',
    'Массажер для шеи',
    'Весы напольные',
    'Термометр бесконтактный',
    'Ингалятор небулайзер',
    'Ортопедическая подушка',
  ],
};

const TAGS_POOL = [
  'sale',
  'new',
  'popular',
  'eco',
  'premium',
  'limited',
  'bestseller',
  'fragile',
  'heavy',
  'digital',
];

function randomDate(): string {
  const now = Date.now();
  const twoYearsMs = 2 * 365 * 24 * 60 * 60 * 1000;
  return new Date(now - rand(0, twoYearsMs)).toISOString();
}

function generateProduct(id: number): Product {
  const category = pick(CATEGORIES);
  const namePool = NAMES[category];
  const name = `${pick(namePool)} #${id}`;
  const tags: string[] = [];
  for (let i = 0; i < rand(0, 3); i++) {
    const tag = pick(TAGS_POOL);
    if (!tags.includes(tag)) tags.push(tag);
  }

  return {
    id,
    name,
    category,
    price: parseFloat((rand(10, 5000) + rng()).toFixed(2)),
    inStock: rng() > 0.25,
    createdAt: randomDate(),
    description: `Описание товара «${name}». Высокое качество, проверенный бренд.`,
    rating: parseFloat((1 + rng() * 4).toFixed(1)),
    tags,
  };
}

// Generate once — deterministic, always the same 120 products
export const MOCK_PRODUCTS: Product[] = Array.from({ length: 120 }, (_, i) =>
  generateProduct(i + 1),
);

// ─── Mock API functions ────────────────────────────────────────────────────

export async function fetchProducts(filters: ProductFilters): Promise<ProductsResponse> {
  // Simulate network latency
  await new Promise((r) => setTimeout(r, rand(200, 500)));

  let result = [...MOCK_PRODUCTS];

  // Filter: search
  if (filters.search.trim()) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q),
    );
  }

  // Filter: category
  if (filters.category !== 'all') {
    result = result.filter((p) => p.category === filters.category);
  }

  // Filter: price range
  if (filters.minPrice !== null) {
    result = result.filter((p) => p.price >= filters.minPrice!);
  }
  if (filters.maxPrice !== null) {
    result = result.filter((p) => p.price <= filters.maxPrice!);
  }

  // Filter: in stock
  if (filters.inStockOnly) {
    result = result.filter((p) => p.inStock);
  }

  // Sort
  if (filters.sortBy) {
    const key = filters.sortBy;
    const dir = filters.sortOrder === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'string' && typeof bv === 'string') {
        return av.localeCompare(bv) * dir;
      }
      return (av < bv ? -1 : av > bv ? 1 : 0) * dir;
    });
  }

  const total = result.length;
  const totalPages = Math.ceil(total / filters.limit);
  const start = (filters.page - 1) * filters.limit;
  const data = result.slice(start, start + filters.limit);

  return { data, total, page: filters.page, limit: filters.limit, totalPages };
}

export async function fetchProductById(id: number): Promise<Product | null> {
  await new Promise((r) => setTimeout(r, 150));
  return MOCK_PRODUCTS.find((p) => p.id === id) ?? null;
}

export async function fetchCategories(): Promise<ProductCategory[]> {
  await new Promise((r) => setTimeout(r, 100));
  return [...CATEGORIES];
}
