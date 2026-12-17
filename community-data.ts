export type CommunityAccent = 'mint' | 'peach' | 'lavender' | 'blue' | 'gold' | 'rose';

export interface Community {
  id: string;
  name: string;
  location: string;
  category: string;
  description: string;
  members: number;
  initials: string;
  accent: CommunityAccent;
  tags: string[];
  isDemo?: boolean;
}

export interface ApiCommunity {
  id?: string;
  _id?: string;
  name: string;
  description?: string;
  createdBy?: string | { _id?: string; id?: string };
  location?: string;
  category?: string;
  members?: number;
  tags?: string[];
}

const accents: CommunityAccent[] = ['mint', 'peach', 'lavender', 'blue', 'gold', 'rose'];

export function normaliseCommunity(value: ApiCommunity, index = 0): Community {
  const name = value.name || 'Community';
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'CO';

  return {
    id: String(value.id ?? value._id ?? ''),
    name,
    location: value.location || 'Online community',
    category: value.category || 'Community',
    description: value.description || 'A space for people to connect, share ideas, and support one another.',
    members: typeof value.members === 'number' ? value.members : 0,
    initials,
    accent: accents[index % accents.length],
    tags: Array.isArray(value.tags) ? value.tags : [],
  };
}

/** Local preview data is used only when the API cannot be reached. */
export const communities: Community[] = [
  {
    id: 'garissa-tech-circle', name: 'Garissa Tech Circle', location: 'Garissa, Kenya',
    category: 'Technology', description: 'A welcoming space for learners and builders to practise digital skills, share projects, and learn from one another.',
    members: 128, initials: 'GT', accent: 'mint', tags: ['Technology', 'Learning', 'Projects'], isDemo: true,
  },
  {
    id: 'dagahaley-youth-network', name: 'Dagahaley Youth Network', location: 'Dagahaley, Dadaab, Kenya',
    category: 'Youth Development', description: 'Young people connecting through peer support, leadership activities, volunteering, and community initiatives.',
    members: 214, initials: 'DY', accent: 'peach', tags: ['Youth', 'Leadership', 'Volunteering'], isDemo: true,
  },
  {
    id: 'women-in-digital', name: 'Women in Digital', location: 'Garissa County, Kenya',
    category: 'Technology', description: 'A supportive network helping women explore digital careers, build confidence, and grow practical technology skills.',
    members: 86, initials: 'WD', accent: 'lavender', tags: ['Women', 'Technology', 'Mentorship'], isDemo: true,
  },
  {
    id: 'community-readers-club', name: 'Community Readers Club', location: 'Dadaab, Kenya',
    category: 'Education', description: 'Readers, students, and volunteers sharing books, study routines, and ideas for lifelong learning.',
    members: 73, initials: 'RC', accent: 'blue', tags: ['Reading', 'Education', 'Study'], isDemo: true,
  },
  {
    id: 'young-entrepreneurs-forum', name: 'Young Entrepreneurs Forum', location: 'North Eastern Kenya',
    category: 'Entrepreneurship', description: 'A place to test business ideas, learn from local entrepreneurs, and find collaborators for small ventures.',
    members: 59, initials: 'YE', accent: 'gold', tags: ['Business', 'Startups', 'Ideas'], isDemo: true,
  },
  {
    id: 'football-for-all', name: 'Football for All', location: 'Dadaab, Kenya',
    category: 'Sports', description: 'Bringing neighbours together through friendly football, teamwork, and inclusive community sport.',
    members: 142, initials: 'FA', accent: 'rose', tags: ['Football', 'Sports', 'Teamwork'], isDemo: true,
  },
];

export function filterCommunities(items: Community[], query: string): Community[] {
  const normalisedQuery = query.trim().toLowerCase();
  if (!normalisedQuery) return items;

  return items.filter((community) => [
    community.name,
    community.location,
    community.category,
    community.description,
    ...community.tags,
  ].join(' ').toLowerCase().includes(normalisedQuery));
}
