const { describe, it, expect, beforeEach, afterEach, vi } = globalThis as any;
import { FiltersStore } from '../filtersStore';

describe('FiltersStore', () => {
  let replaceStateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    window.history.pushState({}, '', '/');
    replaceStateSpy = vi.spyOn(window.history, 'replaceState');
  });

  afterEach(() => {
    replaceStateSpy.mockRestore();
  });

  // ─── Initial state ──────────────────────────────────────────────────────────

  describe('initial state', () => {
    it('has correct default values', () => {
      const store = new FiltersStore();
      expect(store.search).toBe('');
      expect(store.category).toBe('all');
      expect(store.minPrice).toBeNull();
      expect(store.maxPrice).toBeNull();
      expect(store.inStockOnly).toBe(false);
      expect(store.sortBy).toBeNull();
      expect(store.sortOrder).toBe('asc');
      expect(store.page).toBe(1);
      expect(store.limit).toBe(10);
    });
  });

  // ─── restoreFromUrl ─────────────────────────────────────────────────────────

  describe('restoreFromUrl', () => {
    it('restores search param from URL', () => {
      window.history.pushState({}, '', '/products?search=laptop');
      const store = new FiltersStore();
      expect(store.search).toBe('laptop');
    });

    it('restores page from URL', () => {
      window.history.pushState({}, '', '/products?page=4');
      const store = new FiltersStore();
      expect(store.page).toBe(4);
    });

    it('restores sortOrder from URL', () => {
      window.history.pushState({}, '', '/products?sortOrder=desc');
      const store = new FiltersStore();
      expect(store.sortOrder).toBe('desc');
    });

    it('restores inStockOnly when flag is 1', () => {
      window.history.pushState({}, '', '/products?inStockOnly=1');
      const store = new FiltersStore();
      expect(store.inStockOnly).toBe(true);
    });

    it('restores multiple filters at once', () => {
      window.history.pushState(
        {},
        '',
        '/products?search=phone&category=electronics&page=2&inStockOnly=1',
      );
      const store = new FiltersStore();
      expect(store.search).toBe('phone');
      expect(store.category).toBe('electronics');
      expect(store.page).toBe(2);
      expect(store.inStockOnly).toBe(true);
    });

    it('uses defaults for missing params', () => {
      window.history.pushState({}, '', '/products?sortOrder=desc');
      const store = new FiltersStore();
      expect(store.search).toBe('');
      expect(store.category).toBe('all');
      expect(store.page).toBe(1);
    });
  });

  // ─── setSearch ──────────────────────────────────────────────────────────────

  describe('setSearch', () => {
    it('updates search value', () => {
      const store = new FiltersStore();
      store.setSearch('tablet');
      expect(store.search).toBe('tablet');
    });

    it('resets page to 1', () => {
      const store = new FiltersStore();
      store.setPage(5);
      store.setSearch('new query');
      expect(store.page).toBe(1);
    });

    it('syncs to URL', () => {
      const store = new FiltersStore();
      store.setSearch('monitor');
      expect(replaceStateSpy).toHaveBeenCalled();
      const url = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
      expect(url).toContain('search=monitor');
    });
  });

  // ─── setCategory ────────────────────────────────────────────────────────────

  describe('setCategory', () => {
    it('updates category', () => {
      const store = new FiltersStore();
      store.setCategory('electronics');
      expect(store.category).toBe('electronics');
    });

    it('resets page to 1', () => {
      const store = new FiltersStore();
      store.setPage(3);
      store.setCategory('books');
      expect(store.page).toBe(1);
    });

    it('omits category from URL when set to "all"', () => {
      const store = new FiltersStore();
      store.setCategory('electronics');
      store.setCategory('all');
      const url = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
      expect(url).not.toContain('category=');
    });
  });

  // ─── setPriceRange ──────────────────────────────────────────────────────────

  describe('setPriceRange', () => {
    it('sets min and max price', () => {
      const store = new FiltersStore();
      store.setPriceRange(100, 5000);
      expect(store.minPrice).toBe(100);
      expect(store.maxPrice).toBe(5000);
    });

    it('accepts null for one or both bounds', () => {
      const store = new FiltersStore();
      store.setPriceRange(500, null);
      expect(store.minPrice).toBe(500);
      expect(store.maxPrice).toBeNull();
    });

    it('resets page to 1', () => {
      const store = new FiltersStore();
      store.setPage(4);
      store.setPriceRange(0, 1000);
      expect(store.page).toBe(1);
    });
  });

  // ─── toggleInStock ──────────────────────────────────────────────────────────

  describe('toggleInStock', () => {
    it('flips false → true', () => {
      const store = new FiltersStore();
      store.toggleInStock();
      expect(store.inStockOnly).toBe(true);
    });

    it('flips true → false', () => {
      const store = new FiltersStore();
      store.toggleInStock();
      store.toggleInStock();
      expect(store.inStockOnly).toBe(false);
    });

    it('resets page to 1', () => {
      const store = new FiltersStore();
      store.setPage(2);
      store.toggleInStock();
      expect(store.page).toBe(1);
    });
  });

  // ─── setSort ────────────────────────────────────────────────────────────────

  describe('setSort', () => {
    it('sets sortBy and defaults to asc', () => {
      const store = new FiltersStore();
      store.setSort('name');
      expect(store.sortBy).toBe('name');
      expect(store.sortOrder).toBe('asc');
    });

    it('toggles asc → desc on the same column', () => {
      const store = new FiltersStore();
      store.setSort('price');
      store.setSort('price');
      expect(store.sortOrder).toBe('desc');
    });

    it('toggles desc → asc on the same column', () => {
      const store = new FiltersStore();
      store.setSort('price');
      store.setSort('price'); // desc
      store.setSort('price'); // asc again
      expect(store.sortOrder).toBe('asc');
    });

    it('resets to asc when switching to a different column', () => {
      const store = new FiltersStore();
      store.setSort('price');
      store.setSort('price'); // desc
      store.setSort('name'); // different column
      expect(store.sortBy).toBe('name');
      expect(store.sortOrder).toBe('asc');
    });

    it('accepts null to clear sort', () => {
      const store = new FiltersStore();
      store.setSort('rating');
      store.setSort(null);
      expect(store.sortBy).toBeNull();
    });
  });

  // ─── setPage / setLimit ─────────────────────────────────────────────────────

  describe('setPage', () => {
    it('updates page number', () => {
      const store = new FiltersStore();
      store.setPage(7);
      expect(store.page).toBe(7);
    });
  });

  describe('setLimit', () => {
    it('updates limit', () => {
      const store = new FiltersStore();
      store.setLimit(20);
      expect(store.limit).toBe(20);
    });

    it('resets page to 1', () => {
      const store = new FiltersStore();
      store.setPage(5);
      store.setLimit(5);
      expect(store.page).toBe(1);
    });
  });

  // ─── resetFilters ───────────────────────────────────────────────────────────

  describe('resetFilters', () => {
    it('resets all filter fields to defaults', () => {
      const store = new FiltersStore();
      store.setSearch('test');
      store.setCategory('electronics');
      store.setPriceRange(100, 500);
      store.toggleInStock();
      store.setPage(3);

      store.resetFilters();

      expect(store.search).toBe('');
      expect(store.category).toBe('all');
      expect(store.minPrice).toBeNull();
      expect(store.maxPrice).toBeNull();
      expect(store.inStockOnly).toBe(false);
      expect(store.page).toBe(1);
    });

    it('preserves sort settings', () => {
      const store = new FiltersStore();
      store.setSort('price');
      store.setSort('price'); // desc

      store.resetFilters();

      expect(store.sortBy).toBe('price');
      expect(store.sortOrder).toBe('desc');
    });

    it('preserves limit setting', () => {
      const store = new FiltersStore();
      store.setLimit(20);
      store.resetFilters();
      expect(store.limit).toBe(20);
    });
  });

  // ─── computed: activeFiltersCount ───────────────────────────────────────────

  describe('activeFiltersCount', () => {
    it('is 0 with default state', () => {
      const store = new FiltersStore();
      expect(store.activeFiltersCount).toBe(0);
    });

    it('counts search as 1', () => {
      const store = new FiltersStore();
      store.setSearch('test');
      expect(store.activeFiltersCount).toBe(1);
    });

    it('does not count whitespace-only search', () => {
      const store = new FiltersStore();
      store.setSearch('   ');
      expect(store.activeFiltersCount).toBe(0);
    });

    it('counts category, min, max, inStock independently', () => {
      const store = new FiltersStore();
      store.setSearch('test');        // +1
      store.setCategory('electronics'); // +1
      store.setPriceRange(100, 500);   // +2 (min + max)
      store.toggleInStock();            // +1
      expect(store.activeFiltersCount).toBe(5);
    });
  });

  // ─── computed: isFiltered ───────────────────────────────────────────────────

  describe('isFiltered', () => {
    it('is false with default state', () => {
      const store = new FiltersStore();
      expect(store.isFiltered).toBe(false);
    });

    it('is true when any filter is active', () => {
      const store = new FiltersStore();
      store.setSearch('x');
      expect(store.isFiltered).toBe(true);
    });

    it('returns false again after reset', () => {
      const store = new FiltersStore();
      store.setSearch('x');
      store.resetFilters();
      expect(store.isFiltered).toBe(false);
    });
  });

  // ─── computed: currentFilters ───────────────────────────────────────────────

  describe('currentFilters', () => {
    it('returns a complete ProductFilters snapshot', () => {
      const store = new FiltersStore();
      expect(store.currentFilters).toEqual({
        search: '',
        category: 'all',
        minPrice: null,
        maxPrice: null,
        inStockOnly: false,
        sortBy: null,
        sortOrder: 'asc',
        page: 1,
        limit: 10,
      });
    });

    it('reflects store mutations immediately', () => {
      const store = new FiltersStore();
      store.setSearch('keyboard');
      store.setCategory('electronics');
      expect(store.currentFilters.search).toBe('keyboard');
      expect(store.currentFilters.category).toBe('electronics');
    });
  });

  // ─── URL serialization ──────────────────────────────────────────────────────

  describe('URL serialization', () => {
    it('encodes non-default filters into query string', () => {
      const store = new FiltersStore();
      store.setSearch('laptop');
      store.setCategory('electronics');
      const url = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
      expect(url).toContain('search=laptop');
      expect(url).toContain('category=electronics');
    });

    it('omits default values from the query string', () => {
      const store = new FiltersStore();
      store.setSearch('test');
      store.setSearch(''); // back to default
      const url = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
      expect(url).not.toContain('search=');
    });

    it('uses bare pathname when all filters are default', () => {
      const store = new FiltersStore();
      store.setCategory('electronics');
      store.setCategory('all'); // back to default
      const url = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
      expect(url).toBe('/');
    });

    it('encodes page number when not 1', () => {
      const store = new FiltersStore();
      store.setPage(3);
      const url = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
      expect(url).toContain('page=3');
    });
  });

  // ─── URL parameter validation (security) ────────────────────────────────────

  describe('URL parameter validation', () => {
    // ── category ──────────────────────────────────────────────────────────────

    it('ignores unknown category and falls back to "all"', () => {
      window.history.pushState({}, '', '/?category=admin');
      expect(new FiltersStore().category).toBe('all');
    });

    it('ignores __proto__ prototype-pollution attempt in category', () => {
      window.history.pushState({}, '', '/?category=__proto__');
      expect(new FiltersStore().category).toBe('all');
    });

    it('ignores "constructor" as category', () => {
      window.history.pushState({}, '', '/?category=constructor');
      expect(new FiltersStore().category).toBe('all');
    });

    it('accepts all valid category values', () => {
      const validCategories = [
        'electronics', 'clothing', 'books', 'home',
        'sports', 'toys', 'automotive', 'health', 'all',
      ] as const;
      for (const cat of validCategories) {
        window.history.pushState({}, '', `/?category=${cat}`);
        expect(new FiltersStore().category).toBe(cat);
      }
    });

    // ── sortBy ────────────────────────────────────────────────────────────────

    it('ignores unknown sortBy column', () => {
      window.history.pushState({}, '', '/?sortBy=password');
      expect(new FiltersStore().sortBy).toBeNull();
    });

    it('ignores __proto__ as sortBy', () => {
      window.history.pushState({}, '', '/?sortBy=__proto__');
      expect(new FiltersStore().sortBy).toBeNull();
    });

    it('accepts all valid sortBy columns', () => {
      const validColumns = ['id', 'name', 'category', 'price', 'inStock', 'rating', 'createdAt'];
      for (const col of validColumns) {
        window.history.pushState({}, '', `/?sortBy=${col}`);
        expect(new FiltersStore().sortBy).toBe(col);
      }
    });

    // ── sortOrder ─────────────────────────────────────────────────────────────

    it('ignores invalid sortOrder', () => {
      window.history.pushState({}, '', '/?sortOrder=DROP_TABLE');
      expect(new FiltersStore().sortOrder).toBe('asc');
    });

    it('accepts "asc" and "desc" sortOrder', () => {
      window.history.pushState({}, '', '/?sortOrder=desc');
      expect(new FiltersStore().sortOrder).toBe('desc');
      window.history.pushState({}, '', '/?sortOrder=asc');
      expect(new FiltersStore().sortOrder).toBe('asc');
    });

    // ── page ──────────────────────────────────────────────────────────────────

    it('ignores negative page number', () => {
      window.history.pushState({}, '', '/?page=-5');
      expect(new FiltersStore().page).toBe(1);
    });

    it('ignores zero page', () => {
      window.history.pushState({}, '', '/?page=0');
      expect(new FiltersStore().page).toBe(1);
    });

    it('ignores non-numeric page', () => {
      window.history.pushState({}, '', '/?page=abc');
      expect(new FiltersStore().page).toBe(1);
    });

    it('ignores float page', () => {
      window.history.pushState({}, '', '/?page=2.7');
      expect(new FiltersStore().page).toBe(1);
    });

    it('ignores page above maximum threshold', () => {
      window.history.pushState({}, '', '/?page=99999');
      expect(new FiltersStore().page).toBe(1);
    });

    // ── price ─────────────────────────────────────────────────────────────────

    it('ignores negative minPrice', () => {
      window.history.pushState({}, '', '/?minPrice=-100');
      expect(new FiltersStore().minPrice).toBeNull();
    });

    it('ignores NaN minPrice', () => {
      window.history.pushState({}, '', '/?minPrice=evil');
      expect(new FiltersStore().minPrice).toBeNull();
    });

    it('ignores minPrice above maximum threshold', () => {
      window.history.pushState({}, '', '/?minPrice=9999999999');
      expect(new FiltersStore().minPrice).toBeNull();
    });

    it('accepts valid price range', () => {
      window.history.pushState({}, '', '/?minPrice=100&maxPrice=5000');
      const store = new FiltersStore();
      expect(store.minPrice).toBe(100);
      expect(store.maxPrice).toBe(5000);
    });

    // ── limit ─────────────────────────────────────────────────────────────────

    it('ignores limit above maximum threshold', () => {
      window.history.pushState({}, '', '/?limit=999999');
      expect(new FiltersStore().limit).toBe(10);
    });

    it('ignores zero limit', () => {
      window.history.pushState({}, '', '/?limit=0');
      expect(new FiltersStore().limit).toBe(10);
    });

    it('ignores negative limit', () => {
      window.history.pushState({}, '', '/?limit=-5');
      expect(new FiltersStore().limit).toBe(10);
    });

    it('accepts standard limit values', () => {
      for (const n of [5, 10, 20]) {
        window.history.pushState({}, '', `/?limit=${n}`);
        expect(new FiltersStore().limit).toBe(n);
      }
    });

    // ── search length ─────────────────────────────────────────────────────────

    it('truncates search string above 200 characters', () => {
      const longSearch = 'a'.repeat(300);
      window.history.pushState({}, '', `/?search=${longSearch}`);
      expect(new FiltersStore().search.length).toBe(200);
    });

    // ── combined attack ───────────────────────────────────────────────────────

    it('rejects all invalid params simultaneously and uses defaults', () => {
      window.history.pushState(
        {},
        '',
        '/?category=constructor&sortBy=__proto__&sortOrder=INJECT&page=-1&minPrice=NaN&maxPrice=-99&limit=999999',
      );
      const store = new FiltersStore();
      expect(store.category).toBe('all');
      expect(store.sortBy).toBeNull();
      expect(store.sortOrder).toBe('asc');
      expect(store.page).toBe(1);
      expect(store.minPrice).toBeNull();
      expect(store.maxPrice).toBeNull();
      expect(store.limit).toBe(10);
    });

    it('accepts valid params alongside invalid ones', () => {
      window.history.pushState(
        {},
        '',
        '/?search=phone&category=INVALID&page=2&sortOrder=BAD',
      );
      const store = new FiltersStore();
      expect(store.search).toBe('phone');    // valid — принят
      expect(store.page).toBe(2);            // valid — принят
      expect(store.category).toBe('all');    // invalid — отклонён
      expect(store.sortOrder).toBe('asc');   // invalid — отклонён
    });
  });
});
