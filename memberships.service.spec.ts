import { ConflictException, NotFoundException } from '@nestjs/common';
import { MembershipsService } from './memberships.service';
import { PLATFORM_EVENTS } from '../core/events/platform-event-catalogue';

const USER = { sub: '65b123456789012345678901', email: 'member@example.org' };
const COMMUNITY_ID = '65b123456789012345678902';

describe('MembershipsService core event catalogue integration', () => {
  let service: MembershipsService;
  let membershipModel: any;
  let communityModel: any;
  let eventEmitter: any;
  const community = { _id: COMMUNITY_ID, name: 'Youth Coders' };

  beforeEach(() => {
    membershipModel = { create: jest.fn().mockResolvedValue({ _id: 'membership-id' }) };
    communityModel = { findById: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(community) })) };
    eventEmitter = { emit: jest.fn() };
    service = new MembershipsService(membershipModel, communityModel, eventEmitter);
  });

  it('publishes the shared membership.joined event after membership is created', async () => {
    await service.join(USER, { communityId: COMMUNITY_ID });
    expect(eventEmitter.emit).toHaveBeenCalledWith(PLATFORM_EVENTS.MEMBERSHIP_JOINED, {
      communityId: COMMUNITY_ID, communityName: 'Youth Coders', userId: USER.sub, userEmail: USER.email,
    });
  });

  it('does not publish membership.joined when the community does not exist', async () => {
    communityModel.findById.mockImplementation(() => ({ exec: jest.fn().mockResolvedValue(null) }));
    await expect(service.join(USER, { communityId: COMMUNITY_ID })).rejects.toBeInstanceOf(NotFoundException);
    expect(membershipModel.create).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  it('converts a duplicate membership into a conflict without publishing a join event', async () => {
    membershipModel.create.mockRejectedValue({ code: 11000 });
    await expect(service.join(USER, { communityId: COMMUNITY_ID })).rejects.toBeInstanceOf(ConflictException);
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });
});
