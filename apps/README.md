# apps/

Директория для всех приложений монорепозитория. Каждое приложение — независимый pnpm-воркспейс со своими зависимостями, конфигурацией TypeScript и скриптами.

## Существующие приложения

| Приложение | Пакет | Описание |
|-----------|-------|----------|
| [web](./web/) | `@repo/web` | React SPA — каталог товаров |

---

## Как добавить новое приложение

### 1. Создать директорию и `package.json`

```bash
mkdir apps/my-app
```

```json
// apps/my-app/package.json
{
  "name": "@repo/my-app",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "dev": "<команда запуска>",
    "build": "<команда сборки>",
    "lint": "eslint . --max-warnings 0",
    "test": "vitest",
    "clean": "rm -rf dist .turbo"
  }
}
```

> Имя пакета должно следовать конвенции `@repo/<name>`.

### 2. Убедиться, что воркспейс подхватывается pnpm

Файл `pnpm-workspace.yaml` в корне уже включает `apps/*`:

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

Никаких изменений не требуется — новый пакет будет подхвачен автоматически.

### 3. Настроить TypeScript

Создайте `tsconfig.json`, который расширяет базовый:

```json
// apps/my-app/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true
  },
  "include": ["src"]
}
```

Если в приложении есть конфиги Vite/Vitest, добавьте `tsconfig.node.json`:

```json
// apps/my-app/tsconfig.node.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "types": ["node"],
    "composite": true,
    "strict": true,
    "skipLibCheck": true
  },
  "include": ["vite.config.ts", "vitest.config.ts"]
}
```

И пропишите в `tsconfig.json`:
```json
{
  "exclude": ["vite.config.ts", "vitest.config.ts"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 4. Настроить Turborepo

Убедитесь, что скрипты приложения (`dev`, `build`, `lint`, `test`, `clean`) совпадают с задачами, объявленными в `turbo.json` в корне. Если добавляете новую задачу, зарегистрируйте её там:

```json
// turbo.json (фрагмент)
{
  "tasks": {
    "my-new-task": {
      "dependsOn": ["^build"],
      "cache": false
    }
  }
}
```

### 5. Подключить общие пакеты

Для использования типов, UI-компонентов или ESLint-конфига из `packages/`:

```bash
# Из корня монорепозитория
pnpm --filter @repo/my-app add @repo/shared-types @repo/ui
```

Или вручную в `package.json`:

```json
{
  "dependencies": {
    "@repo/shared-types": "workspace:*",
    "@repo/ui": "workspace:*"
  },
  "devDependencies": {
    "@repo/config-eslint": "workspace:*"
  }
}
```

После этого — `pnpm install` из корня.

### 6. Добавить ESLint

```js
// apps/my-app/eslint.config.js
import baseConfig from '@repo/config-eslint';

export default [...baseConfig];
```

### 7. Установить зависимости

```bash
# Из корня монорепозитория
pnpm install
```

---

## Итоговая структура нового приложения

```
apps/my-app/
├── src/
│   └── ...
├── eslint.config.js
├── package.json
├── tsconfig.json
└── tsconfig.node.json   # если используется Vite/Vitest
```

После этого приложение участвует во всех командах Turborepo:

```bash
pnpm dev          # запускает dev для всех apps
pnpm build        # собирает все apps
pnpm --filter @repo/my-app dev   # только это приложение
```
