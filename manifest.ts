import type { PlatformModule } from '../../core/modules';

/** Frontend navigation manifest for the Events feature. */
export const eventsManifest: PlatformModule = {
  id: 'events',
  name: 'Events',
  path: '/events',
  featureFlag: 'events',
};
