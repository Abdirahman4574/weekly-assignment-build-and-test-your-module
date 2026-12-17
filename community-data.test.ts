import { describe, expect, it } from 'vitest';
import { filterCommunities, normaliseCommunity, type Community } from './community-data';

const records: Community[] = [
  {
    id: '1', name: 'Garissa Tech Circle', location: 'Garissa, Kenya', category: 'Technology',
    description: 'Build software together.', members: 12, initials: 'GT', accent: 'mint', tags: ['Coding'],
  },
  {
    id: '2', name: 'Readers Club', location: 'Dadaab, Kenya', category: 'Education',
    description: 'Books and study groups.', members: 8, initials: 'RC', accent: 'blue', tags: ['Reading'],
  },
];

describe('filterCommunities', () => {
  it('searches across names, locations, descriptions and tags without case sensitivity', () => {
    expect(filterCommunities(records, 'GARISSA').map((item) => item.id)).toEqual(['1']);
    expect(filterCommunities(records, 'reading').map((item) => item.id)).toEqual(['2']);
  });

  it('returns all records for a blank query', () => {
    expect(filterCommunities(records, '  ')).toEqual(records);
  });
});

describe('normaliseCommunity', () => {
  it('normalises a Mongo-backed community document', () => {
    expect(normaliseCommunity({ _id: 'abc123', name: 'Local Builders', description: 'Build things.' })).toMatchObject({
      id: 'abc123', name: 'Local Builders', description: 'Build things.', initials: 'LB', category: 'Community',
    });
  });
});
