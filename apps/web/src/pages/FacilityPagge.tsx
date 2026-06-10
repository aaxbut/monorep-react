import { observer } from 'mobx-react-lite';
import { ShieldOff, Flag } from 'lucide-react';
import { FacilityFilters } from '@components/FacilitiesFilter';
import { FacilityTable } from '@components/FacilityesTable';
import { ErrorBoundary } from '@components/ErrorBoundary';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { useFeatureFlags } from '@stores/rootStore';

// Shown when showProductTable flag is OFF
function AccessDenied() {
  return (
    <div className="container py-16 flex flex-col items-center gap-4 text-center">
      <ShieldOff className="h-16 w-16 text-muted-foreground" />
      <h2 className="text-2xl font-semibold">Раздел недоступен</h2>
      <p className="text-muted-foreground max-w-sm">
        Каталог товаров отключён через feature flag{' '}
        <code className="font-mono text-sm bg-muted px-1.5 py-0.5 rounded">apps/web/src/pages/ProductsPage.tsx</code>.
      </p>
      <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-200 flex items-center gap-2">
        <Flag className="h-4 w-4 shrink-0" />
        Включите флаг в Flagsmith для доступа к разделу.
      </div>
    </div>
  );
}

export const FacilityPagge = observer(() => {
  const flagsStore = useFeatureFlags();
  const showTable = useFeatureFlag('enableFacilityFilters', true);
  const showFilters = useFeatureFlag('showFacilityTable', true);

  // Show loading state while flags are initializing
  if (flagsStore.isLoading) {
    return (
      <div className="container py-16 flex items-center justify-center">
        <div className="text-muted-foreground animate-pulse">Загрузка конфигурации...</div>
      </div>
    );
  }

  if (!showTable) {
    return <AccessDenied />;
  }

  return (
    <div className="container py-8 space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Объекты</h1>
        <p className="text-muted-foreground mt-1">
          Управляйте и просматривайте объектов
        </p>
      </div>

      {/* Filters (controlled by feature flag) */}
      {showFilters ? (
        <ErrorBoundary>
          <FacilityFilters />
        </ErrorBoundary>
      ) : (
        <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground flex items-center gap-2">
          <Flag className="h-4 w-4 shrink-0" />
          Панель фильтров отключена флагом{' '}
          <code className="font-mono text-xs bg-muted px-1 py-0.5 rounded">
            enableProductFilters
          </code>
        </div>
      )}

      {/* Table */}
      <ErrorBoundary>
        <FacilityTable />
      </ErrorBoundary>
    </div>
  );
});
