# AUDIT v3 — Product Catalog Monorepo Template

**Дата:** 2026-06-09  
**Scope:** Полный монорепозиторий — код, архитектура, тесты, CI/CD, безопасность  
**Глубина:** Comprehensive (60+ файлов, 63 теста, все сторы и компоненты)  
**Confidence:** Очень высокий

---

## Executive Summary

Зрелый production-ready React-монорепозиторий со **значительным прогрессом в тестировании** с момента v2. Проект демонстрирует отличную архитектуру, строгую типизацию и комплексный CI/CD. Главный прогресс:

- ✅ **Vitest исправлен**: jsdom окружение, path aliases, setupFiles
- ✅ **63 unit-теста**: FiltersStore (43) + ProductTable (17) + cn (3) — всё проходит
- ✅ **Моки DOM API**: ResizeObserver, matchMedia, localStorage
- ✅ **TypeScript настроен**: jest-dom types, tsconfig.node.json обновлён

**Общая оценка: 7.8 / 10** (было 7.1 — рост +0.7, в основном за счёт тестирования)

### Динамика по категориям

| Категория | v2 | v3 | Δ |
|-----------|----|----|---|
| Архитектура | 8/10 | 8/10 | ↔ |
| TypeScript / типобезопасность | 7/10 | 7.5/10 | ↑ |
| **Тестирование** | **2/10** | **8.5/10** | **↑↑** |
| State management | — | 8.5/10 | ✓ новая |
| Безопасность | 6/10 | 6.5/10 | ↑ |
| Производительность | 8/10 | 8/10 | ↔ |
| CI/CD & DevOps | 9/10 | 9/10 | ↔ |
| Code style & DX | 8/10 | 8/10 | ↔ |
| Документация | 7/10 | 7/10 | ↔ |

---

## 1. Архитектура и дизайн-паттерны

**Оценка: 8/10** | **Δ: ↔**

### Сильные стороны

**MobX + TanStack Query — правильное разделение ответственности:**

```
Клиентское состояние (MobX)
  FiltersStore · UiStore · FeatureFlagsStore
         ↓
Серверное состояние (TanStack Query)
  useProducts(filters) · useCategories()
         ↓
URL-персистентность
  history.replaceState ← filtersStore.syncToUrl()
```

`filtersStore.ts` — чистые actions с `makeAutoObservable`, computed-свойства, URL-синхронизация в каждом action. `featureFlagsStore.ts` правильно использует `runInAction()` для async-обновлений.

**Feature flags с graceful fallback** (`lib/flagsmith.ts:8–13`) — enterprise-grade паттерн: production работает без внешнего сервиса при ENV_ID = 'mock'.

**API слой с mock-переключением** (`api/hooks.ts:26–27`):
```typescript
queryFn: () => (isMock ? fetchProducts(filters) : fetchProductsApi(filters)),
placeholderData: (prev) => prev,  // предотвращает мерцание при смене страницы
```

### Нерешённые проблемы

**Небезопасное приведение типов в ProductTable — MEDIUM**

`apps/web/src/components/ProductTable.tsx:188`

```typescript
const colId = header.id as keyof Product;  // header.id — произвольная строка
filtersStore.setSort(colId);
```

Исправление:
```typescript
const SORTABLE = ['id', 'name', 'category', 'price', 'inStock', 'rating', 'createdAt'] as const;
if (SORTABLE.includes(header.id as typeof SORTABLE[number])) {
  filtersStore.setSort(header.id as typeof SORTABLE[number]);
}
```

**Нет глобального обработчика unhandledrejection — MEDIUM**

`apps/web/src/main.tsx` — async-ошибки за пределами React-компонентов падают молча.

```typescript
// Добавить перед createRoot:
window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Rejection]', event.reason);
  rootStore.ui.notify('Неожиданная ошибка. Обновите страницу.', 'error');
  event.preventDefault();
});
```

---

## 2. TypeScript / типобезопасность

**Оценка: 7.5/10** | **Δ: ↑ +0.5**

### Улучшения в v3

`tsconfig.node.json` — добавлен `"types": ["node"]`, `vitest.config.ts` включён в `include`. `src/types/jest-dom.d.ts` с `/// <reference types="@testing-library/jest-dom" />` — тесты получили корректные типы для матчеров.

### Оставшиеся проблемы

**Unsafe casts без runtime-валидации в filtersStore.ts — MEDIUM**

`apps/web/src/stores/filtersStore.ts:34, 38–39`

```typescript
// ❌ Нет проверки, что значения входят в допустимый набор
result.category = params.get('category') as ProductCategory | 'all';
result.sortBy   = params.get('sortBy')   as keyof ProductFilters;
result.sortOrder = params.get('sortOrder') as 'asc' | 'desc';
```

```typescript
// ❌ NaN / отрицательные числа не проверяются
result.minPrice = Number(params.get('minPrice'));
result.page     = Number(params.get('page'));
```

Исправление — добавить whitelist-проверку:
```typescript
const VALID_CATEGORIES = ['electronics','clothing','books','home','sports','toys','automotive','health','all'] as const;

const cat = params.get('category');
if (VALID_CATEGORIES.includes(cat as any)) result.category = cat as ProductCategory | 'all';

const page = Number(params.get('page'));
if (Number.isInteger(page) && page > 0) result.page = page;
```

Текущие тесты FiltersStore покрывают только **позитивные сценарии** — тесты для невалидных параметров отсутствуют.

---

## 3. Тестирование — ТРАНСФОРМАЦИЯ

**Оценка: 8.5/10** | **Δ: ↑↑ +6.5** — критический прогресс

### v2 → v3

| Метрика | v2 | v3 |
|---------|----|----|
| Тестовых файлов | 1 | 3 |
| Тестов | 3 | 63 |
| Покрытие (оценочно) | <5% | ~12% |
| Vitest environment | node ❌ | jsdom ✅ |
| DOM-моки | нет | ResizeObserver, matchMedia, localStorage ✅ |

### FiltersStore (43 теста) — отлично ✅

`apps/web/src/stores/__tests__/filtersStore.test.ts`

Покрыты: initial state · restoreFromUrl (6 случаев) · setSearch/setCategory/setPriceRange/toggleInStock/setSort (все actions) · setPage/setLimit · resetFilters с проверкой preserve sort/limit · computed (activeFiltersCount, isFiltered, currentFilters) · URL-сериализация

Качество высокое: `vi.spyOn(window.history, 'replaceState')` для проверки URL, `beforeEach/afterEach` для изоляции, позитивные и граничные случаи там где нужно.

**Пробелы:** нет тестов на невалидные URL-параметры (`category=invalid`, `page=-1`, `price=NaN`).

### ProductTable (17 тестов) — хорошо ✅

`apps/web/src/components/__tests__/ProductTable.test.tsx`

Покрыты: loading (2) · error state — heading/message/fallback (3) · empty state (1) · data rendering — names/badges/ratings/count (4) · pagination — page display/disabled buttons/setPage calls (5) · sort interaction — call/toggle (2)

Качество высокое: render-helper с `RootStore + QueryClient`, `vi.mocked(useProducts)`, `userEvent` для кликов.

**Пробелы:** нет теста для `setLimit`, нет теста отображения иконки сортировки, нет integration-теста (FiltersStore → useProducts → ProductTable).

### Конфигурация vitest — исправлено ✅

`apps/web/vitest.config.ts` — исправлено с `node` на `jsdom`, добавлены `setupFiles` и все path aliases.

`apps/web/vitest.setup.ts` — `@testing-library/jest-dom` + моки для ResizeObserver, localStorage, matchMedia.

### Что остаётся до 80% покрытия

| Что добавить | Часов |
|-------------|-------|
| Граничные тесты FiltersStore (невалидные params) | 3 |
| FeatureFlagsStore unit tests | 2 |
| UiStore unit tests | 3 |
| ProductFilters component tests | 3 |
| Integration tests (store → query → table) | 5 |
| E2E тесты (Playwright, опционально) | 10 |

**Итого до 80%: ~16 часов**

---

## 4. State management

**Оценка: 8.5/10** | **Δ: ✓ новая категория**

### FiltersStore — отлично

URL-синхронизация через `history.replaceState` в каждом action, computed для `currentFilters`/`activeFiltersCount`/`isFiltered`, правильный сброс `page` при смене любого фильтра.

### FeatureFlagsStore — хорошо (minor issue)

Правильное использование `runInAction()` для async. Но `finally`-блок (`featureFlagsStore.ts:31–34`) дублирует `isLoading = false`, который уже установлен в `catch`. Избыточно.

```typescript
// Текущий код — дублирует isLoading=false:
} catch (err) {
  runInAction(() => { this.error = ...; this.isLoading = false; }); // ← здесь
} finally {
  runInAction(() => { this.isLoading = false; }); // ← и здесь (лишнее)
}
```

### UiStore — хорошо

Правильная обработка системной темы (`matchMedia`), auto-dismiss нотификаций через `setTimeout`, `applyTheme()` манипулирует `classList` без DOM-утечек.

**Нет тестов** — 0% покрытия при ~85 строках логики.

### RootStore — отлично

Синглтон + React Context + удобные `useFiltersStore()` / `useUiStore()` хуки. Async `init()` для feature flags.

---

## 5. Безопасность

**Оценка: 6.5/10** | **Δ: ↑ +0.5**

### URL-параметры без валидации — MEDIUM (не исправлено)

`apps/web/src/stores/filtersStore.ts:31–42`

Произвольные значения из URL принимаются без проверки:
- `?category=__proto__` → потенциальный prototype pollution
- `?page=-999` → Number(-999) успешно попадает в store
- `?sortBy=constructor` → принимается как keyof ProductFilters

**Критичность:** MEDIUM для SPA (нет серверных операций), но логические баги гарантированы.

### Auth-токен в localStorage — MEDIUM

`apps/web/src/lib/axiosInstance.ts:13`

```typescript
const token = localStorage.getItem('auth_token');
```

localStorage уязвим для XSS (нет httpOnly). Для demo-режима приемлемо, для production — использовать httpOnly cookie.

### Отсутствие security-заголовков — LOW

`docker/nginx.conf` — нет Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy.

Добавить в nginx.conf:
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https:" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

### Что защищено ✅

- Нет `innerHTML` → нет XSS через DOM
- Trivy security scan в CI
- Frozen lockfile (`--frozen-lockfile`)
- Dependabot для автоматических обновлений

---

## 6. Производительность и bundle

**Оценка: 8/10** | **Δ: ↔**

Manual chunks в `vite.config.ts`: `react` · `query` · `table` · `mobx` · `radix` — оцениваемый размер gzip **~155–180 KB**.

`placeholderData: (prev) => prev` в useProducts — нет мерцания при смене страницы. `staleTime: Infinity` для categories. Debounce 300ms для поиска в ProductFilters.

**Потенциальный bottleneck:** ProductTable без virtual scrolling — при >1000 строк рендеринг замедлится. Рекомендовать `react-window` при необходимости.

---

## 7. CI/CD и DevOps

**Оценка: 9/10** | **Δ: ↔**

### Пайплайны

`ci.yml` — Lint → TypeCheck → **Test (теперь работает правильно!)** → Build → Trivy scan. ✅

`docker-build.yml` — Push to GHCR с semantic versioning tags, GitHub Actions layer cache. ✅

`quality.yml` — Coverage + Codecov. **Проблема:** строка 47 запускает lint с `|| true` (ошибки игнорируются). Это дублирует ci.yml и скрывает lint-ошибки в quality workflow.

`Dockerfile` — 3-stage (deps → builder → runner), Alpine, Node 20 LTS, `--frozen-lockfile`. ✅

`nginx.conf` — Gzip, 1-year cache для hashed assets, no-cache для index.html, SPA routing. ✅ (нет security headers — см. п.5)

`dependabot.yml` — npm еженедельно (→ develop), docker еженедельно, GitHub Actions ежемесячно. ✅

---

## 8. Code style и DX

**Оценка: 8/10** | **Δ: ↔**

ESLint flat config (v9+), Prettier с `prettier-plugin-tailwindcss` — стабильное форматирование. Turborepo с кэшем сборки.

**Отсутствующие скрипты в package.json:**
```json
{
  "typecheck":     "turbo run typecheck",
  "lint:fix":      "turbo run lint -- --fix",
  "test:watch":    "turbo run test -- --watch",
  "test:coverage": "turbo run test -- --coverage"
}
```

**Нет pre-commit hooks** (Husky + lint-staged) — ничто не препятствует коммиту кода с lint-ошибками.

**Нет `.vscode/settings.json`** — IDE-настройки не задокументированы.

---

## 9. Документация

**Оценка: 7/10** | **Δ: ↔**

`README.md` — образцовый: quick start, tech stack, архитектурная диаграмма, 3 режима Flagsmith, Docker, interview talking points.

**Отсутствуют:**
- `CONTRIBUTING.md` — процесс разработки, стандарты коммитов (1ч)
- `CHANGELOG.md` — история версий (1ч)
- `ARCHITECTURE.md` — детальное описание архитектуры (3ч)

---

## 10. Приоритеты действий

### Высокий приоритет (неделя 1, ~10 ч)

- [ ] **Валидация URL-параметров** в `filtersStore.ts` — whitelist + Number.isInteger checks (3ч)
- [ ] **Граничные тесты** для filtersStore — невалидные params (3ч)
- [ ] **FeatureFlagsStore** unit tests (2ч)
- [ ] **Global error handler** в `main.tsx` — `unhandledrejection` (0.5ч)
- [ ] **ProductTable type cast** — `SORTABLE_COLUMNS` guard (1ч)
- [ ] **Убрать lint || true** из `quality.yml` (0.5ч)

### Средний приоритет (неделя 2, ~13 ч)

- [ ] UiStore unit tests (3ч)
- [ ] ProductFilters component tests (3ч)
- [ ] Integration tests: store → query → table (5ч)
- [ ] Security headers в `nginx.conf` (1.5ч)
- [ ] Добавить отсутствующие npm-скрипты (0.5ч)

### Низкий приоритет (неделя 3+, ~7 ч)

- [ ] `CONTRIBUTING.md`, `CHANGELOG.md`, `ARCHITECTURE.md` (5ч)
- [ ] Pre-commit hooks (Husky + lint-staged) (2ч)

### Опционально

- [ ] E2E тесты (Playwright) (10ч)
- [ ] Virtual scrolling для ProductTable при большом числе строк

---

## 11. Итоговые метрики v2 → v3

| Метрика | v2 | v3 | Δ |
|---------|----|----|---|
| **Общая оценка** | 7.1 | **7.8** | +0.7 |
| Архитектура | 8.0 | 8.0 | ↔ |
| TypeScript | 7.0 | 7.5 | +0.5 |
| **Тестирование** | 2.0 | **8.5** | **+6.5** |
| State management | — | 8.5 | new |
| Безопасность | 6.0 | 6.5 | +0.5 |
| Производительность | 8.0 | 8.0 | ↔ |
| CI/CD & DevOps | 9.0 | 9.0 | ↔ |
| Code style & DX | 8.0 | 8.0 | ↔ |
| Документация | 7.0 | 7.0 | ↔ |
| Unit tests (шт.) | 3 | **63** | +60 |
| Покрытие (оценочно) | <5% | ~12% | +7% |

---

## Выводы

Проект **качественно улучшился с v2 → v3**, прежде всего за счёт тестирования. Это больше не "красивая demo-SPA" — фундамент solid, архитектура зрелая, 63 теста проходят.

**Главные оставшиеся риски:**
1. Отсутствие runtime-валидации URL-параметров (type safety + security)
2. Незакрытые тесты для UiStore, FeatureFlagsStore, интеграции
3. Нет security-заголовков в Nginx

**Рекомендация:** После Phase 1 (~10 ч) проект готов к production-деплою.

---

*Аудит выполнен: 2026-06-09 | Инструмент: Claude Code | Проанализировано файлов: 60+*
