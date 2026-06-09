import { makeAutoObservable, runInAction } from 'mobx';
import {
  initFlagsmith,
  DEFAULT_FLAGS,
  type FeatureFlagKey,
} from '@lib/flagsmith';

export class FeatureFlagsStore {
  private flags: Record<FeatureFlagKey, boolean> = { ...DEFAULT_FLAGS };
  isLoading = true;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async init() {
    try {
      await initFlagsmith((flags) => {
        runInAction(() => {
          this.flags = flags;
          this.isLoading = false;
        });
      });
    } catch (err) {
      runInAction(() => {
        this.error = err instanceof Error ? err.message : 'Failed to load feature flags';
        this.isLoading = false;
        // Keep default flags on error
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  getFlag(key: FeatureFlagKey, defaultValue = false): boolean {
    return this.flags[key] ?? defaultValue;
  }

  // Convenience getters
  get showProductTable() {
    return this.getFlag('showProductTable', true);
  }

  get enableProductFilters() {
    return this.getFlag('enableProductFilters', true);
  }

  get useMockData() {
    return this.getFlag('useMockData', true);
  }

  // For dev/testing: override a flag locally
  overrideFlag(key: FeatureFlagKey, value: boolean) {
    this.flags[key] = value;
  }
}
