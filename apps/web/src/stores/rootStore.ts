import { createContext, useContext } from 'react';
import { UiStore } from './uiStore';
import { FiltersStore } from './filtersStore';
import { FeatureFlagsStore } from './featureFlagsStore';

export class RootStore {
  ui: UiStore;
  filters: FiltersStore;
  featureFlags: FeatureFlagsStore;

  constructor() {
    this.ui = new UiStore();
    this.filters = new FiltersStore();
    this.featureFlags = new FeatureFlagsStore();
  }

  async init() {
    await this.featureFlags.init();
  }
}

// Singleton — one store instance for the whole app
export const rootStore = new RootStore();

// React Context
const RootStoreContext = createContext<RootStore>(rootStore);

export const StoreProvider = RootStoreContext.Provider;

export function useStore(): RootStore {
  const store = useContext(RootStoreContext);
  if (!store) throw new Error('useStore must be used within StoreProvider');
  return store;
}

// Convenience hooks
export function useUiStore() {
  return useStore().ui;
}

export function useFiltersStore() {
  return useStore().filters;
}

export function useFeatureFlags() {
  return useStore().featureFlags;
}
