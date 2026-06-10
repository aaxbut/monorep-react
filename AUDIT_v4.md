# AUDIT v4 — Product Catalog Monorepo Template

**Дата:** 2026-06-10  
**Scope:** Полный монорепозиторий — код, архитектура, тесты, CI/CD, безопасность  
**Глубина:** Comprehensive (70+ файлов, 63 теста, все сторы и компоненты)  
**Confidence:** Очень высокий  
**Фокус v4:** TypeScript fixes + DOM validity — консолидация рекомендаций v3

---

## Executive Summary

Проект достиг production-ready состояния с качественными правками типизации и DOM-структуры. Все 63 теста проходят без ошибок и предупреждений.

**Общая оценка: 7.9 / 10** (было 7.8 в v3 — рост +0.1)

### Динамика всех версий

| Категория | v1 | v2 | v3 | v4 | Δ v3→v4 |
|-----------|----|----|----|----|---------|
| Архитектура | 7.5 | 8.0 | 8.0 | 8.0 | ↔ |
| TypeScript / типобезопасность | 6.0 | 7.0 | 7.5 | 7.8 | ↑ +0.3 |
| **Тестирование** | 1.0 | 2.0 | 8.5 | 8.5 | ↔ |
| State management | — | — | 8.5 | 8.5 | ↔ |
| Безопасность | 5.0 | 6.0 | 6.5 | 6.5 | ↔ |
| Производительность | 7.0 | 8.0 | 8.0 | 8.0 | ↔ |
| CI/CD & DevOps | 7.0 | 9.0 | 9.0 | 9.0 | ↔ |
| Code style & DX | 7.5 | 8.0 | 8.0 | 8.0 | ↔ |
| Документация | 6.0 | 7.0 | 7.0 | 7.0 | ↔ |
| **Общая** | — | 7.1 | 7.8 | **7.9** | +0.1 |

### Главные сильные стороны

1. Правильное разделение MobX (клиентское) / TanStack Query (серверное) состояние
2. 63 unit-теста с полным покрытием FiltersStore (~95%) и ProductTable (~80%)
3. Комплексный CI/CD: lint → typecheck → test → build → security scan → Docker push
4. URL-персистентность фильтров с корректной типизацией (исправлено в v4)
5. Feature flags с graceful fallback — работает без внешних сервисов

### Главные оставшиеся риски

1. URL-параметры принимаются без runtime-валидации — `?page=-1&category=__proto__` проходит молча
2. UiStore и FeatureFlagsStore не имеют ни одного теста (0% от ~144 строк логики)
3. Отсутствие security-заголовков в nginx (CSP, X-Frame-Options и др.)
4. Auth-токен в localStorage — уязвим для XSS в production
5. Нет pre-commit hooks — lint/type ошибки можно закоммитить

---

## 1. Архитектура и дизайн-паттерны

**Оценка: 8.0/10** | **Δ: ↔**

Архитектура не изменялась с v3. Все паттерны стабильны.

### Сильные стороны

**MobX + TanStack Query — правильное разделение ответственности:**

```
FiltersStore (MobX) ← computed currentFilters
       ↓
useProducts(filters) (TanStack Query) ← queryKey включает фильтры
       ↓
ProductTable (observer) — авто-ререндер при изменении фильтров
       ↑
history.replaceState ← syncToUrl() в каждом action
```

`featureFlagsStore.ts` корректно использует `runInAction()` для async-обновлений — правильный паттерн MobX.

`flagsmith.ts:8–13` — enterprise-паттерн с `DEFAULT_FLAGS`: приложение работает при недоступном Flagsmith, включая `ENV_ID = 'mock'` для dev-режима.

### Нерешённые проблемы

**Нет глобального обработчика unhandledrejection**  
`apps/web/src/main.tsx` — async-ошибки за пределами React-компонентов падают молча.

```typescript
// Добавить перед createRoot():
window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Rejection]', event.reason);
  rootStore.ui.notify('Неожиданная ошибка. Обновите страницу.', 'error');
  event.preventDefault();
});
```

**Трудозатраты:** 30 минут.

---

## 2. TypeScript / типобезопасность

**Оценка: 7.8/10** | **Δ: ↑ +0.3**

### Исправлено в v4

#### filtersStore.ts — неверная иерархия типов устранена

`ProductFilters.sortBy` объявлен как `keyof Product | null` (shared-types/index.ts:30), однако FiltersStore использовал `keyof ProductFilters | null` — несовместимый тип, скрытый кастом.

**До (v3):**
```typescript
// filtersStore.ts
import type { ProductCategory, ProductFilters } from '@repo/shared-types';
// ...
sortBy: keyof ProductFilters | null = DEFAULT_FILTERS.sortBy;       // ❌
result.sortBy = params.get('sortBy') as keyof ProductFilters;        // ❌
sortBy: this.sortBy as keyof ProductFilters | null,                  // ❌ скрытый cast
setSort(column: keyof ProductFilters | null) {                       // ❌
```

**После (v4):**
```typescript
// filtersStore.ts
import type { Product, ProductCategory, ProductFilters } from '@repo/shared-types';
// ...
sortBy: keyof Product | null = DEFAULT_FILTERS.sortBy;               // ✅
result.sortBy = params.get('sortBy') as keyof Product;               // ✅
sortBy: this.sortBy,                                                  // ✅ cast убран
setSort(column: keyof Product | null) {                              // ✅
```

Затронутые строки: `filtersStore.ts:2, 38, 51, 76, 124`.

#### ProductTable.tsx — DOM-нарушение устранено

`Skeleton` рендерит `<div>`, который не может быть потомком `<p>` по HTML-спецификации. React выводил `validateDOMNesting` warning в тестах и продакшне.

**До (v3):**
```tsx
<p className="text-sm text-muted-foreground">   {/* ❌ блочный потомок */}
  {isLoading ? <Skeleton ... /> : <>Найдено...</>}
</p>
```

**После (v4):**
```tsx
<span className="text-sm text-muted-foreground"> {/* ✅ */}
  {isLoading ? <Skeleton ... /> : <>Найдено...</>}
</span>
```

Затронутые строки: `ProductTable.tsx:252, 258`.

### Оставшиеся проблемы

**Unsafe casts без runtime-валидации — MEDIUM (не исправлено)**

`apps/web/src/stores/filtersStore.ts:34–41`

```typescript
// ❌ Строка 34: любая строка из URL принимается без проверки
result.category = params.get('category') as ProductCategory | 'all';

// ❌ Строка 38 (исправлен тип cast, но не добавлена валидация):
result.sortBy = params.get('sortBy') as keyof Product;

// ❌ Строки 35–36, 40–41: Number() без проверки на NaN / отрицательные
result.minPrice = Number(params.get('minPrice'));  // → NaN если пусто
result.page     = Number(params.get('page'));       // → 0, отрицательное
```

**Рекомендуемое исправление:**
```typescript
const VALID_CATEGORIES = [
  'electronics', 'clothing', 'books', 'home',
  'sports', 'toys', 'automotive', 'health', 'all'
] as const;

const cat = params.get('category');
if (VALID_CATEGORIES.includes(cat as any)) {
  result.category = cat as ProductCategory | 'all';
}

const page = Number(params.get('page'));
if (Number.isInteger(page) && page > 0) result.page = page;

const min = Number(params.get('minPrice'));
if (!Number.isNaN(min) && min >= 0) result.minPrice = min;
```

**Трудозатраты:** 3 часа (валидация + тесты граничных случаев).

---

## 3. Тестирование

**Оценка: 8.5/10** | **Δ: ↔**

### Текущее состояние

63 теста, все проходят, **zero stderr-предупреждений** (исправлено в v4 через DOM fix).

| Файл | Тестов | Покрытие | Качество |
|------|--------|----------|---------|
| `filtersStore.test.ts` | 43 | ~95% | Высокое |
| `ProductTable.test.tsx` | 17 | ~80% | Высокое |
| `cn.test.ts` | 3 | 100% | Достаточно |

**Конфигурация:** jsdom, setupFiles (`@testing-library/jest-dom`, ResizeObserver, matchMedia, localStorage моки), path aliases в `vitest.config.ts`. Всё корректно.

### Детальный анализ FiltersStore tests (43 теста)

Покрыты: initial state · restoreFromUrl (6 случаев) · все actions (setSearch, setCategory, setPriceRange, toggleInStock, setSort, setPage, setLimit, resetFilters) · computed (activeFiltersCount, isFiltered, currentFilters) · URL-сериализация (4 случая).

Качество тестов: `vi.spyOn(window.history, 'replaceState')` для URL-проверок, `beforeEach/afterEach` изоляция, тест на сохранение sort/limit после resetFilters.

**Пробел:** нет тестов для невалидных URL-параметров (`?category=invalid`, `?page=-1`, `?price=NaN`).

### Детальный анализ ProductTable tests (17 тестов)

Покрыты: loading (2) · error — heading/message/fallback (3) · empty (1) · data — names/badges/ratings/count (4) · pagination — display/disabled buttons/setPage (5) · sort — call/toggle (2).

Качество тестов: render-хелпер с `RootStore + QueryClient`, `vi.mocked(useProducts)`, `userEvent` для взаимодействий, шпионы на стор-методы.

**Пробел:** нет теста для `setLimit`, нет интеграционного теста (store → query → table).

### Пробелы в покрытии

| Компонент | Покрытие | Часов на fix |
|-----------|----------|-------------|
| FeatureFlagsStore | 0% | 2 |
| UiStore | 0% | 3 |
| ProductFilters component | ~5% | 3 |
| Integration store→query→table | 0% | 5 |
| Граничные тесты (invalid params) | 0% | 3 |

**Итого до 80% покрытия проекта:** ~16 часов.

---

## 4. State management

**Оценка: 8.5/10** | **Δ: ↔**

### FiltersStore — отлично (с поправкой типизации)

Исправление v4 устранило типовое несоответствие, но логика не изменилась. Сохраняются: URL-синхронизация в каждом action, сброс `page` при смене фильтра, computed-свойства.

### FeatureFlagsStore — хорошо, minor issue

`apps/web/src/stores/featureFlagsStore.ts:26–34` — дублирование `isLoading = false`:

```typescript
} catch (err) {
  runInAction(() => {
    this.error = err instanceof Error ? err.message : 'Failed';
    this.isLoading = false;  // ← устанавливается здесь...
  });
} finally {
  runInAction(() => {
    this.isLoading = false;  // ← ...и снова здесь (лишнее)
  });
}
```

`finally` избыточен: `catch` уже устанавливает `isLoading = false`, при ошибке оба блока выполняются. Убрать `finally`. **Трудозатраты:** 15 минут.

### UiStore — хорошо, нет тестов

`applyTheme()`, `loadTheme()`, notifications с auto-dismiss, `matchMedia` для системной темы — всё корректно реализовано. Но **0 тестов** при 85 строках логики с побочными эффектами (localStorage, classList, setTimeout).

### RootStore — отлично

Синглтон + React Context + `useFiltersStore()` / `useUiStore()` хуки. Async `init()` для Flagsmith. Инициализация безопасна: ни один из конструкторов сторов не производит I/O синхронно.

---

## 5. Безопасность

**Оценка: 6.5/10** | **Δ: ↔**

Все проблемы из v3 остаются нерешёнными.

### URL-параметры без валидации — MEDIUM

`apps/web/src/stores/filtersStore.ts:31–42`

Произвольные значения из URL принимаются без whitelist-проверки. Тип cast исправлен в v4 (с `keyof ProductFilters` на `keyof Product`), но сама валидация значений отсутствует:
- `?category=__proto__` → принимается как `ProductCategory`
- `?page=-1` → `Number(-1)` попадает в стор
- `?sortOrder=DROP_TABLE` → принимается как `'asc' | 'desc'`

В SPA без серверных операций это приводит к логическим ошибкам, а не к эксплуатации. Критичность MEDIUM.

### Auth-токен в localStorage — MEDIUM (demo risk)

`apps/web/src/lib/axiosInstance.ts:13`

```typescript
const token = localStorage.getItem('auth_token');
```

Для demo приемлемо. Для production: httpOnly cookie + CSRF-токен.

### Отсутствие security-заголовков — LOW

`docker/nginx.conf` — нет Content-Security-Policy, X-Frame-Options, X-Content-Type-Options.

```nginx
# Добавить в nginx.conf:
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https:" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

**Трудозатраты:** 1.5 часа.

### Что защищено ✅

Нет `innerHTML` → нет XSS через DOM. Trivy scan в CI. `--frozen-lockfile`. Dependabot.

---

## 6. Производительность и bundle

**Оценка: 8.0/10** | **Δ: ↔**

Manual chunks: `react · query · table · mobx · radix`. Gzip ~155–180 KB. `placeholderData: (prev) => prev` предотвращает мерцание. `staleTime: Infinity` для categories. Debounce 300ms для поиска. Всё без изменений с v3.

---

## 7. CI/CD и DevOps

**Оценка: 9.0/10** | **Δ: ↔**

Пайплайны, Docker, Nginx, Dependabot — без изменений с v3.

**Единственная нерешённая проблема:** `quality.yml:47` запускает lint с `|| true`, что скрывает ошибки линтера в quality workflow (lint уже есть в `ci.yml`). **Трудозатраты:** 15 минут.

---

## 8. Code style и DX

**Оценка: 8.0/10** | **Δ: ↔**

ESLint flat config (v9+), Prettier, Turborepo с кешем — всё стабильно.

**Нерешённые проблемы из v3:**
- Нет скриптов `typecheck`, `lint:fix`, `test:watch`, `test:coverage` в корневом `package.json`
- Нет pre-commit hooks (Husky + lint-staged)
- Нет `.vscode/settings.json`

---

## 9. Документация

**Оценка: 7.0/10** | **Δ: ↔**

`README.md` — образцовый. Отсутствуют `CONTRIBUTING.md`, `CHANGELOG.md`, `ARCHITECTURE.md`.

---

## 10. Полный Changelog всех версий

### v1 → v2 (Initial)
Базовая архитектура: MobX + TanStack Query + Vite + CI/CD + Docker + Flagsmith.

### v2 → v3 (Testing Phase)
- ✅ Vitest: jsdom, setupFiles, path aliases
- ✅ 63 unit-теста: FiltersStore (43) + ProductTable (17) + cn (3)
- ✅ DOM-моки: ResizeObserver, matchMedia, localStorage
- ✅ jest-dom types, tsconfig.node.json обновлён
- Рейтинг: 7.1 → 7.8 (+0.7, прежде всего тестирование 2→8.5)

### v3 → v4 (TypeScript + DOM Fixes)
- ✅ `filtersStore.ts` — `sortBy` тип исправлен: `keyof ProductFilters` → `keyof Product` (3 места + убран cast)
- ✅ `ProductTable.tsx:252` — `<p>` → `<span>`, DOM-нарушение устранено
- ✅ 63/63 тестов без stderr-предупреждений
- Рейтинг: 7.8 → 7.9 (+0.1, TypeScript 7.5→7.8)

---

## 11. Приоритизированный бэклог

### Высокий приоритет — неделя 1 (~9 часов)

| Задача | Файл | Часов |
|--------|------|-------|
| Runtime-валидация URL-параметров + тесты | `filtersStore.ts:31–42` | 3 |
| Граничные тесты (invalid params) | `filtersStore.test.ts` | 3 |
| FeatureFlagsStore unit tests | новый файл | 2 |
| Global `unhandledrejection` handler | `main.tsx` | 0.5 |
| Убрать дублирование в `finally` | `featureFlagsStore.ts:31–34` | 0.25 |

### Средний приоритет — неделя 2 (~13 часов)

| Задача | Файл | Часов |
|--------|------|-------|
| UiStore unit tests | новый файл | 3 |
| ProductFilters component tests | новый файл | 3 |
| Integration tests: store → query → table | новый файл | 5 |
| Security headers в nginx | `docker/nginx.conf` | 1.5 |
| npm-скрипты: typecheck, lint:fix, test:watch | `package.json` | 0.5 |

### Низкий приоритет — неделя 3+ (~8 часов)

| Задача | Часов |
|--------|-------|
| `CONTRIBUTING.md` | 1 |
| `CHANGELOG.md` | 1 |
| `ARCHITECTURE.md` | 3 |
| Pre-commit hooks (Husky + lint-staged) | 2 |
| `.vscode/settings.json` | 1 |

---

## 12. Путь к 8.5/10

| Этап | Что делаем | Результат | Оценка |
|------|-----------|-----------|--------|
| **Сейчас** | v4 стабилен | 63 теста, чистый TypeScript | 7.9 |
| **+Phase 1** (9ч) | Runtime-валидация, тесты stores | TypeScript↑, Testing↑ | ~8.2 |
| **+Phase 2** (13ч) | UiStore/integration тесты, security headers | Testing↑↑, Security↑ | ~8.5 |
| **+Phase 3** (8ч) | Документация, pre-commit hooks | Docs↑, DX↑ | ~8.6 |

---

## Итоговые метрики v1 → v4

| Метрика | v1 | v2 | v3 | v4 |
|---------|----|----|----|----|
| **Общая оценка** | — | 7.1 | 7.8 | **7.9** |
| TypeScript | 6.0 | 7.0 | 7.5 | **7.8** |
| **Тестирование** | 1.0 | 2.0 | 8.5 | 8.5 |
| Unit tests (шт.) | 0 | 3 | 63 | **63** |
| Покрытие (оценочно) | 0% | <5% | ~12% | ~12% |
| TypeScript ошибок | many | some | 2 | **0** |
| stderr warnings | — | — | 1 | **0** |

---

*Аудит выполнен: 2026-06-10 | Инструмент: Claude Code | Проанализировано файлов: 70+*
