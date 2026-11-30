import { INotificationRepository } from '../../interfaces/INotificationRepository';
import { NotFoundError } from '../../../shared/error';

export class MarkNotificationReadUseCase {
  constructor(private notificationRepo: INotificationRepository) {}

  public async execute(id: string, userId: string): Promise<boolean> {
    const success = await this.notificationRepo.markAsRead(id, userId);
    if (!success) {
      throw new NotFoundError('Notification not found.');
    }
    return true;
  }

  public async executeAll(userId: string): Promise<void> {
    await this.notificationRepo.markAllAsRead(userId);
  }
}
