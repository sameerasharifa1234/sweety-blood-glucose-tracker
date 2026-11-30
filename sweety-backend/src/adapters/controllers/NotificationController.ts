import { Response } from 'express';
import { AuthenticatedRequest } from '../../framework/types';
import { GetNotificationsUseCase } from '../../application/usecases/notifications/GetNotificationsUseCase';
import { MarkNotificationReadUseCase } from '../../application/usecases/notifications/MarkNotificationReadUseCase';
import { UnauthorizedError } from '../../shared/error';

export class NotificationController {
  constructor(
    private getNotificationsUseCase: GetNotificationsUseCase,
    private markReadUseCase: MarkNotificationReadUseCase
  ) {}

  public getAll = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const notifications = await this.getNotificationsUseCase.execute(req.user.id, limit);
    res.status(200).json({
      success: true,
      data: notifications,
    });
  };

  public markAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const id = req.params.id as string;
    await this.markReadUseCase.execute(id, req.user.id);
    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
    });
  };

  public markAllAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    await this.markReadUseCase.executeAll(req.user.id);
    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  };
}
