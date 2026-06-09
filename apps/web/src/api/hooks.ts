import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Product, ProductFilters } from '@repo/shared-types';
import { fetchProducts, fetchProductById, fetchCategories } from './mockData';
import { fetchProductsApi, fetchProductByIdApi, fetchCategoriesApi } from './products';

// Switch between mock and real API based on env / feature flag
function useMock(): boolean {
  return import.meta.env.VITE_USE_MOCK_DATA === 'true';
}

// ─── Query keys ────────────────────────────────────────────────────────────
export const QUERY_KEYS = {
  products: (filters: ProductFilters) => ['products', filters] as const,
  product: (id: number) => ['product', id] as const,
  categories: () => ['categories'] as const,
};

// ─── Hooks ─────────────────────────────────────────────────────────────────

/**
 * Fetch paginated, filtered, sorted list of products.
 * @param filters — from FiltersStore
 * @param enabled — can be controlled by a feature flag
 */
export function useProducts(filters: ProductFilters, enabled = true) {
  const isMock = useMock();

  return useQuery({
    queryKey: QUERY_KEYS.products(filters),
    queryFn: () => (isMock ? fetchProducts(filters) : fetchProductsApi(filters)),
    enabled,
    placeholderData: (prev) => prev, // keep previous data while loading next page
  });
}

export function useProduct(id: number, enabled = true) {
  const isMock = useMock();

  return useQuery({
    queryKey: QUERY_KEYS.product(id),
    queryFn: () => (isMock ? fetchProductById(id) : fetchProductByIdApi(id)),
    enabled: enabled && id > 0,
  });
}

export function useCategories() {
  const isMock = useMock();

  return useQuery({
    queryKey: QUERY_KEYS.categories(),
    queryFn: () => (isMock ? fetchCategories() : fetchCategoriesApi()),
    staleTime: Infinity, // categories don't change often
  });
}

// ─── Mutations (demo stubs) ─────────────────────────────────────────────────

export function useDeleteProduct() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      if (import.meta.env.VITE_USE_MOCK_DATA === 'true') {
        await new Promise((r) => setTimeout(r, 300));
        return id;
      }
      const { axiosInstance } = await import('@lib/axiosInstance');
      await axiosInstance.delete(`/products/${id}`);
      return id;
    },
    onSuccess: () => {
      // Invalidate all product queries after deletion
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (product: Partial<Product> & { id: number }) => {
      if (import.meta.env.VITE_USE_MOCK_DATA === 'true') {
        await new Promise((r) => setTimeout(r, 300));
        return product;
      }
      const { axiosInstance } = await import('@lib/axiosInstance');
      const { data } = await axiosInstance.patch<Product>(`/products/${product.id}`, product);
      return data;
    },
    onSuccess: (product) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.product(product.id) });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
