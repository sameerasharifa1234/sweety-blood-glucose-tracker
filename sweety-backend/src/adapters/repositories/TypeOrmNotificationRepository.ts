import { Repository } from 'typeorm';
import { AppDataSource } from '../../infrastructure/database';
import { NotificationEntity } from '../models/NotificationEntity';
import {
  INotificationRepository,
  CreateNotificationData,
} from '../../application/interfaces/INotificationRepository';

export class TypeOrmNotificationRepository implements INotificationRepository {
  private repo: Repository<NotificationEntity>;

  constructor() {
    this.repo = AppDataSource.getRepository(NotificationEntity);
  }

  public async findByUserId(userId: string, limit: number = 20): Promise<NotificationEntity[]> {
    return this.repo.find({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      take: limit,
    });
  }

  public async create(data: CreateNotificationData): Promise<NotificationEntity> {
    const notification = this.repo.create({
      user_id: data.user_id,
      type: data.type,
      title: data.title,
      message: data.message,
      is_read: false,
    });
    return this.repo.save(notification);
  }

  public async markAsRead(id: string, userId: string): Promise<boolean> {
    const result = await this.repo.update({ id, user_id: userId }, { is_read: true });
    return (result.affected ?? 0) > 0;
  }

  public async markAllAsRead(userId: string): Promise<void> {
    await this.repo.update({ user_id: userId, is_read: false }, { is_read: true });
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    const result = await this.repo.delete({ id, user_id: userId });
    return (result.affected ?? 0) > 0;
  }
}
