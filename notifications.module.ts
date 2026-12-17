import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Membership, MembershipSchema } from '../../memberships/schemas/membership.schema';
import { MembershipJoinedListener } from './membership-joined.listener';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { Notification, NotificationSchema } from './schemas/notification.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: Membership.name, schema: MembershipSchema },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, MembershipJoinedListener],
  exports: [NotificationsService],
})
export class NotificationsModule {}
