import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CommunityRoles } from '../common/decorators/community-roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { CommunityRolesGuard } from '../common/guards/community-roles.guard';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { CommunityRole } from '../memberships/schemas/membership.schema';
import { MembershipsService } from '../memberships/memberships.service';
import { CreateCommunityDto } from './dto/create-community.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';
import { CommunitiesService } from './communities.service';

@Controller('communities')
export class CommunitiesController {
  constructor(
    private readonly communitiesService: CommunitiesService,
    private readonly membershipsService: MembershipsService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCommunityDto,
  ) {
    // createdBy is derived from the authenticated JWT, not accepted from the body.
    return this.communitiesService.create(user, dto);
  }

  @Get()
  findAll() {
    return this.communitiesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.communitiesService.findOne(id);
  }

  @Get(':id/memberships')
  @UseGuards(CommunityRolesGuard)
  @CommunityRoles(CommunityRole.ADMIN)
  findMembers(@Param('id', ParseObjectIdPipe) id: string) {
    return this.membershipsService.findCommunityMembers(id);
  }

  @Patch(':id')
  @UseGuards(CommunityRolesGuard)
  @CommunityRoles(CommunityRole.ADMIN)
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateCommunityDto) {
    return this.communitiesService.update(id, dto);
  }
}
