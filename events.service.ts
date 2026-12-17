import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { Community, CommunityDocument } from '../../communities/schemas/community.schema';
import { PLATFORM_EVENTS } from '../../core/events/platform-event-catalogue';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { PlatformEvent, PlatformEventDocument } from './schemas/event.schema';
import { assertValidEventDateRange } from './events.validation';

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(PlatformEvent.name) private readonly eventModel: Model<PlatformEventDocument>,
    @InjectModel(Community.name) private readonly communityModel: Model<CommunityDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private async assertCommunityExists(communityId?: string | null): Promise<void> {
    if (!communityId) return;
    const community = await this.communityModel.findById(communityId).select('_id').exec();
    if (!community) throw new NotFoundException('Community not found.');
  }

  private assertValidId(id: string): void {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Event not found.');
  }

  private assertCreator(event: PlatformEventDocument, user: AuthenticatedUser): void {
    if (String(event.createdBy) !== user.sub) {
      throw new ForbiddenException('Only the event creator can change this event.');
    }
  }

  async create(user: AuthenticatedUser, dto: CreateEventDto) {
    assertValidEventDateRange(dto.startsAt, dto.endsAt);
    await this.assertCommunityExists(dto.communityId);
    const created = await this.eventModel.create({
      ...dto,
      startsAt: new Date(dto.startsAt),
      endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
      communityId: dto.communityId ?? null,
      createdBy: user.sub,
    });
    this.eventEmitter.emit(PLATFORM_EVENTS.EVENT_CREATED, {
      eventId: String(created._id), actorId: user.sub, title: created.title,
    });
    return created;
  }

  findAll(query: QueryEventsDto) {
    const filter: Record<string, any> = {};
    if (query.communityId) filter.communityId = query.communityId;
    if (query.search?.trim()) {
      const expression = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [
        { title: expression },
        { description: expression },
        { location: expression },
      ];
    }
    return this.eventModel.find(filter).sort({ startsAt: 1, createdAt: -1 }).lean().exec();
  }

  async findOne(id: string) {
    this.assertValidId(id);
    const event = await this.eventModel.findById(id).populate('communityId', 'name').lean().exec();
    if (!event) throw new NotFoundException('Event not found.');
    return event;
  }

  async update(id: string, user: AuthenticatedUser, dto: UpdateEventDto) {
    this.assertValidId(id);
    const event = await this.eventModel.findById(id).exec();
    if (!event) throw new NotFoundException('Event not found.');
    this.assertCreator(event, user);
    await this.assertCommunityExists(dto.communityId);

    const nextStartsAt = dto.startsAt ? new Date(dto.startsAt) : event.startsAt;
    const nextEndsAt = dto.endsAt !== undefined ? (dto.endsAt ? new Date(dto.endsAt) : null) : event.endsAt;
    assertValidEventDateRange(nextStartsAt, nextEndsAt);

    const update: Record<string, any> = { ...dto };
    if (dto.startsAt) update.startsAt = new Date(dto.startsAt);
    if (dto.endsAt !== undefined) update.endsAt = dto.endsAt ? new Date(dto.endsAt) : null;
    const updated = await this.eventModel
      .findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true })
      .lean().exec();
    if (!updated) throw new NotFoundException('Event not found.');
    this.eventEmitter.emit(PLATFORM_EVENTS.EVENT_UPDATED, {
      eventId: id, actorId: user.sub, title: updated.title,
    });
    return updated;
  }

  async remove(id: string, user: AuthenticatedUser) {
    this.assertValidId(id);
    const event = await this.eventModel.findById(id).exec();
    if (!event) throw new NotFoundException('Event not found.');
    this.assertCreator(event, user);
    await event.deleteOne();
    this.eventEmitter.emit(PLATFORM_EVENTS.EVENT_DELETED, { eventId: id, actorId: user.sub });
    return { message: 'Event deleted successfully.' };
  }
}
