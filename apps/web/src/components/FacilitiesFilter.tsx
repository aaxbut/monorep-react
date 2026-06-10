import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { Search, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useFiltersStore } from '@stores/rootStore';


export const FacilityFilters = observer(() => {
  const filters = useFiltersStore();

  // Local state for controlled inputs (search, price inputs)
  // so UI updates instantly while store updates are debounced
  const [searchValue, setSearchValue] = useState(filters.search);
  // Debounce: update store 300ms after user stops typing
  const debouncedSearch = useDebouncedCallback((value: string) => {
    filters.setSearch(value);
  }, 300);

  // Sync local state if filters are reset externally
  useEffect(() => {
    setSearchValue(filters.search);
  }, [filters.search]);

  return (
    <div className="filter-panel rounded-lg border p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Фильтры</span>
          {filters.isFiltered && (
            <Badge variant="secondary" className="text-xs">
              {filters.activeFiltersCount}
            </Badge>
          )}
        </div>
        {filters.isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => filters.resetFilters()}
            className="h-7 text-xs text-muted-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            Сбросить
          </Button>
        )}
      </div>

      {/* Filters grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Поиск товаров..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              debouncedSearch(e.target.value);
            }}
            className="pl-8"
          />
        </div>
      </div>
    </div>
  );
});
