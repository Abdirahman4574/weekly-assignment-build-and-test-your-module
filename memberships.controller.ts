import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { JoinCommunityDto } from './dto/join-community.dto';
import { MembershipsService } from './memberships.service';

@Controller('memberships')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Post()
  join(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: JoinCommunityDto,
  ) {
    return this.membershipsService.join(user, dto);
  }

  @Get('me')
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.membershipsService.findMine(user);
  }
}
