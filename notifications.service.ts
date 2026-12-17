import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Notification,
  NotificationDocument,
  NotificationType,
} from './schemas/notification.schema';

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  notify(input: NotifyInput) {
    return this.notificationModel.create({
      ...input,
      userId: input.userId,
      data: input.data ?? {},
      readAt: null,
    });
  }

  async findMine(userId: string, limit = 25) {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const [items, unreadCount] = await Promise.all([
      this.notificationModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .limit(safeLimit)
        .lean()
        .exec(),
      this.notificationModel.countDocuments({ userId, readAt: null }).exec(),
    ]);

    return { items, unreadCount };
  }

  async markRead(userId: string, notificationId: string) {
    if (!Types.ObjectId.isValid(notificationId)) {
      throw new NotFoundException('Notification not found.');
    }
    const notification = await this.notificationModel
      .findOneAndUpdate(
        { _id: notificationId, userId },
        { $set: { readAt: new Date() } },
        { new: true },
      )
      .lean()
      .exec();
    if (!notification) throw new NotFoundException('Notification not found.');
    return notification;
  }

  async markAllRead(userId: string) {
    const result = await this.notificationModel.updateMany(
      { userId, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return { modifiedCount: result.modifiedCount };
  }
}
