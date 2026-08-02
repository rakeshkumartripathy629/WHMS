import { NotificationModel, type INotification } from '@modules/notifications/notification.model';
import { socketManager, SOCKET_EVENTS } from '@shared/services/realtime.service';
import { NotificationChannel, type NotificationType } from '@shared/enums';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  channel: NotificationChannel;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  warehouseId?: string | null;
}

export const notificationService = {
  async create(input: CreateNotificationInput): Promise<INotification | null> {
    const doc = await NotificationModel.create({
      userId: input.userId,
      type: input.type,
      channel: input.channel,
      title: input.title,
      message: input.message,
      data: input.data,
      warehouseId: input.warehouseId ?? null
    }).catch(() => null);

    if (doc) {
      socketManager.emitToUser(input.userId, SOCKET_EVENTS.NOTIFICATION, {
        _id: doc._id,
        type: doc.type,
        title: doc.title,
        message: doc.message,
        data: doc.data,
        createdAt: doc.createdAt
      });
    }

    return doc as INotification | null;
  },

  async notifyInventory(warehouseId: string | null | undefined, input: Omit<CreateNotificationInput, 'userId' | 'channel'> & { userId: string }) {
    return this.create({ ...input, channel: NotificationChannel.IN_APP, warehouseId: warehouseId ?? null });
  },

  async listForUser(userId: string, options: { page: number; limit: number; unreadOnly?: boolean }) {
    const filter: Record<string, unknown> = { userId };
    if (options.unreadOnly) filter.isRead = false;

    const [items, total, unread] = await Promise.all([
      NotificationModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((options.page - 1) * options.limit)
        .limit(options.limit)
        .lean(),
      NotificationModel.countDocuments(filter),
      NotificationModel.countDocuments({ userId, isRead: false })
    ]);

    return { items, total, unread };
  },

  async markAsRead(userId: string, notificationId: string): Promise<boolean> {
    const result = await NotificationModel.updateOne(
      { _id: notificationId, userId },
      { isRead: true, readAt: new Date() }
    );
    return result.modifiedCount > 0;
  },

  async markAllAsRead(userId: string): Promise<number> {
    const result = await NotificationModel.updateMany(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    return result.modifiedCount;
  },

  async delete(userId: string, notificationId: string): Promise<boolean> {
    const result = await NotificationModel.deleteOne({ _id: notificationId, userId });
    return result.deletedCount > 0;
  }
};
