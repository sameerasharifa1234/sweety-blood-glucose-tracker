import { Response } from 'express';
import { AuthenticatedRequest } from '../../framework/types';
import { CreateReadingUseCase } from '../../application/usecases/readings/CreateReadingUseCase';
import { GetReadingsUseCase } from '../../application/usecases/readings/GetReadingsUseCase';
import { GetReadingByIdUseCase } from '../../application/usecases/readings/GetReadingByIdUseCase';
import { UpdateReadingUseCase } from '../../application/usecases/readings/UpdateReadingUseCase';
import { DeleteReadingUseCase } from '../../application/usecases/readings/DeleteReadingUseCase';
import { IReadingRepository } from '../../application/interfaces/IReadingRepository';
import { UnauthorizedError } from '../../shared/error';

export class ReadingController {
  constructor(
    private createReadingUseCase: CreateReadingUseCase,
    private getReadingsUseCase: GetReadingsUseCase,
    private getReadingByIdUseCase: GetReadingByIdUseCase,
    private updateReadingUseCase: UpdateReadingUseCase,
    private deleteReadingUseCase: DeleteReadingUseCase,
    private readingRepo: IReadingRepository
  ) {}

  public create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const reading = await this.createReadingUseCase.execute({
      userId: req.user.id,
      glucose_value: req.body.glucose_value,
      unit: req.body.unit,
      time_slot: req.body.time_slot,
      reading_date: req.body.reading_date,
      notes: req.body.notes,
    });
    res.status(201).json({
      success: true,
      data: reading,
    });
  };

  public getPaginated = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
    const timeSlot = req.query.timeSlot as string | undefined;
    const date = req.query.date as string | undefined;
    const search = req.query.search as string | undefined;

    const result = await this.getReadingsUseCase.execute(req.user.id, {
      page,
      limit,
      timeSlot,
      date,
      search,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  };

  public getById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const id = req.params.id as string;
    const reading = await this.getReadingByIdUseCase.execute(id, req.user.id);
    res.status(200).json({
      success: true,
      data: reading,
    });
  };

  public update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const id = req.params.id as string;
    const updated = await this.updateReadingUseCase.execute(id, req.user.id, req.body);
    res.status(200).json({
      success: true,
      data: updated,
    });
  };

  public delete = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const id = req.params.id as string;
    await this.deleteReadingUseCase.execute(id, req.user.id);
    res.status(200).json({
      success: true,
      message: 'Reading successfully deleted.',
    });
  };

  public getCalendarReadings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const year = req.query.year ? parseInt(req.query.year as string, 10) : new Date().getFullYear();
    const month = req.query.month ? parseInt(req.query.month as string, 10) : new Date().getMonth() + 1;
    const readings = await this.readingRepo.findByMonth(req.user.id, year, month);
    res.status(200).json({
      success: true,
      data: readings,
    });
  };
}
