/**
 * Core event catalogue. Feature modules should publish/listen using these
 * constants instead of duplicating string literals across the platform.
 */
export const PLATFORM_EVENTS = {
  MEMBERSHIP_JOINED: 'membership.joined',
  EVENT_CREATED: 'events.created',
  EVENT_UPDATED: 'events.updated',
  EVENT_DELETED: 'events.deleted',
} as const;

export interface MembershipJoinedPayload {
  communityId: string;
  communityName: string;
  userId: string;
  userEmail: string;
}

export interface PlatformEventChangedPayload {
  eventId: string;
  actorId: string;
  title?: string;
}

export interface PlatformEventPayloads {
  [PLATFORM_EVENTS.MEMBERSHIP_JOINED]: MembershipJoinedPayload;
  [PLATFORM_EVENTS.EVENT_CREATED]: PlatformEventChangedPayload;
  [PLATFORM_EVENTS.EVENT_UPDATED]: PlatformEventChangedPayload;
  [PLATFORM_EVENTS.EVENT_DELETED]: PlatformEventChangedPayload;
}
