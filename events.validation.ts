import { BadRequestException } from '@nestjs/common';

/**
 * An event start must always be a valid timestamp. An event may omit endsAt,
 * but when provided the end must be strictly later than the start.
 */
export function assertValidEventDateRange(startsAt: Date | string, endsAt?: Date | string | null): void {
  const start = new Date(startsAt).getTime();
  if (!Number.isFinite(start)) {
    throw new BadRequestException('Event start time must be a valid date.');
  }
  if (endsAt == null) return;
  const end = new Date(endsAt).getTime();
  if (!Number.isFinite(end) || end <= start) {
    throw new BadRequestException('Event end time must be later than its start time.');
  }
}
