import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // The signed-in identity comes from the JWT, never from a userId in the request body.
  @Get()
  getCurrentUser(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findCurrentUser(user);
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findCurrentUser(user);
  }

  // Account creation is handled by /auth/register. This protected endpoint
  // creates/completes the signed-in user's profile without accepting userId.
  @Post()
  createMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateUserProfileDto,
  ) {
    return this.usersService.updateCurrentUser(user, dto);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateUserProfileDto,
  ) {
    return this.usersService.updateCurrentUser(user, dto);
  }
}
