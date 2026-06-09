import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { Search, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Input } from './ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Checkbox } from './ui/checkbox';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useFiltersStore } from '@stores/rootStore';
import { useCategories } from '@api/hooks';
import type { ProductCategory } from '@repo/shared-types';

const CATEGORY_LABELS: Record<ProductCategory | 'all', string> = {
  all: 'Все категории',
  electronics: 'Электроника',
  clothing: 'Одежда',
  books: 'Книги',
  home: 'Дом',
  sports: 'Спорт',
  toys: 'Игрушки',
  automotive: 'Авто',
  health: 'Здоровье',
};

export const ProductFilters = observer(() => {
  const filters = useFiltersStore();
  const { data: categories = [] } = useCategories();

  // Local state for controlled inputs (search, price inputs)
  // so UI updates instantly while store updates are debounced
  const [searchValue, setSearchValue] = useState(filters.search);
  const [minPrice, setMinPrice] = useState(filters.minPrice?.toString() ?? '');
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice?.toString() ?? '');

  // Debounce: update store 300ms after user stops typing
  const debouncedSearch = useDebouncedCallback((value: string) => {
    filters.setSearch(value);
  }, 300);

  const debouncedPriceRange = useDebouncedCallback((min: string, max: string) => {
    filters.setPriceRange(min ? Number(min) : null, max ? Number(max) : null);
  }, 400);

  // Sync local state if filters are reset externally
  useEffect(() => {
    setSearchValue(filters.search);
    setMinPrice(filters.minPrice?.toString() ?? '');
    setMaxPrice(filters.maxPrice?.toString() ?? '');
  }, [filters.search, filters.minPrice, filters.maxPrice]);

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

        {/* Category */}
        <Select
          value={filters.category}
          onValueChange={(v) => filters.setCategory(v as ProductCategory | 'all')}
        >
          <SelectTrigger>
            <SelectValue placeholder="Категория" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{CATEGORY_LABELS.all}</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Price range */}
        <div className="flex gap-2">
          <Input
            type="number"
            placeholder="Цена от"
            value={minPrice}
            min={0}
            onChange={(e) => {
              setMinPrice(e.target.value);
              debouncedPriceRange(e.target.value, maxPrice);
            }}
          />
          <Input
            type="number"
            placeholder="до"
            value={maxPrice}
            min={0}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              debouncedPriceRange(minPrice, e.target.value);
            }}
          />
        </div>

        {/* In stock */}
        <div className="flex items-center gap-2 h-10">
          <Checkbox
            id="inStock"
            checked={filters.inStockOnly}
            onCheckedChange={() => filters.toggleInStock()}
          />
          <label htmlFor="inStock" className="text-sm cursor-pointer select-none">
            Только в наличии
          </label>
        </div>
      </div>
    </div>
  );
});
