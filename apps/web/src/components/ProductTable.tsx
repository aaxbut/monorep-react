import { observer } from 'mobx-react-lite';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertCircle,
  PackageX,
} from 'lucide-react';
import { Button } from './ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Skeleton } from './ui/skeleton';
import { useFiltersStore } from '@stores/rootStore';
import { useProducts } from '@api/hooks';
import { cn } from '@lib/cn';
import type { Product } from '@repo/shared-types';

const CATEGORY_RU: Record<string, string> = {
  electronics: 'Электроника',
  clothing: 'Одежда',
  books: 'Книги',
  home: 'Дом',
  sports: 'Спорт',
  toys: 'Игрушки',
  automotive: 'Авто',
  health: 'Здоровье',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatPrice(price: number) {
  return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(price);
}

// ─── Column helper ──────────────────────────────────────────────────────────
const columnHelper = createColumnHelper<Product>();

const COLUMNS = [
  columnHelper.accessor('id', {
    header: 'ID',
    cell: (info) => <span className="text-muted-foreground text-xs font-mono">#{info.getValue()}</span>,
    size: 60,
  }),
  columnHelper.accessor('name', {
    header: 'Название',
    cell: (info) => <span className="font-medium">{info.getValue()}</span>,
    size: 260,
  }),
  columnHelper.accessor('category', {
    header: 'Категория',
    cell: (info) => (
      <span className={cn('category-badge', info.getValue())}>
        {CATEGORY_RU[info.getValue()] ?? info.getValue()}
      </span>
    ),
    size: 130,
  }),
  columnHelper.accessor('price', {
    header: 'Цена',
    cell: (info) => <span className="font-semibold">{formatPrice(info.getValue())}</span>,
    size: 110,
  }),
  columnHelper.accessor('inStock', {
    header: 'Наличие',
    cell: (info) => (
      <span className={cn('category-badge', info.getValue() ? 'stock-badge-in' : 'stock-badge-out')}>
        {info.getValue() ? 'В наличии' : 'Нет'}
      </span>
    ),
    size: 100,
  }),
  columnHelper.accessor('rating', {
    header: 'Рейтинг',
    cell: (info) => {
      const r = info.getValue();
      return r != null ? (
        <span className="text-amber-500 font-medium">★ {r.toFixed(1)}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    },
    size: 80,
  }),
  columnHelper.accessor('createdAt', {
    header: 'Добавлен',
    cell: (info) => (
      <span className="text-muted-foreground text-sm">{formatDate(info.getValue())}</span>
    ),
    size: 110,
  }),
];

// ─── Skeleton rows ──────────────────────────────────────────────────────────
function TableSkeletonRows({ count = 10 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <tr key={i} className="border-b">
          <td className="px-3 py-3"><Skeleton className="h-4 w-8" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-48" /></td>
          <td className="px-3 py-3"><Skeleton className="h-5 w-20 rounded-full" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-20" /></td>
          <td className="px-3 py-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-12" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-20" /></td>
        </tr>
      ))}
    </>
  );
}

// ─── Sort icon ───────────────────────────────────────────────────────────────
function SortIcon({ column, sortBy, sortOrder }: {
  column: string;
  sortBy: string | null;
  sortOrder: 'asc' | 'desc';
}) {
  if (sortBy !== column) return <ChevronsUpDown className="h-3.5 w-3.5 ml-1 opacity-40" />;
  return sortOrder === 'asc'
    ? <ChevronUp className="h-3.5 w-3.5 ml-1 text-primary" />
    : <ChevronDown className="h-3.5 w-3.5 ml-1 text-primary" />;
}

// ─── Main component ─────────────────────────────────────────────────────────
export const ProductTable = observer(() => {
  const filtersStore = useFiltersStore();
  const { data, isLoading, isError, error } = useProducts(filtersStore.currentFilters);

  const table = useReactTable({
    data: data?.data ?? [],
    columns: COLUMNS,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: data?.totalPages ?? -1,
  });

  const totalPages = data?.totalPages ?? 1;
  const currentPage = filtersStore.page;
  const total = data?.total ?? 0;

  // ─── Error state ─────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <div>
          <p className="font-medium">Ошибка загрузки данных</p>
          <p className="text-sm text-muted-foreground mt-1">
            {error instanceof Error ? error.message : 'Попробуйте обновить страницу'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Table wrapper */}
      <div className="rounded-lg border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm product-table">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b">
                  {hg.headers.map((header) => {
                    const colId = header.id as keyof Product;
                    const isSortable = true;
                    return (
                      <th
                        key={header.id}
                        className={cn(
                          'px-3 py-3 text-left font-medium text-muted-foreground',
                          isSortable && 'sortable',
                        )}
                        style={{ width: header.getSize() }}
                        onClick={() => isSortable && filtersStore.setSort(colId)}
                      >
                        <div className="flex items-center">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {isSortable && (
                            <SortIcon
                              column={colId}
                              sortBy={filtersStore.sortBy as string | null}
                              sortOrder={filtersStore.sortOrder}
                            />
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeletonRows count={filtersStore.limit} />
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length}>
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                      <PackageX className="h-10 w-10 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Товары не найдены</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Попробуйте изменить фильтры
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-b last:border-0">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1">
        {/* Total count */}
        <span className="text-sm text-muted-foreground">
          {isLoading ? (
            <Skeleton className="h-4 w-32 inline-block" />
          ) : (
            <>Найдено: <span className="font-medium text-foreground">{total}</span> товаров</>
          )}
        </span>

        <div className="flex items-center gap-4">
          {/* Items per page */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">На странице:</span>
            <Select
              value={String(filtersStore.limit)}
              onValueChange={(v) => filtersStore.setLimit(Number(v))}
            >
              <SelectTrigger className="w-[70px] h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent side="top">
                {[5, 10, 20].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Page navigation */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => filtersStore.setPage(1)}
              disabled={currentPage <= 1}
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => filtersStore.setPage(currentPage - 1)}
              disabled={currentPage <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm px-2 min-w-[80px] text-center">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => filtersStore.setPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => filtersStore.setPage(totalPages)}
              disabled={currentPage >= totalPages}
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
});
