import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Community, CommunitySchema } from '../communities/schemas/community.schema';
import { CommunityRolesGuard } from '../common/guards/community-roles.guard';
import { Membership, MembershipSchema } from './schemas/membership.schema';
import { MembershipsController } from './memberships.controller';
import { MembershipsService } from './memberships.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Membership.name, schema: MembershipSchema },
      { name: Community.name, schema: CommunitySchema },
    ]),
  ],
  controllers: [MembershipsController],
  providers: [MembershipsService, CommunityRolesGuard],
  exports: [MembershipsService, CommunityRolesGuard, MongooseModule],
})
export class MembershipsModule {}
