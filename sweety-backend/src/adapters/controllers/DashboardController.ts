import { Response } from 'express';
import { AuthenticatedRequest } from '../../framework/types';
import { GetDashboardStatsUseCase } from '../../application/usecases/dashboard/GetDashboardStatsUseCase';
import { GetRecentReadingsUseCase } from '../../application/usecases/dashboard/GetRecentReadingsUseCase';
import { UnauthorizedError } from '../../shared/error';

export class DashboardController {
  constructor(
    private statsUseCase: GetDashboardStatsUseCase,
    private recentUseCase: GetRecentReadingsUseCase
  ) {}

  public getStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const stats = await this.statsUseCase.execute(req.user.id);
    res.status(200).json({
      success: true,
      data: stats,
    });
  };

  public getRecent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 5;
    const recent = await this.recentUseCase.execute(req.user.id, limit);
    res.status(200).json({
      success: true,
      data: recent,
    });
  };
}
