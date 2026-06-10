import flagsmith from '@flagsmith/flagsmith';

export type FeatureFlagKey =
  | 'showProductTable'
  | 'enableProductFilters'
  | 'useMockData'
  | 'enableFacilityFilters'
  | 'showFacilityTable';


// Default flag values — used when Flagsmith is unavailable or env is "mock"
export const DEFAULT_FLAGS: Record<FeatureFlagKey, boolean> = {
  showProductTable: true,
  enableProductFilters: true,
  useMockData: true,
  enableFacilityFilters: true,
  showFacilityTable: true,

};

const ENV_ID = import.meta.env.VITE_FLAGSMITH_ENV_ID as string;
const IS_MOCK = !ENV_ID || ENV_ID === 'mock';

/**
 * Initialize Flagsmith SDK.
 * Falls back to DEFAULT_FLAGS when ENV_ID is "mock" or missing.
 */
export async function initFlagsmith(
  onChange?: (flags: Record<FeatureFlagKey, boolean>) => void,
): Promise<void> {
  if (IS_MOCK) {
    console.info('[Flagsmith] Running in mock mode — using DEFAULT_FLAGS');
    onChange?.(DEFAULT_FLAGS);
    return;
  }

  try {
    await flagsmith.init({
      environmentID: ENV_ID,
      cacheFlags: true,
      enableAnalytics: false,
      onChange: () => {
        const flags = Object.keys(DEFAULT_FLAGS).reduce(
          (acc, key) => {
            acc[key as FeatureFlagKey] = flagsmith.hasFeature(key);
            return acc;
          },
          {} as Record<FeatureFlagKey, boolean>,
        );
        onChange?.(flags);
      },
    });
  } catch (error) {
    console.error('[Flagsmith] Initialization failed:', error);
    onChange?.(DEFAULT_FLAGS);
  }
}

export { flagsmith };
