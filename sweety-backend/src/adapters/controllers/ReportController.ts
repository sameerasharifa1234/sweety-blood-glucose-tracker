import { Response } from 'express';
import { AuthenticatedRequest } from '../../framework/types';
import { GetReportsUseCase } from '../../application/usecases/reports/GetReportsUseCase';
import { BadRequestError, UnauthorizedError } from '../../shared/error';

export class ReportController {
  constructor(private reportsUseCase: GetReportsUseCase) {}

  public getDaily = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0]!;
    const report = await this.reportsUseCase.getDailyReport(req.user.id, date);
    res.status(200).json({
      success: true,
      data: report,
    });
  };

  public getWeekly = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    if (!startDate || !endDate) {
      throw new BadRequestError('startDate and endDate query parameters are required for weekly reports.');
    }

    const report = await this.reportsUseCase.getWeeklyReport(req.user.id, startDate, endDate);
    res.status(200).json({
      success: true,
      data: report,
    });
  };

  public getMonthly = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const year = req.query.year ? parseInt(req.query.year as string, 10) : new Date().getFullYear();
    const month = req.query.month ? parseInt(req.query.month as string, 10) : new Date().getMonth() + 1;

    const report = await this.reportsUseCase.getMonthlyReport(req.user.id, year, month);
    res.status(200).json({
      success: true,
      data: report,
    });
  };

  public getYearly = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const year = req.query.year ? parseInt(req.query.year as string, 10) : new Date().getFullYear();

    const report = await this.reportsUseCase.getYearlyReport(req.user.id, year);
    res.status(200).json({
      success: true,
      data: report,
    });
  };

  public getCustom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const fromDate = req.query.fromDate as string;
    const toDate = req.query.toDate as string;

    if (!fromDate || !toDate) {
      throw new BadRequestError('fromDate and toDate query parameters are required for custom reports.');
    }

    const report = await this.reportsUseCase.getCustomReport(req.user.id, fromDate, toDate);
    res.status(200).json({
      success: true,
      data: report,
    });
  };
}
