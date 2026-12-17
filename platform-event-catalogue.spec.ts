import { PLATFORM_EVENTS } from './platform-event-catalogue';

describe('platform event catalogue', () => {
  it('keeps membership joined as the shared core contract', () => {
    expect(PLATFORM_EVENTS.MEMBERSHIP_JOINED).toBe('membership.joined');
  });
  it('provides stable lifecycle names for Events', () => {
    expect(PLATFORM_EVENTS.EVENT_CREATED).toBe('events.created');
    expect(PLATFORM_EVENTS.EVENT_UPDATED).toBe('events.updated');
    expect(PLATFORM_EVENTS.EVENT_DELETED).toBe('events.deleted');
  });
});
