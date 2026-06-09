import { useFeatureFlags } from '@stores/rootStore';
import type { FeatureFlagKey } from '@lib/flagsmith';

/**
 * Reactive hook — returns the current value of a feature flag.
 * Component re-renders whenever the flag changes (MobX observer required).
 */
export function useFeatureFlag(key: FeatureFlagKey, defaultValue = false): boolean {
  const store = useFeatureFlags();
  return store.getFlag(key, defaultValue);
}
