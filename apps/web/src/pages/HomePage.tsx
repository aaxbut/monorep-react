import { observer } from 'mobx-react-lite';
import { Link } from 'react-router-dom';
import { ArrowRight, Package2, Zap, Filter, Flag } from 'lucide-react';
import { Button } from '@components/ui/button';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

const FEATURES = [
  {
    icon: <Package2 className="h-5 w-5 text-primary" />,
    title: 'Каталог товаров',
    desc: '120+ товаров с фильтрацией, сортировкой и пагинацией',
  },
  {
    icon: <Zap className="h-5 w-5 text-primary" />,
    title: 'MobX + TanStack Query',
    desc: 'Реактивный клиентский стейт и умное кеширование серверного',
  },
  {
    icon: <Filter className="h-5 w-5 text-primary" />,
    title: 'URL-персистентность',
    desc: 'Фильтры сохраняются в URL — можно поделиться результатом',
  },
  {
    icon: <Flag className="h-5 w-5 text-primary" />,
    title: 'Feature Flags',
    desc: 'Flagsmith управляет доступностью фич без деплоя',
  },
];

export const HomePage = observer(() => {
  const canSeeProducts = useFeatureFlag('showProductTable', true);
  const canSeeFacilities = useFeatureFlag('showFacilityTable', true);

  return (
    <div className="container py-16 space-y-16">
      {/* Hero */}
      <section className="text-center space-y-6 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
          <Zap className="h-3.5 w-3.5" />
          Monorepos
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
          React + MobX + TanStack{' '}
          <span className="text-primary">Query</span>
        </h1>

        <p className="text-lg text-muted-foreground">
          Демо-приложение с таблицей товаров, фильтрами, feature flags и URL-персистентностью.
          Структура монорепозитория с Turborepo и pnpm workspaces.
        </p>
        <div className="flex items-center justify-center gap-4">
          {canSeeProducts ? (
            <Button asChild size="lg" className="gap-2">
              <Link to="/products">
                Открыть каталог
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
              🚩 Флаг <code className="font-mono font-bold">showProductTable</code> выключен —
              каталог недоступен.
            </div>
          )}
          {canSeeFacilities ? (
            <Button asChild size="lg" className="gap-2">
              <Link to="/facilities">
                Открыть объекты
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
              🚩 Флаг <code className="font-mono font-bold">showFacilityTable</code> выключен —
              объекты недоступны.
            </div>
          )}
        </div>
      </section>

      {/* Features grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-lg border p-5 space-y-2 hover:border-primary/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              {f.icon}
              <span className="font-medium">{f.title}</span>
            </div>
            <p className="text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Stack badges */}
      <section className="flex flex-wrap gap-2 justify-center">
        {[
          'React 18', 'TypeScript', 'MobX 6', 'TanStack Query 5',
          'TanStack Table 8', 'Flagsmith', 'Vite 6', 'Tailwind CSS',
          'Turborepo', 'pnpm', 'Radix UI',
        ].map((tech) => (
          <span
            key={tech}
            className="rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground"
          >
            {tech}
          </span>
        ))}
      </section>
    </div>
  );
});
