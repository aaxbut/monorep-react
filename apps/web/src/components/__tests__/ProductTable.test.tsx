import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProductTable } from '../ProductTable';
import { RootStore, StoreProvider } from '@stores/rootStore';
import type { Product } from '@repo/shared-types';

vi.mock('@api/hooks', () => ({
  useProducts: vi.fn(),
  useCategories: vi.fn().mockReturnValue({ data: [], isLoading: false }),
}));

import { useProducts } from '@api/hooks';
const mockUseProducts = vi.mocked(useProducts);

// ─── Fixtures ───────────────────────────────────────────────────────────────

const PRODUCTS: Product[] = [
  {
    id: 1,
    name: 'Смартфон Galaxy Pro',
    category: 'electronics',
    price: 50000,
    inStock: true,
    createdAt: '2024-01-15T00:00:00Z',
    rating: 4.5,
  },
  {
    id: 2,
    name: 'Куртка зимняя',
    category: 'clothing',
    price: 8000,
    inStock: false,
    createdAt: '2024-02-20T00:00:00Z',
    rating: 3.8,
  },
];

// ─── Render helper ───────────────────────────────────────────────────────────

function renderTable(store?: RootStore) {
  const rootStore = store ?? new RootStore();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <StoreProvider value={rootStore}>
      <QueryClientProvider client={queryClient}>
        <ProductTable />
      </QueryClientProvider>
    </StoreProvider>,
  );
  return rootStore;
}

function mockData(
  products: Product[],
  { total = products.length, totalPages = 1, page = 1 } = {},
) {
  mockUseProducts.mockReturnValue({
    isLoading: false,
    isError: false,
    error: null,
    data: { data: products, total, page, limit: 10, totalPages },
  } as ReturnType<typeof useProducts>);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('ProductTable', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    vi.clearAllMocks();
  });

  // ─── Loading state ─────────────────────────────────────────────────────────

  describe('loading state', () => {
    it('does not show product names while loading', () => {
      mockUseProducts.mockReturnValue({
        isLoading: true,
        isError: false,
        error: null,
        data: undefined,
      } as ReturnType<typeof useProducts>);

      renderTable();

      expect(screen.queryByText('Смартфон Galaxy Pro')).not.toBeInTheDocument();
      expect(screen.queryByText('Товары не найдены')).not.toBeInTheDocument();
    });

    it('renders the correct number of skeleton rows', () => {
      mockUseProducts.mockReturnValue({
        isLoading: true,
        isError: false,
        error: null,
        data: undefined,
      } as ReturnType<typeof useProducts>);

      const store = new RootStore();
      store.filters.setLimit(5);
      renderTable(store);

      // 5 skeleton rows × 7 columns = 35 <td> elements
      const cells = document.querySelectorAll('tbody td');
      expect(cells.length).toBe(35);
    });
  });

  // ─── Error state ───────────────────────────────────────────────────────────

  describe('error state', () => {
    it('shows the error heading', () => {
      mockUseProducts.mockReturnValue({
        isLoading: false,
        isError: true,
        error: new Error('Network error'),
        data: undefined,
      } as ReturnType<typeof useProducts>);

      renderTable();

      expect(screen.getByText('Ошибка загрузки данных')).toBeInTheDocument();
    });

    it('displays the error message when error is an Error instance', () => {
      mockUseProducts.mockReturnValue({
        isLoading: false,
        isError: true,
        error: new Error('Сервер недоступен'),
        data: undefined,
      } as ReturnType<typeof useProducts>);

      renderTable();

      expect(screen.getByText('Сервер недоступен')).toBeInTheDocument();
    });

    it('shows fallback text when error is not an Error instance', () => {
      mockUseProducts.mockReturnValue({
        isLoading: false,
        isError: true,
        error: 'string error' as unknown as Error,
        data: undefined,
      } as ReturnType<typeof useProducts>);

      renderTable();

      expect(screen.getByText('Попробуйте обновить страницу')).toBeInTheDocument();
    });
  });

  // ─── Empty state ───────────────────────────────────────────────────────────

  describe('empty state', () => {
    it('shows "no products" message when data list is empty', () => {
      mockData([]);
      renderTable();
      expect(screen.getByText('Товары не найдены')).toBeInTheDocument();
      expect(screen.getByText('Попробуйте изменить фильтры')).toBeInTheDocument();
    });
  });

  // ─── Data rendering ────────────────────────────────────────────────────────

  describe('data rendering', () => {
    it('renders all product names', () => {
      mockData(PRODUCTS);
      renderTable();
      expect(screen.getByText('Смартфон Galaxy Pro')).toBeInTheDocument();
      expect(screen.getByText('Куртка зимняя')).toBeInTheDocument();
    });

    it('renders in-stock and out-of-stock badges', () => {
      mockData(PRODUCTS);
      renderTable();
      expect(screen.getByText('В наличии')).toBeInTheDocument();
      expect(screen.getByText('Нет')).toBeInTheDocument();
    });

    it('renders ratings with star symbol', () => {
      mockData(PRODUCTS);
      renderTable();
      expect(screen.getByText(/★.*4\.5/)).toBeInTheDocument();
      expect(screen.getByText(/★.*3\.8/)).toBeInTheDocument();
    });

    it('renders total product count', () => {
      mockData(PRODUCTS, { total: 42, totalPages: 5 });
      renderTable();
      expect(screen.getByText('42')).toBeInTheDocument();
    });
  });

  // ─── Pagination ────────────────────────────────────────────────────────────

  describe('pagination', () => {
    it('shows current page and total pages', () => {
      mockData(PRODUCTS, { total: 20, totalPages: 2, page: 1 });
      renderTable();
      expect(screen.getByText('1 / 2')).toBeInTheDocument();
    });

    it('disables first/prev buttons on the first page', () => {
      mockData(PRODUCTS, { total: 20, totalPages: 2, page: 1 });
      renderTable();
      const buttons = screen.getAllByRole('button');
      expect(buttons[0]).toBeDisabled(); // go to first
      expect(buttons[1]).toBeDisabled(); // previous
    });

    it('disables next/last buttons on the last page', () => {
      mockData(PRODUCTS, { total: 20, totalPages: 2, page: 2 });
      const store = new RootStore();
      store.filters.setPage(2);
      renderTable(store);
      const buttons = screen.getAllByRole('button');
      expect(buttons[buttons.length - 2]).toBeDisabled(); // next
      expect(buttons[buttons.length - 1]).toBeDisabled(); // go to last
    });

    it('calls setPage when clicking next', async () => {
      mockData(PRODUCTS, { total: 20, totalPages: 2, page: 1 });
      const store = new RootStore();
      const setPageSpy = vi.spyOn(store.filters, 'setPage');
      renderTable(store);

      const buttons = screen.getAllByRole('button');
      const nextBtn = buttons[buttons.length - 2];
      await userEvent.click(nextBtn);

      expect(setPageSpy).toHaveBeenCalledWith(2);
    });

    it('calls setPage(1) when clicking go-to-first', async () => {
      mockData(PRODUCTS, { total: 20, totalPages: 2, page: 2 });
      const store = new RootStore();
      store.filters.setPage(2);
      const setPageSpy = vi.spyOn(store.filters, 'setPage');
      renderTable(store);

      const buttons = screen.getAllByRole('button');
      await userEvent.click(buttons[0]); // go to first

      expect(setPageSpy).toHaveBeenCalledWith(1);
    });
  });

  // ─── Sort interaction ──────────────────────────────────────────────────────

  describe('sort interaction', () => {
    it('calls setSort with column key when clicking a header', async () => {
      mockData(PRODUCTS);
      const store = new RootStore();
      const setSortSpy = vi.spyOn(store.filters, 'setSort');
      renderTable(store);

      const headers = screen.getAllByRole('columnheader');
      await userEvent.click(headers[1]); // "Название" column (index 1, after "ID")

      expect(setSortSpy).toHaveBeenCalledWith('name');
    });

    it('toggles sort order when clicking the same header twice', async () => {
      mockData(PRODUCTS);
      const store = new RootStore();
      renderTable(store);

      const headers = screen.getAllByRole('columnheader');
      await userEvent.click(headers[3]); // "Цена"
      await userEvent.click(headers[3]);

      expect(store.filters.sortBy).toBe('price');
      expect(store.filters.sortOrder).toBe('desc');
    });
  });
});
