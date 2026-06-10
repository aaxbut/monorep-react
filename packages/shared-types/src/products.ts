export type ProductCategory =
  | 'electronics'
  | 'clothing'
  | 'books'
  | 'home'
  | 'sports'
  | 'toys'
  | 'automotive'
  | 'health';

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  price: number;
  inStock: boolean;
  createdAt: string; // ISO date
  description?: string;
  imageUrl?: string;
  rating?: number; // 1-5
  tags?: string[];
}

export interface ProductFilters {
  search: string;
  category: ProductCategory | 'all';
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  sortBy: keyof Product | null;
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type ProductsResponse = PaginatedResponse<Product>;

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

export type Theme = 'light' | 'dark' | 'custom';
