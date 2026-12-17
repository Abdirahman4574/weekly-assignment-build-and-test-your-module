import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { MembershipsService } from '../memberships/memberships.service';
import { CreateCommunityDto } from './dto/create-community.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';
import { Community, CommunityDocument } from './schemas/community.schema';

@Injectable()
export class CommunitiesService {
  constructor(
    @InjectModel(Community.name)
    private readonly communityModel: Model<CommunityDocument>,
    private readonly membershipsService: MembershipsService,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateCommunityDto) {
    const community = await this.communityModel.create({
      name: dto.name,
      description: dto.description ?? '',
      createdBy: user.sub,
    });

    try {
      // The creator automatically becomes an admin of the new community.
      await this.membershipsService.createOwnerMembership(
        community._id.toString(),
        user.sub,
      );
    } catch (error) {
      await this.communityModel.deleteOne({ _id: community._id });
      throw error;
    }

    return community;
  }

  findAll() {
    return this.communityModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string) {
    const community = await this.communityModel.findById(id).exec();
    if (!community) throw new NotFoundException('Community not found.');
    return community;
  }

  async update(id: string, dto: UpdateCommunityDto) {
    const community = await this.communityModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
      .exec();
    if (!community) throw new NotFoundException('Community not found.');
    return community;
  }
}
