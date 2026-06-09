import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { rootStore } from '@stores/rootStore';
import { App } from './App';
import './styles/globals.css';
import './styles/custom.css';

async function bootstrap() {
  // Initialize feature flags before rendering
  await rootStore.init();

  const root = document.getElementById('root');
  if (!root) throw new Error('Root element not found');

  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap().catch(console.error);
