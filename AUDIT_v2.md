# AUDIT v2 — Product Catalog Monorepo Template

**Date:** 2026-06-09  
**Scope:** Full monorepo — code quality, architecture, testing, CI/CD, security  
**Confidence:** High (34 source files read)

---

## Executive Summary

Зрелый production-ready React-монорепозиторий с отличной технической базой. Применены современные паттерны: MobX для клиентского состояния, TanStack Query для серверного, feature flags с fallback-режимом, строгий TypeScript, CI/CD с security-сканированием, оптимизированный Docker multi-stage build.

**Общая оценка: 7.1 / 10**

| Категория | Оценка | Примечание |
|-----------|--------|-----------|
| Архитектура | 8/10 | Отличное разделение ответственности |
| Качество кода | 7/10 | Strict TS, линтинг, но есть небезопасные приведения типов |
| Тестирование | 2/10 | Vitest настроен, но только 3 теста — критический пробел |
| Документация | 8/10 | Отличный README, нет CONTRIBUTING/CHANGELOG |
| CI/CD | 9/10 | Полные пайплайны, security-сканирование, Dependabot |
| Безопасность | 6/10 | Auth-токен в localStorage, нет валидации URL-параметров |
| Производительность | 8/10 | Code splitting, кэширование запросов, debounce |
| DX | 8/10 | Хорошие скрипты, кэш Turborepo, нет watch-режимов |
| DevOps | 9/10 | Multi-stage Docker, frozen lockfile, Nginx-оптимизации |

---

## 1. Структура проекта

```
monorep-template/
├── apps/
│   └── web/                 # React SPA (Vite)
│       └── src/
│           ├── api/         # TanStack Query hooks, mock-данные
│           ├── components/  # UI + domain-компоненты
│           ├── hooks/       # Кастомные React hooks
│           ├── lib/         # Утилиты (axios, queryClient, flagsmith)
│           ├── pages/       # Страницы
│           ├── stores/      # MobX сторы
│           ├── styles/      # Tailwind + темы
│           └── types/       # Дополнения к типам
├── packages/
│   ├── shared-types/        # Общие TypeScript-типы
│   ├── ui/                  # Shared UI (shadcn-based)
│   └── config-eslint/       # Централизованный ESLint
├── .github/workflows/       # CI/CD пайплайны
├── docker/nginx.conf
├── Dockerfile
├── turbo.json
└── pnpm-workspace.yaml
```

**Оценка: ✅ Хорошо.** Чёткое разделение на apps/packages, изоляция зависимостей.

---

## 2. Технологический стек

| Слой | Технология | Версия | Оценка |
|------|-----------|--------|--------|
| Package manager | pnpm workspaces | 9.15.0 | ✅ |
| Monorepo | Turborepo | 2.3.3 | ✅ |
| Build | Vite | 6.0.7 | ✅ |
| UI | React | 18.3.1 | ✅ |
| Типы | TypeScript | 5.7.2 | ✅ strict mode |
| Client state | MobX | 6.16.1 | ✅ |
| Server state | TanStack Query | 5.101.0 | ✅ |
| Таблица | TanStack Table | 8.21.3 | ✅ |
| Feature flags | Flagsmith | 12.0.1 | ✅ |
| Стили | Tailwind CSS 3 + Radix UI | 3.4.17 | ✅ |
| HTTP | Axios | 1.17.0 | ✅ |
| Линтинг | ESLint flat config | 9.18.0 | ✅ |
| Форматирование | Prettier | 3.4.2 | ✅ |
| Тесты | Vitest | 1.0.0 | ⚠️ не используется |

---

## 3. Качество кода и TypeScript

### Конфигурация TypeScript

`tsconfig.base.json` включает: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` — **отличная строгость**.

### Найденные проблемы

#### 3.1 Небезопасное приведение типов в ProductTable — MEDIUM

**Файл:** `apps/web/src/components/ProductTable.tsx:188`

```typescript
// Текущий код:
const colId = header.id as keyof Product;

// Проблема: header.id — произвольная строка, не гарантированный keyof Product
// FiltersStore.setSort ожидает keyof ProductFilters, не keyof Product
```

**Исправление:**
```typescript
type SortableColumn = 'name' | 'price' | 'rating' | 'createdAt' | 'id';
const SORTABLE_COLUMNS = ['name', 'price', 'rating', 'createdAt', 'id'] as const;

if (SORTABLE_COLUMNS.includes(header.id as SortableColumn)) {
  filtersStore.setSort(header.id as SortableColumn);
}
```

#### 3.2 Приведение без валидации в FiltersStore — MEDIUM

**Файл:** `apps/web/src/stores/filtersStore.ts:38`

```typescript
// Текущий код:
result.sortBy = params.get('sortBy') as keyof ProductFilters;

// Проблема: URL может содержать произвольную строку ⚠️
```

**Исправление:** добавить runtime-проверку перед cast (см. п.7).

#### 3.3 Числовые параметры без валидации — LOW

**Файл:** `apps/web/src/stores/filtersStore.ts:36, 37, 41`

```typescript
result.minPrice = Number(params.get('minPrice'));  // → NaN если пусто
result.page = Number(params.get('page'));           // → 0 или отрицательное
```

---

## 4. Архитектура

### State management

**Паттерн:** MobX (client state) + TanStack Query (server state) — **архитектурно правильное разделение**.

```
FiltersStore (MobX) → computed currentFilters
    ↓
ProductTable (observer)
    ↓
useProducts(filters) → queryKey включает фильтры
    ↓ автоматический refetch при изменении фильтров
```

Сильные стороны:
- `runInAction()` в FeatureFlagsStore для async-обновлений ✅
- `placeholderData: (prev) => prev` предотвращает мерцание таблицы ✅
- `staleTime: Infinity` для категорий (не меняются) ✅
- Debounce 300ms для поиска ✅

### URL-персистентность фильтров

`filtersStore.ts` корректно сериализует/десериализует фильтры в URLSearchParams через `history.replaceState()`. Проблема — отсутствие runtime-валидации десериализованных значений (см. п.7).

### Обработка ошибок

**Хорошо:**
- ErrorBoundary в ProductTable и ProductsPage ✅
- Flagsmith с try/catch и fallback на mock-режим ✅
- Error state UI в ProductTable ✅

**Пробел:** нет глобального обработчика `unhandledrejection`:

```typescript
// Добавить в main.tsx:
window.addEventListener('unhandledrejection', (event) => {
  rootStore.ui.notify('Неожиданная ошибка. Обновите страницу.', 'error');
});
```

---

## 5. Тестирование — КРИТИЧЕСКИЙ ПРОБЕЛ

### Текущее состояние

- Единственный тестовый файл: `apps/web/src/lib/__tests__/cn.test.ts`
- 3 теста для утилиты `cn()`
- Покрытие: < 5% (оценочно)

### Баг конфигурации Vitest

**Файл:** `apps/web/vitest.config.ts:5`

```typescript
// Текущий код — НЕВЕРНО:
environment: 'node',

// Исправление:
environment: 'jsdom',        // React нужен DOM
setupFiles: ['./vitest.setup.ts'],
```

React-компоненты используют DOM API (refs, ResizeObserver и др.), которых нет в Node-окружении.

### Что необходимо добавить

**Приоритет 1 — высокий:**
- FiltersStore: URL-синхронизация, actions, computed-свойства
- ProductTable: рендеринг, сортировка, пагинация, empty state
- API hooks: кэширование, error-состояния

**Приоритет 2 — средний:**
- FeatureFlagsStore: инициализация
- ErrorBoundary: перехват ошибок
- UiStore: переключение темы

**Приоритет 3 — желательно:**
- E2E-тесты (Playwright)
- Accessibility (a11y)

**Ориентировочные трудозатраты:** 40–60 часов до 80% покрытия.

---

## 6. Конфигурация и сборка

### Переменные окружения

`.env.example` документирует все переменные, mock-режим позволяет запускать без внешних зависимостей — **хорошая практика**.

**Пробел:** нет валидации в коде, что обязательные переменные установлены.

### Vite — отлично

Ручная стратегия чанков:

```typescript
manualChunks: {
  react: ['react', 'react-dom', 'react-router-dom'],
  query: ['@tanstack/react-query'],
  table: ['@tanstack/react-table'],
  mobx: ['mobx', 'mobx-react-lite'],
  radix: [...],
}
```

Оценочный размер bundle gzip: **~155–180 KB** — приемлемо для SPA.

### Dockerfile — отлично

- Multi-stage build: deps → builder → runner ✅
- `--frozen-lockfile` для воспроизводимости ✅
- Alpine base, Node 20 LTS ✅
- Env-переменные подставляются на этапе build ✅

### Nginx

- SPA routing (404 → index.html) ✅
- Gzip-компрессия ✅
- Кэш 1 год для хэшированных ассетов ✅
- No-cache для index.html ✅

**Пробел:** нет заголовка Content-Security-Policy.

---

## 7. Безопасность

### 7.1 Нет валидации URL-параметров — MEDIUM

**Файл:** `apps/web/src/stores/filtersStore.ts:34–41`

Пользователь может передать произвольное значение через URL: `/products?category=admin&page=-1`.

**Исправление:**
```typescript
const VALID_CATEGORIES = ['electronics', 'clothing', 'books', 'home', 'sports', 'toys', 'automotive', 'health', 'all'] as const;
const VALID_SORT = ['name', 'price', 'rating', 'createdAt', 'id'] as const;

const cat = params.get('category');
if (cat && VALID_CATEGORIES.includes(cat as any)) {
  result.category = cat as ProductCategory | 'all';
}

const page = Number(params.get('page'));
if (Number.isInteger(page) && page > 0) result.page = page;
```

### 7.2 Auth-токен в localStorage — MEDIUM

**Файл:** `apps/web/src/lib/axiosInstance.ts:13–16`

Хранение в localStorage уязвимо для XSS (нет `httpOnly`).

**Рекомендация для production:** использовать httpOnly cookies, настроенные на стороне бэкенда. Реализовывать только при добавлении реальной аутентификации.

### 7.3 Отсутствие CSP-заголовка — LOW

**Файл:** `docker/nginx.conf`

```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https:" always;
```

### 7.4 Нет pre-commit проверки секретов — LOW

Рекомендуется Husky + lint-staged для предотвращения случайного коммита `.env`-файлов.

---

## 8. CI/CD

### Пайплайны

| Workflow | Триггер | Шаги | Оценка |
|----------|---------|------|--------|
| `ci.yml` | push/PR → main/develop | lint → typecheck → test → build → Trivy scan | ✅ Отлично |
| `docker-build.yml` | После CI на main | Build & push GHCR | ✅ Отлично |
| `quality.yml` | push/PR | coverage + Codecov | ✅ Хорошо |

**Замечание:** `quality.yml:47` запускает `pnpm lint || true` (ошибки игнорируются). Это избыточно — lint уже есть в `ci.yml`. Рекомендуется убрать или оставить только coverage.

### Dependabot

- npm: еженедельно (пн 03:00 UTC) → develop ✅
- docker: еженедельно (пн 04:00 UTC) ✅
- github-actions: ежемесячно ✅

---

## 9. Developer Experience

### Скрипты

Базовые скрипты есть. **Отсутствуют:**

```json
{
  "typecheck": "turbo run typecheck",
  "lint:fix": "turbo run lint -- --fix",
  "test:watch": "turbo run test -- --watch",
  "test:coverage": "turbo run test -- --coverage"
}
```

### Документация

README.md — образцовый: quick start, tech stack, архитектурная диаграмма, три режима Flagsmith, Docker-инструкции, interview talking points.

**Отсутствует:** CONTRIBUTING.md, CHANGELOG.md.

---

## 10. Рекомендации по приоритетам

### Высокий приоритет (недели 1–2, ~20 ч)

- [ ] Исправить `vitest.config.ts`: `environment: 'jsdom'`
- [ ] Написать 20–30 юнит-тестов (FiltersStore, ProductTable, hooks)
- [ ] Добавить runtime-валидацию URL-параметров в `filtersStore.ts`
- [ ] Добавить глобальный обработчик `unhandledrejection` в `main.tsx`

### Средний приоритет (недели 3–4, ~15 ч)

- [ ] Типобезопасность в TanStack Table (`SortableColumn` enum)
- [ ] CONTRIBUTING.md
- [ ] Pre-commit hooks (Husky + lint-staged)
- [ ] Скрипты `typecheck`, `lint:fix`, `test:watch`

### Низкий приоритет (недели 5–6, ~20 ч)

- [ ] E2E-тесты (Playwright)
- [ ] CSP-заголовок в nginx.conf
- [ ] Аудит доступности (a11y)
- [ ] CHANGELOG.md

**Суммарные трудозатраты до «production ready»: ~55 часов**

---

## Сильные стороны проекта

1. Современный стек с правильными архитектурными решениями
2. Строгий TypeScript + ESLint flat config
3. Грамотное разделение состояния: MobX (client) / TanStack Query (server)
4. URL-персистентность фильтров с поддержкой bookmarks
5. Комплексный CI/CD с security-сканированием
6. Оптимизированный Docker + Nginx
7. Образцовый README

## Основные пробелы

1. Критически мало тестов (< 5% покрытия)
2. Баг конфигурации Vitest (node вместо jsdom)
3. Отсутствие валидации URL-параметров
4. Auth-токен в localStorage (риск XSS)
5. Нет глобальной обработки unhandledrejection

---

*Аудит выполнен: 2026-06-09 | Инструмент: Claude Code | Проанализировано файлов: 34*
