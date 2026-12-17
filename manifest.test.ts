import { describe, expect, it } from 'vitest';
import { eventsManifest } from './manifest';

describe('Events module manifest', () => {
  it('registers the Events page and feature-flag key', () => {
    expect(eventsManifest).toEqual({
      id: 'events',
      name: 'Events',
      path: '/events',
      featureFlag: 'events',
    });
  });
});
