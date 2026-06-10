import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { StoreProvider, rootStore } from '@stores/rootStore';
import { queryClient } from '@lib/queryClient';
import { Navbar } from '@components/Navbar';
import { Toaster } from '@components/Toaster';
import { ErrorBoundary } from '@components/ErrorBoundary';
import { HomePage } from '@pages/HomePage';
import { ProductsPage } from '@pages/ProductsPage';
import { FacilityPagge } from './pages/FacilityPagge';

function NotFound() {
  return (
    <div className="container py-16 text-center">
      <h2 className="text-4xl font-bold">404</h2>
      <p className="text-muted-foreground mt-2">Страница не найдена</p>
    </div>
  );
}

export function App() {
  return (
    <StoreProvider value={rootStore}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <div className="min-h-screen bg-background">
            <Navbar />
            <main>
              <ErrorBoundary>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/facilities" element={<FacilityPagge />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </ErrorBoundary>
            </main>
            <Toaster />
          </div>
        </BrowserRouter>
        {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
      </QueryClientProvider>
    </StoreProvider>
  );
}
