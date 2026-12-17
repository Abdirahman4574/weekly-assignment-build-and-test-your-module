import { PLATFORM_EVENTS, type MembershipJoinedPayload } from '../../core/events/platform-event-catalogue';

/** Kept for existing consumers; source of truth is the shared core catalogue. */
export const MEMBERSHIP_JOINED_EVENT = PLATFORM_EVENTS.MEMBERSHIP_JOINED;
export type { MembershipJoinedPayload };
