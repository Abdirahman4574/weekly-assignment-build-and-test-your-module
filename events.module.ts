import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Community, CommunitySchema } from '../../communities/schemas/community.schema';
import { PlatformEvent, PlatformEventSchema } from './schemas/event.schema';
import { EventsController } from './events.controller';
import { EventsFeatureGuard } from './events-feature.guard';
import { EventsService } from './events.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PlatformEvent.name, schema: PlatformEventSchema },
      { name: Community.name, schema: CommunitySchema },
    ]),
  ],
  controllers: [EventsController],
  providers: [EventsService, EventsFeatureGuard],
  exports: [EventsService],
})
export class EventsModule {}
