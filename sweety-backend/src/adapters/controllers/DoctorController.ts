import { Request, Response, NextFunction } from 'express';
import { GetAssignedPatientsUseCase } from '../../application/usecases/doctor/GetAssignedPatientsUseCase';
import { AssignPatientToDoctorUseCase } from '../../application/usecases/doctor/AssignPatientToDoctorUseCase';
import { GetPatientReportForDoctorUseCase } from '../../application/usecases/doctor/GetPatientReportForDoctorUseCase';
import { IUserRepository } from '../../application/interfaces/IUserRepository';
import { BadRequestError } from '../../shared/error';

export class DoctorController {
  constructor(
    private getAssignedPatientsUseCase: GetAssignedPatientsUseCase,
    private assignPatientUseCase: AssignPatientToDoctorUseCase,
    private getPatientReportUseCase: GetPatientReportForDoctorUseCase,
    private userRepo: IUserRepository
  ) { }

  public getAssignedPatients = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const doctorId = (req as any).user?.userId;
      const patients = await this.getAssignedPatientsUseCase.execute(doctorId);
      res.status(200).json({ success: true, count: patients.length, data: patients });
    } catch (error) {
      next(error);
    }
  };

  public assignPatient = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const doctorId = (req as any).user?.userId;
      const { patientEmailOrId } = req.body;
      if (!patientEmailOrId) {
        throw new BadRequestError('patientEmailOrId is required in request body.');
      }

      const result = await this.assignPatientUseCase.execute(doctorId, patientEmailOrId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  public getPatientReport = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const doctorId = (req as any).user?.userId;
      const { patientId } = req.params;
      const { reportType, date, startDate, endDate, year, month } = req.query;

      if (!reportType) {
        throw new BadRequestError('reportType query parameter is required (daily, weekly, monthly, yearly, custom).');
      }

      const report = await this.getPatientReportUseCase.execute(doctorId, patientId as string, {
        reportType: reportType as any,
        date: date as string,
        startDate: startDate as string,
        endDate: endDate as string,
        year: year ? parseInt(year as string, 10) : undefined,
        month: month ? parseInt(month as string, 10) : undefined,
      });

      res.status(200).json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  };

  // Helper endpoint to set role to doctor (facilitates testing without manual DB edits)
  public setRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;
      const { role } = req.body;
      if (!['patient', 'doctor', 'admin'].includes(role)) {
        throw new BadRequestError('Invalid role. Must be patient, doctor, or admin.');
      }

      const updated = await this.userRepo.update(userId, { role });
      res.status(200).json({
        success: true,
        message: `Role updated to ${role} successfully.`,
        user: { id: updated?.id, name: updated?.name, email: updated?.email, role: updated?.role },
      });
    } catch (error) {
      next(error);
    }
  };
}
