import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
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
});
