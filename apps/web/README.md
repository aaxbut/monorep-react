# @repo/web

React SPA — каталог товаров с фильтрацией, сортировкой и пагинацией.

## Стек

| Слой | Технология |
|------|-----------|
| Сборка | Vite 6 |
| UI | React 18 + TypeScript 5.7 (strict) |
| Стилизация | Tailwind CSS 3 + Radix UI + shadcn/ui |
| Клиентский стейт | MobX 6 |
| Серверный стейт | TanStack Query 5 |
| Таблица | TanStack Table 8 |
| Feature flags | Flagsmith 12 |
| Роутинг | React Router DOM 7 |
| HTTP | Axios 1 |
| Тесты | Vitest 1 + Testing Library |

---

## Структура

```
src/
├── api/
│   ├── hooks.ts          # TanStack Query хуки: useProducts, useCategories
│   └── mockData.ts       # 120 mock-товаров (используется при VITE_USE_MOCK_DATA=true)
├── components/
│   ├── ui/               # Radix-based shadcn компоненты (Button, Select, Skeleton …)
│   ├── ProductTable.tsx  # Таблица с сортировкой, пагинацией, скелетонами
│   ├── ProductFilters.tsx # Панель фильтров
│   ├── Navbar.tsx
│   ├── Toaster.tsx
│   └── ErrorBoundary.tsx
├── hooks/
│   └── useFeatureFlag.ts # Хук-обёртка над FeatureFlagsStore
├── lib/
│   ├── axiosInstance.ts  # Axios с baseURL и auth-заголовком
│   ├── queryClient.ts    # Настройки TanStack QueryClient
│   ├── flagsmith.ts      # Инициализация Flagsmith + DEFAULT_FLAGS
│   └── cn.ts             # Утилита clsx + tailwind-merge
├── pages/
│   ├── HomePage.tsx
│   └── ProductsPage.tsx
├── stores/
│   ├── rootStore.ts          # Синглтон + React Context + useStore()
│   ├── filtersStore.ts       # Фильтры каталога + синхронизация с URL
│   ├── uiStore.ts            # Тема (light/dark/custom) + уведомления
│   └── featureFlagsStore.ts  # Загрузка и хранение флагов Flagsmith
├── styles/
│   ├── globals.css       # Tailwind directives + CSS-переменные shadcn
│   └── custom.css        # Переопределения темы, .theme-custom
└── types/
    └── jest-dom.d.ts     # Референс на @testing-library/jest-dom
```

---

## Запуск

```bash
# Из корня монорепозитория
pnpm --filter @repo/web dev       # dev-сервер на :3000
pnpm --filter @repo/web build     # TypeScript + Vite build → dist/
pnpm --filter @repo/web test      # Vitest (88 тестов)
pnpm --filter @repo/web lint      # ESLint --max-warnings 0
```

Или через Turborepo из корня (запускает все apps):

```bash
pnpm dev
pnpm build
```

---

## Переменные окружения

Скопируйте `.env.example` → `.env` и заполните:

```env
VITE_API_URL=http://localhost:4000      # URL бэкенда
VITE_FLAGSMITH_ENV_ID=mock             # "mock" или реальный Environment Key
VITE_USE_MOCK_DATA=true                # true = работа без бэкенда
```

При `VITE_USE_MOCK_DATA=true` приложение использует 120 локальных товаров из `src/api/mockData.ts` и не делает HTTP-запросов.

---

## Архитектура стейта

Стейт разделён на два независимых слоя:

```
┌──────────────────────────────────────┐
│             UI (observer)            │
└──────────┬───────────────────────────┘
           │
  ┌────────▼────────┐   ┌──────────────────────┐
  │   MobX Stores   │   │   TanStack Query      │
  │ (клиентский)    │   │   (серверный)         │
  │                 │   │                       │
  │ FiltersStore ───┼──▶│ useProducts(filters)  │
  │ UiStore         │   │ useCategories()       │
  │ FeatureFlags    │   └──────────────────────┘
  └─────────────────┘
```

**Правило:** всё, что относится к UI-состоянию (фильтры, тема, уведомления) — MobX. Данные с сервера (кеш, загрузка, ошибки) — TanStack Query.

### FiltersStore

Центральный стор фильтров каталога. Автоматически синхронизирует состояние с URL query params через `history.replaceState`:

```
/products?search=ноутбук&category=electronics&page=2&sortBy=price&sortOrder=desc
```

При инициализации читает URL и восстанавливает фильтры. Все входящие параметры из URL проходят runtime-валидацию:
- `category`, `sortBy`, `sortOrder` — whitelist-проверка
- `page`, `limit`, `minPrice`, `maxPrice` — числовой диапазон + тип (Integer/Finite)
- `search` — обрезается до 200 символов

### UiStore

Управляет темой (`light` / `dark` / `custom`) с персистентностью в `localStorage` и очередью уведомлений.

### FeatureFlagsStore

Инициализируется в `main.tsx` до первого рендера. Поддерживает три режима: mock (локальные значения), облачный Flagsmith, self-hosted Flagsmith.

---

## Тестирование

Конфигурация: `vitest.config.ts` — среда `jsdom`, path aliases, setup-файл с моками DOM API.

```bash
pnpm --filter @repo/web test
```

| Файл | Тестов | Покрытие |
|------|--------|----------|
| `stores/__tests__/filtersStore.test.ts` | 68 | ~98% |
| `components/__tests__/ProductTable.test.tsx` | 17 | ~80% |
| `lib/__tests__/cn.test.ts` | 3 | 100% |

---

## Path aliases

Настроены в `tsconfig.json` и `vite.config.ts`:

| Alias | Путь |
|-------|------|
| `@/*` | `src/*` |
| `@api/*` | `src/api/*` |
| `@components/*` | `src/components/*` |
| `@pages/*` | `src/pages/*` |
| `@stores/*` | `src/stores/*` |
| `@lib/*` | `src/lib/*` |
| `@types/*` | `src/types/*` |
