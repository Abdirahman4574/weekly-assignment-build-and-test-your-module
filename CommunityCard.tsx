import { Link } from 'react-router-dom';
import type { Community } from './community-data';

interface CommunityCardProps {
  community: Community;
}

export function CommunityCard({ community }: CommunityCardProps) {
  return (
    <article className="community-card">
      <div className={`community-avatar avatar-${community.accent}`} aria-hidden="true">
        {community.initials}
      </div>
      <div className="community-card__body">
        <div className="community-card__topline">
          <span className="eyebrow">{community.category}</span>
          <span className="member-count">{community.members.toLocaleString()} members</span>
        </div>
        <h2>{community.name}</h2>
        <p className="community-location">{community.location}</p>
        <p className="community-description">{community.description}</p>
        <div className="tag-list" aria-label="Community topics">
          {community.tags.slice(0, 3).map((tag) => (
            <span className="tag" key={tag}>{tag}</span>
          ))}
        </div>
        <Link className="text-link" to={`/communities/${community.id}`}>
          View community <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
