# 🚀 Product Catalog Monorepo

Production-ready монорепозиторий на React с MobX, TanStack Query и Flagsmith.

## Стек технологий

| Слой | Технология | Версия |
|------|-----------|--------|
| Package Manager | pnpm workspaces | 9.x |
| Monorepo orchestration | Turborepo | 2.x |
| Build tool | Vite | 6.x |
| UI framework | React | 18.x |
| Language | TypeScript (strict) | 5.7 |
| Client state | MobX | 6.x |
| Server state / cache | TanStack Query | 5.x |
| Table | TanStack Table | 8.x |
| Feature flags | Flagsmith | 12.x |
| Routing | React Router DOM | 7.x |
| HTTP client | Axios | 1.x |
| Styling | Tailwind CSS + Radix UI | 3.x |

## Структура проекта

```
my-monorepo/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml              # Основной CI pipeline (lint, test, build)
│   │   ├── docker-build.yml    # CD: сборка и публикация Docker образа
│   │   └── quality.yml         # Проверка качества с coverage
│   └── dependabot.yml          # Автоматические обновления зависимостей
├── apps/
│   └── web/                   # React SPA
│       ├── src/
│           ├── api/           # TanStack Query хуки + mock API
│           ├── components/    # UI компоненты
│           │   ├── ui/        # Radix-based shadcn компоненты
│           │   ├── ProductTable.tsx
│           │   ├── ProductFilters.tsx
│           │   ├── Navbar.tsx
│           │   ├── Toaster.tsx
│           │   └── ErrorBoundary.tsx
│           ├── pages/
│           │   ├── HomePage.tsx
│           │   └── ProductsPage.tsx
│           ├── stores/        # MobX stores
│           │   ├── rootStore.ts       — контекст + useStore()
│           │   ├── uiStore.ts         — тема, уведомления
│           │   ├── filtersStore.ts    — фильтры + URL sync
│           │   └── featureFlagsStore.ts — Flagsmith интеграция
│           ├── hooks/
│           │   └── useFeatureFlag.ts
│           ├── lib/
│           │   ├── axiosInstance.ts
│           │   ├── queryClient.ts
│           │   └── flagsmith.ts
│           └── styles/
│               ├── globals.css        — Tailwind + CSS vars
│               └── custom.css         — темизация, переопределения
├── packages/
│   ├── shared-types/          # Product, ProductFilters и др.
│   ├── ui/                    # Общие компоненты
│   └── config-eslint/         # ESLint flat config
├── docker/
│   └── nginx.conf
├── Dockerfile                 # Multi-stage build
├── turbo.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## ⚡ Быстрый старт

### Требования

- **Node.js** ≥ 20.0.0
- **pnpm** ≥ 9.0.0

```bash
# Установить pnpm глобально (если нет)
npm install -g pnpm@9
```

### 1. Установка зависимостей

```bash
# Клонировать репозиторий
git clone <url>
cd my-monorepo

# Установить все зависимости во всех воркспейсах
pnpm install
```

### 2. Настройка переменных окружения

```bash
cp apps/web/.env.example apps/web/.env
```

Откройте `apps/web/.env` и заполните:

```env
VITE_API_URL=http://localhost:4000
VITE_FLAGSMITH_ENV_ID=mock          # или ваш Flagsmith Environment ID
VITE_USE_MOCK_DATA=true             # true = 120 mock товаров без сервера
```

> **Mock-режим**: при `VITE_FLAGSMITH_ENV_ID=mock` и `VITE_USE_MOCK_DATA=true`
> приложение работает полностью без бэкенда и Flagsmith-аккаунта.

### 3. Запуск в dev-режиме

```bash
pnpm dev
```

Turborepo запустит все приложения параллельно. SPA доступно на:
**http://localhost:3000**

### 4. Сборка

```bash
pnpm build
```

Артефакты в `apps/web/dist/`.

### 5. Линтинг

```bash
pnpm lint
```

---

## 🚩 Настройка Flagsmith

### Вариант A — Mock (по умолчанию)

Установите в `.env`:
```env
VITE_FLAGSMITH_ENV_ID=mock
```

Используются значения из `src/lib/flagsmith.ts → DEFAULT_FLAGS`:
- `showProductTable: true`
- `enableProductFilters: true`
- `useMockData: true`

### Вариант B — Облачный Flagsmith (бесплатный тариф)

1. Зарегистрируйтесь на [flagsmith.com](https://flagsmith.com)
2. Создайте проект и **Environment** (Development)
3. Добавьте feature flags:
   - `showProductTable` (boolean, default: true)
   - `enableProductFilters` (boolean, default: true)
   - `useMockData` (boolean, default: true)
4. Скопируйте **Environment Key** в `.env`:
   ```env
   VITE_FLAGSMITH_ENV_ID=ser.xxxxxxxxxxxx
   ```

### Вариант C — Self-hosted Flagsmith

```bash
docker run -d -p 8000:8000 flagsmith/flagsmith
```

Добавьте в `src/lib/flagsmith.ts`:
```ts
await flagsmith.init({
  environmentID: ENV_ID,
  api: 'http://localhost:8000/api/v1/',
  ...
});
```

---

## 🏗️ Архитектура

### Разделение стейта

```
┌─────────────────────────────────────────────┐
│                   UI Layer                   │
│   observer() компоненты подписаны на MobX   │
└──────────────┬──────────────────────────────┘
               │
   ┌───────────▼───────────┐   ┌───────────────────────┐
   │     MobX Stores       │   │   TanStack Query       │
   │  (клиентский стейт)   │   │  (серверный стейт)     │
   │                       │   │                        │
   │  • FiltersStore       │──▶│  useProducts(filters)  │
   │  • UiStore            │   │  useCategories()       │
   │  • FeatureFlagsStore  │   │  useProduct(id)        │
   └───────────────────────┘   └───────────────────────┘
```

**Правило**: серверные данные (запросы к API) — через TanStack Query.
Клиентский стейт (фильтры, тема, уведомления) — через MobX.

### URL-персистентность фильтров

`FiltersStore` автоматически синхронизирует значения с URL query params:
```
/products?search=ноутбук&category=electronics&inStockOnly=1&page=2
```

При перезагрузке страницы фильтры восстанавливаются из URL.

### Feature Flags Flow

```
main.tsx
  └─▶ rootStore.init()
        └─▶ featureFlagsStore.init()
              └─▶ initFlagsmith(onChange)
                    └─▶ обновляет флаги в сторе

Компонент
  └─▶ useFeatureFlag('showProductTable')  // observer
        └─▶ featureFlagsStore.getFlag()   // реактивно
```

---

## 🎨 Кастомизация темы

### Через CSS переменные

`apps/web/src/styles/custom.css` содержит готовые переменные:

```css
:root {
  --primary-color: #3b82f6;
  --table-row-hover: #f3f4f6;
  --filter-panel-bg: #ffffff;
}
```

### Через UiStore

```ts
// Переключение тем: light → dark → custom → light
uiStore.toggleTheme();

// Или прямо:
uiStore.setTheme('custom');  // добавляет класс .theme-custom на <html>
```

`.theme-custom` в `custom.css` переопределяет HSL переменные shadcn/ui.

### Добавить новую тему

1. Добавьте класс в `custom.css`:
   ```css
   .theme-ocean {
     --primary: 200 100% 40%;
     --table-row-hover: #e0f7fa;
   }
   ```
2. Добавьте `'ocean'` в тип `Theme` в `packages/shared-types/src/index.ts`
3. Добавьте обработку в `UiStore.applyTheme()`

---

## 🐳 Docker

```bash
# Сборка образа
docker build \
  --build-arg VITE_FLAGSMITH_ENV_ID=ser.xxx \
  --build-arg VITE_USE_MOCK_DATA=false \
  -t product-catalog .

# Запуск
docker run -p 8080:80 product-catalog
```

Приложение доступно на http://localhost:8080

---

## 📦 Команды Turborepo

```bash
pnpm dev          # Запустить все apps в dev-режиме
pnpm build        # Собрать все apps и packages
pnpm lint         # Линтинг всех воркспейсов
pnpm clean        # Удалить dist и .turbo кеши

# Запустить конкретный воркспейс
pnpm --filter @repo/web dev
pnpm --filter @repo/web build

## Тесты

В проект добавлен Vitest для юнит-тестирования в `apps/web`.

Запуск тестов для веб-приложения:

```bash
pnpm --filter @repo/web test
```

Запуск всех тестов в монорепозитории (через turbo):

```bash
pnpm test
```

---

## 🔄 CI/CD

Проект настроен с GitHub Actions для автоматизации процессов.

### Workflows

#### 1. **CI Pipeline** (`.github/workflows/ci.yml`)
Запускается на push и PR в `main` и `develop`:
- ✓ Установка зависимостей
- ✓ Линтинг кода (`pnpm lint`)
- ✓ Type checking (`pnpm --filter @repo/web build`)
- ✓ Запуск тестов (`pnpm test`)
- ✓ Полная сборка (`pnpm build`)
- ✓ Security scanning (Trivy для уязвимостей в конфигурации)

#### 2. **Docker Build & Push** (`.github/workflows/docker-build.yml`)
Автоматически собирает и публикует Docker образ в GitHub Container Registry (ghcr.io):
- Запускается после успешного CI или при push в `main`
- Метаданные образа: ветка, commit hash, семантическая версия
- Использует GitHub Actions cache для ускорения сборки
- **Требует**: персональный доступ к GHCR (используется встроенный `GITHUB_TOKEN`)

#### 3. **Code Quality** (`.github/workflows/quality.yml`)
Проверка качества кода с метриками покрытия:
- Запуск тестов с coverage (`pnpm --filter @repo/web test -- --coverage`)
- Загрузка метрик в Codecov
- Интеграция с GitHub Status Checks
- **Требует** (опционально): Codecov токен для отправки метрик

### Dependabot
Автоматическое сканирование и обновление зависимостей (`.github/dependabot.yml`):
- **npm**: еженедельные обновления в понедельник 03:00 UTC
- **Docker**: еженедельные обновления базовых образов в понедельник 04:00 UTC
- **GitHub Actions**: ежемесячные обновления actions

Dependabot автоматически создаёт pull requests с обновлениями и уязвимостями.

### 🔐 Настройка Secrets

Некоторые workflows требуют GitHub Secrets. Перейдите в **Settings → Secrets and variables → Actions** вашего репозитория.

#### Обязательные Secrets:
Нет обязательных — Docker публикуется в GHCR с встроенным `GITHUB_TOKEN`.

#### Опциональные Secrets:
- **`CODECOV_TOKEN`** (для Code Quality workflow)
  - Получить на https://codecov.io
  - Позволяет загружать метрики покрытия в Codecov

#### Переменные окружения (Environment Variables):
Если нужны переменные для Docker build, добавьте в workflow:
```yaml
- name: Build and push
  env:
    VITE_FLAGSMITH_ENV_ID: ${{ secrets.FLAGSMITH_ENV_ID }}
    VITE_USE_MOCK_DATA: false
```

### Локальное тестирование перед push

Перед пушем в `main`/`develop` проверьте локально:

```bash
# Запустить все проверки локально (как в CI)
pnpm lint          # ESLint check
pnpm test          # Unit tests with Vitest
pnpm build         # TypeScript + Vite build
```

Или всё сразу:
```bash
pnpm lint && pnpm test && pnpm build && echo "✓ All checks passed"
```

### Мониторинг workflows

1. Перейдите в **Actions** вкладку вашего репозитория
2. Смотрите статус каждого workflow
3. Кликните на failed workflow для детализации ошибки
4. Используйте **Run workflow** кнопку для ручного запуска

### GitHub Status Checks

Все workflows настроены как Status Checks для PR:
- ✓ Зелёная галочка = все проверки пройдены
- ✗ Красный крест = нужно исправить ошибки
- ⏳ Жёлтая точка = проверка ещё выполняется

---

## 🔍 Ключевые моменты для собеседования

### 1. Разделение ответственности между MobX и TanStack Query

- **MobX** управляет тем, *что пользователь выбрал* (фильтры, тема, состояние UI)
- **TanStack Query** управляет *данными с сервера* (кеш, загрузка, инвалидация)
- `FiltersStore.currentFilters` — computed-свойство, передаётся в `useProducts()` как `queryKey`
- При изменении фильтра MobX обновляет `queryKey` → TanStack Query автоматически перезапрашивает данные

### 2. Feature Flags

- `FeatureFlagsStore` инициализируется **до** рендера приложения в `main.tsx`
- Флаги реактивны: компоненты с `observer()` перерендерятся при изменении флага
- Mock-провайдер позволяет работать без Flagsmith-аккаунта

### 3. URL-персистентность

- `FiltersStore` читает `window.location.search` в конструкторе
- Каждый `action` вызывает `syncToUrl()` → `history.replaceState()`
- Не требует сторонних библиотек, работает с React Router

### 4. Производительность

- Debounce 300ms на поиск (`use-debounce`)
- `placeholderData: prev => prev` в `useProducts` — таблица не мигает при смене страницы
- Code splitting по чанкам: react, query, table, mobx, radix
- `staleTime: Infinity` для категорий (не меняются)

### 5. TypeScript strict mode

- Все типы в `packages/shared-types` (shared across monorepo)
- `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`
- Path aliases `@/*`, `@components/*` и т.д.
