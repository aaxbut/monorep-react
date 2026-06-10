import { makeAutoObservable, computed } from 'mobx';
import type { Product, ProductCategory, ProductFilters } from '@repo/shared-types';

const DEFAULT_FILTERS: ProductFilters = {
  search: '',
  category: 'all',
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  sortBy: null,
  sortOrder: 'asc',
  page: 1,
  limit: 10,
};

// ─── Validation whitelists ──────────────────────────────────────────────────
const VALID_CATEGORIES = [
  'electronics', 'clothing', 'books', 'home',
  'sports', 'toys', 'automotive', 'health', 'all',
] as const satisfies ReadonlyArray<ProductCategory | 'all'>;

const VALID_SORT_COLUMNS = [
  'id', 'name', 'category', 'price', 'inStock', 'rating', 'createdAt',
] as const satisfies ReadonlyArray<keyof Product>;

const VALID_SORT_ORDERS = ['asc', 'desc'] as const;

const MAX_SEARCH_LENGTH = 200;
const MAX_PAGE = 10_000;
const MAX_PRICE = 1_000_000_000;
const MAX_LIMIT = 100;

// ─── URL <-> Filters serialization ──────────────────────────────────────────
function filtersToParams(filters: ProductFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (filters.search) p.set('search', filters.search);
  if (filters.category !== 'all') p.set('category', filters.category);
  if (filters.minPrice !== null) p.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== null) p.set('maxPrice', String(filters.maxPrice));
  if (filters.inStockOnly) p.set('inStockOnly', '1');
  if (filters.sortBy) p.set('sortBy', filters.sortBy as string);
  if (filters.sortOrder !== 'asc') p.set('sortOrder', filters.sortOrder);
  if (filters.page > 1) p.set('page', String(filters.page));
  if (filters.limit !== 10) p.set('limit', String(filters.limit));
  return p;
}

function paramsToFilters(params: URLSearchParams): Partial<ProductFilters> {
  const result: Partial<ProductFilters> = {};

  if (params.has('search')) {
    result.search = params.get('search')!.slice(0, MAX_SEARCH_LENGTH);
  }

  const cat = params.get('category');
  if (cat && (VALID_CATEGORIES as readonly string[]).includes(cat)) {
    result.category = cat as ProductCategory | 'all';
  }

  if (params.has('minPrice')) {
    const minPrice = Number(params.get('minPrice'));
    if (Number.isFinite(minPrice) && minPrice >= 0 && minPrice <= MAX_PRICE) {
      result.minPrice = minPrice;
    }
  }

  if (params.has('maxPrice')) {
    const maxPrice = Number(params.get('maxPrice'));
    if (Number.isFinite(maxPrice) && maxPrice >= 0 && maxPrice <= MAX_PRICE) {
      result.maxPrice = maxPrice;
    }
  }

  if (params.has('inStockOnly')) {
    result.inStockOnly = params.get('inStockOnly') === '1';
  }

  const sortBy = params.get('sortBy');
  if (sortBy && (VALID_SORT_COLUMNS as readonly string[]).includes(sortBy)) {
    result.sortBy = sortBy as typeof VALID_SORT_COLUMNS[number];
  }

  const sortOrder = params.get('sortOrder');
  if (sortOrder && (VALID_SORT_ORDERS as readonly string[]).includes(sortOrder)) {
    result.sortOrder = sortOrder as 'asc' | 'desc';
  }

  if (params.has('page')) {
    const page = Number(params.get('page'));
    if (Number.isInteger(page) && page > 0 && page <= MAX_PAGE) {
      result.page = page;
    }
  }

  if (params.has('limit')) {
    const limit = Number(params.get('limit'));
    if (Number.isInteger(limit) && limit > 0 && limit <= MAX_LIMIT) {
      result.limit = limit;
    }
  }

  return result;
}

export class FiltersStore {
  search = DEFAULT_FILTERS.search;
  category: ProductCategory | 'all' = DEFAULT_FILTERS.category;
  minPrice: number | null = DEFAULT_FILTERS.minPrice;
  maxPrice: number | null = DEFAULT_FILTERS.maxPrice;
  inStockOnly = DEFAULT_FILTERS.inStockOnly;
  sortBy: keyof Product | null = DEFAULT_FILTERS.sortBy;
  sortOrder: 'asc' | 'desc' = DEFAULT_FILTERS.sortOrder;
  page = DEFAULT_FILTERS.page;
  limit = DEFAULT_FILTERS.limit;

  constructor() {
    makeAutoObservable(this, {
      activeFiltersCount: computed,
      isFiltered: computed,
      currentFilters: computed,
    });

    // Restore from URL on init
    this.restoreFromUrl();
  }

  // ─── Computed ────────────────────────────────────────────────────────────

  get currentFilters(): ProductFilters {
    return {
      search: this.search,
      category: this.category,
      minPrice: this.minPrice,
      maxPrice: this.maxPrice,
      inStockOnly: this.inStockOnly,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder,
      page: this.page,
      limit: this.limit,
    };
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.search.trim()) count++;
    if (this.category !== 'all') count++;
    if (this.minPrice !== null) count++;
    if (this.maxPrice !== null) count++;
    if (this.inStockOnly) count++;
    return count;
  }

  get isFiltered(): boolean {
    return this.activeFiltersCount > 0;
  }

  // ─── Actions ─────────────────────────────────────────────────────────────

  setSearch(value: string) {
    this.search = value;
    this.page = 1; // reset page on filter change
    this.syncToUrl();
  }

  setCategory(value: ProductCategory | 'all') {
    this.category = value;
    this.page = 1;
    this.syncToUrl();
  }

  setPriceRange(min: number | null, max: number | null) {
    this.minPrice = min;
    this.maxPrice = max;
    this.page = 1;
    this.syncToUrl();
  }

  toggleInStock() {
    this.inStockOnly = !this.inStockOnly;
    this.page = 1;
    this.syncToUrl();
  }

  setSort(column: keyof Product | null) {
    if (this.sortBy === column) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortOrder = 'asc';
    }
    this.syncToUrl();
  }

  setPage(page: number) {
    this.page = page;
    this.syncToUrl();
  }

  setLimit(limit: number) {
    this.limit = limit;
    this.page = 1;
    this.syncToUrl();
  }

  resetFilters() {
    this.search = DEFAULT_FILTERS.search;
    this.category = DEFAULT_FILTERS.category;
    this.minPrice = DEFAULT_FILTERS.minPrice;
    this.maxPrice = DEFAULT_FILTERS.maxPrice;
    this.inStockOnly = DEFAULT_FILTERS.inStockOnly;
    this.page = DEFAULT_FILTERS.page;
    // Keep sort and limit
    this.syncToUrl();
  }

  // ─── URL sync ─────────────────────────────────────────────────────────────

  private syncToUrl() {
    const params = filtersToParams(this.currentFilters);
    const search = params.toString();
    const newUrl = search
      ? `${window.location.pathname}?${search}`
      : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }

  private restoreFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const restored = paramsToFilters(params);
    Object.assign(this, { ...DEFAULT_FILTERS, ...restored });
  }
}
