import type { Product, ProductCategory, ProductFilters, ProductsResponse } from '@repo/shared-types';
import { axiosInstance } from '@lib/axiosInstance';

export async function fetchProductsApi(filters: ProductFilters): Promise<ProductsResponse> {
  const params = {
    search: filters.search || undefined,
    category: filters.category !== 'all' ? filters.category : undefined,
    minPrice: filters.minPrice ?? undefined,
    maxPrice: filters.maxPrice ?? undefined,
    inStockOnly: filters.inStockOnly || undefined,
    sortBy: filters.sortBy ?? undefined,
    sortOrder: filters.sortOrder,
    page: filters.page,
    limit: filters.limit,
  };

  const { data } = await axiosInstance.get<ProductsResponse>('/products', { params });
  return data;
}

export async function fetchProductByIdApi(id: number): Promise<Product> {
  const { data } = await axiosInstance.get<Product>(`/products/${id}`);
  return data;
}

export async function fetchCategoriesApi(): Promise<ProductCategory[]> {
  const { data } = await axiosInstance.get<ProductCategory[]>('/categories');
  return data;
}
