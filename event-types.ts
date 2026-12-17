export interface ApiEvent {
  _id?: string;
  id?: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt?: string | null;
  location?: string;
  isOnline?: boolean;
  communityId?: string | { _id?: string; name?: string } | null;
  createdBy?: string;
  createdAt?: string;
}

export interface PlatformEvent extends ApiEvent {
  id: string;
}

export function normaliseEvent(event: ApiEvent): PlatformEvent {
  return {
    ...event,
    id: String(event.id ?? event._id ?? ''),
    title: String(event.title ?? 'Untitled event'),
    description: String(event.description ?? ''),
    startsAt: String(event.startsAt ?? ''),
    location: String(event.location ?? ''),
    isOnline: Boolean(event.isOnline),
  };
}

export function formatEventDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date to be confirmed';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  }).format(date);
}
