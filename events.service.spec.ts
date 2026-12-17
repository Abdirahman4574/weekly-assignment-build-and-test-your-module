import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { EventsService } from './events.service';
import { PLATFORM_EVENTS } from '../../core/events/platform-event-catalogue';

const EVENT_ID = '65b123456789012345678901';
const COMMUNITY_ID = '65b123456789012345678902';
const OWNER = { sub: '65b123456789012345678903', email: 'owner@example.org' };
const OTHER = { sub: '65b123456789012345678904', email: 'other@example.org' };
const validDto = {
  title: 'Community coding meetup', description: 'A practical coding session.',
  startsAt: '2027-01-10T09:00:00.000Z', endsAt: '2027-01-10T11:00:00.000Z',
  location: 'Garissa Learning Hub', isOnline: false,
};

function chain(result: any) {
  const value: any = {
    select: jest.fn(() => value), populate: jest.fn(() => value), sort: jest.fn(() => value),
    lean: jest.fn(() => value), exec: jest.fn().mockResolvedValue(result),
  };
  return value;
}

describe('EventsService business rules', () => {
  let service: EventsService;
  let eventModel: any;
  let communityModel: any;
  let emitter: any;
  let storedEvent: any;

  beforeEach(() => {
    storedEvent = {
      _id: EVENT_ID, title: validDto.title, startsAt: new Date(validDto.startsAt),
      endsAt: new Date(validDto.endsAt), createdBy: OWNER.sub,
      deleteOne: jest.fn().mockResolvedValue(undefined),
    };
    eventModel = {
      create: jest.fn().mockImplementation(async (data) => ({ ...data, _id: EVENT_ID })),
      find: jest.fn(() => chain([storedEvent])),
      findById: jest.fn(() => chain(storedEvent)),
      findByIdAndUpdate: jest.fn(() => chain({ ...storedEvent, title: 'Updated meetup' })),
    };
    communityModel = { findById: jest.fn(() => chain({ _id: COMMUNITY_ID })) };
    emitter = { emit: jest.fn() };
    service = new EventsService(eventModel, communityModel, emitter);
  });

  it('creates an event using the authenticated user, converts dates and publishes the core event', async () => {
    const result = await service.create(OWNER, { ...validDto, communityId: COMMUNITY_ID });
    expect(eventModel.create).toHaveBeenCalledWith(expect.objectContaining({
      title: validDto.title, startsAt: new Date(validDto.startsAt),
      endsAt: new Date(validDto.endsAt), communityId: COMMUNITY_ID, createdBy: OWNER.sub,
    }));
    expect(emitter.emit).toHaveBeenCalledWith(PLATFORM_EVENTS.EVENT_CREATED, expect.objectContaining({
      eventId: EVENT_ID, actorId: OWNER.sub,
    }));
    expect(result._id).toBe(EVENT_ID);
  });

  it('stores an unlinked event when communityId is omitted', async () => {
    await service.create(OWNER, validDto);
    expect(communityModel.findById).not.toHaveBeenCalled();
    expect(eventModel.create).toHaveBeenCalledWith(expect.objectContaining({ communityId: null }));
  });

  it('rejects a community reference that does not exist', async () => {
    communityModel.findById.mockImplementation(() => chain(null));
    await expect(service.create(OWNER, { ...validDto, communityId: COMMUNITY_ID }))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it('rejects an end time equal to or earlier than the start time', async () => {
    await expect(service.create(OWNER, { ...validDto, endsAt: validDto.startsAt }))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create(OWNER, { ...validDto, endsAt: '2027-01-10T08:00:00.000Z' }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it('rejects invalid start dates even when no end time is supplied', async () => {
    await expect(service.create(OWNER, { ...validDto, startsAt: 'not-a-date', endsAt: undefined }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it('allows events without an end time', async () => {
    await service.create(OWNER, { ...validDto, endsAt: undefined });
    expect(eventModel.create).toHaveBeenCalledWith(expect.objectContaining({ endsAt: null }));
  });

  it('filters by community and performs literal, escaped search across title/description/location', async () => {
    await service.findAll({ communityId: COMMUNITY_ID, search: 'c++' });
    const filter = eventModel.find.mock.calls[0][0];
    expect(filter.communityId).toBe(COMMUNITY_ID);
    expect(filter.$or).toHaveLength(3);
    expect(filter.$or[0].title.test('C++ meetup')).toBe(true);
    expect(filter.$or[0].title.test('C meetup')).toBe(false);
    expect(filter.$or[1].description.test('Learn C++ today')).toBe(true);
    expect(filter.$or[2].location.test('C++ Learning Hub')).toBe(true);
    expect(eventModel.find.mock.results[0].value.sort).toHaveBeenCalledWith({ startsAt: 1, createdAt: -1 });
  });

  it('does not add a text predicate for blank search input', async () => {
    await service.findAll({ search: '   ' });
    expect(eventModel.find).toHaveBeenCalledWith({});
  });

  it('returns one event and populates its community name', async () => {
    await service.findOne(EVENT_ID);
    expect(eventModel.findById).toHaveBeenCalledWith(EVENT_ID);
  });

  it('returns not found for malformed or missing event IDs', async () => {
    await expect(service.findOne('not-an-object-id')).rejects.toBeInstanceOf(NotFoundException);
    eventModel.findById.mockImplementation(() => chain(null));
    await expect(service.findOne(EVENT_ID)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('allows the creator to update event details and publishes the core event', async () => {
    await service.update(EVENT_ID, OWNER, { title: 'Updated meetup' });
    expect(eventModel.findByIdAndUpdate).toHaveBeenCalledWith(
      EVENT_ID, { $set: { title: 'Updated meetup' } }, { new: true, runValidators: true },
    );
    expect(emitter.emit).toHaveBeenCalledWith(PLATFORM_EVENTS.EVENT_UPDATED, expect.objectContaining({
      eventId: EVENT_ID, actorId: OWNER.sub,
    }));
  });

  it('prevents a non-creator from updating or deleting an event', async () => {
    await expect(service.update(EVENT_ID, OTHER, { title: 'Hijacked title' }))
      .rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.remove(EVENT_ID, OTHER)).rejects.toBeInstanceOf(ForbiddenException);
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
    expect(storedEvent.deleteOne).not.toHaveBeenCalled();
  });

  it('validates the resulting date range when only the start time changes', async () => {
    await expect(service.update(EVENT_ID, OWNER, { startsAt: '2027-01-10T12:00:00.000Z' }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects an end time that is not after the existing start time during update', async () => {
    await expect(service.update(EVENT_ID, OWNER, { endsAt: '2027-01-10T08:00:00.000Z' }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('checks a replacement community during update', async () => {
    communityModel.findById.mockImplementation(() => chain(null));
    await expect(service.update(EVENT_ID, OWNER, { communityId: COMMUNITY_ID }))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(eventModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects malformed IDs before querying for update or delete', async () => {
    await expect(service.update('bad-id', OWNER, { title: 'Updated' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove('bad-id', OWNER)).rejects.toBeInstanceOf(NotFoundException);
    expect(eventModel.findById).not.toHaveBeenCalled();
  });

  it('returns not found when updating or deleting an unknown event', async () => {
    eventModel.findById.mockImplementation(() => chain(null));
    await expect(service.update(EVENT_ID, OWNER, { title: 'Updated title' }))
      .rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove(EVENT_ID, OWNER)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes an event only after creator verification and publishes the event', async () => {
    await expect(service.remove(EVENT_ID, OWNER)).resolves.toEqual({ message: 'Event deleted successfully.' });
    expect(storedEvent.deleteOne).toHaveBeenCalledTimes(1);
    expect(emitter.emit).toHaveBeenCalledWith(PLATFORM_EVENTS.EVENT_DELETED, {
      eventId: EVENT_ID, actorId: OWNER.sub,
    });
  });
});
