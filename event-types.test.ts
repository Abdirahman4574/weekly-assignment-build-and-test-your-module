import { describe, expect, it } from 'vitest';
import { normaliseEvent, formatEventDate } from './event-types';

describe('event response helpers', () => {
  it('normalises Mongo and API id shapes to a stable id', () => {
    expect(normaliseEvent({ _id: 'abc123', title: 'Meetup', description: 'Talk', startsAt: '2027-01-10T09:00:00.000Z' }).id).toBe('abc123');
    expect(normaliseEvent({ id: 'xyz789', title: 'Meetup', description: 'Talk', startsAt: '2027-01-10T09:00:00.000Z' }).id).toBe('xyz789');
  });
  it('uses safe defaults for optional API fields', () => {
    expect(normaliseEvent({ title: 'Meetup', description: 'Talk', startsAt: '2027-01-10T09:00:00.000Z' })).toMatchObject({ id: '', location: '', isOnline: false });
  });
  it('formats valid dates and handles invalid values', () => {
    expect(formatEventDate('not-a-date')).toBe('Date to be confirmed');
    expect(formatEventDate('2027-01-10T09:00:00.000Z')).not.toBe('Date to be confirmed');
  });
});
