import { NotificationEntity, NotificationType } from '../../adapters/models/NotificationEntity';

export interface CreateNotificationData {
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
}

export interface INotificationRepository {
  findByUserId(userId: string, limit?: number): Promise<NotificationEntity[]>;
  create(data: CreateNotificationData): Promise<NotificationEntity>;
  markAsRead(id: string, userId: string): Promise<boolean>;
  markAllAsRead(userId: string): Promise<void>;
  delete(id: string, userId: string): Promise<boolean>;
}
