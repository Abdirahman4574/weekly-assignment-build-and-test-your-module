/**
 * Describes a feature module that can be added to the platform navigation.
 * Module implementations live in src/modules/.
 */
export interface PlatformModule {
  /** Stable identifier for the module, e.g. "learning". */
  id: string;
  /** Text shown in the application navigation. */
  name: string;
  /** Route served by the module, e.g. "/learning". */
  path: string;
  /** Feature-flag key required to show this module. */
  featureFlag: string;
}

export type FeatureFlags = Record<string, boolean>;

/**
 * Read feature flags from Vite environment variables.
 * Keep new flags false by default until the corresponding module is ready.
 */
export const featureFlags: FeatureFlags = {
  learning: import.meta.env.VITE_ENABLE_LEARNING_MODULE === 'true',
  events: import.meta.env.VITE_ENABLE_EVENTS_MODULE === 'true',
};

import { eventsManifest } from '../modules/events/manifest';

/** Feature modules are declared through manifests and filtered by their flag. */
export const platformModules: PlatformModule[] = [eventsManifest];

/** Return only modules whose feature flag is explicitly enabled. */
export function filterEnabledModules(
  modules: PlatformModule[],
  flags: FeatureFlags,
): PlatformModule[] {
  return modules.filter((module) => flags[module.featureFlag] === true);
}
