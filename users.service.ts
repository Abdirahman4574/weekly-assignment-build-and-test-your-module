import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .select('+passwordHash +refreshTokenHash')
      .exec();
  }

  async findByIdWithRefreshHash(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('+refreshTokenHash').exec();
  }

  async findCurrentUser(user: AuthenticatedUser) {
    const result = await this.userModel.findById(user.sub).exec();
    if (!result) throw new NotFoundException('User account not found.');
    return result;
  }

  async updateCurrentUser(user: AuthenticatedUser, dto: UpdateUserProfileDto) {
    const update: Record<string, unknown> = {};
    if (dto.profile) {
      for (const [key, value] of Object.entries(dto.profile)) {
        update[`profile.${key}`] = value;
      }
    }
    if (dto.skills) update.skills = dto.skills;

    const result = await this.userModel
      .findByIdAndUpdate(user.sub, { $set: update }, { new: true, runValidators: true })
      .exec();

    if (!result) throw new NotFoundException('User account not found.');
    return result;
  }
}
