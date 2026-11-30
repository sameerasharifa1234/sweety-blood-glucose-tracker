import { IUserRepository } from '../../interfaces/IUserRepository';
import { GetReportsUseCase, ReportSummary } from '../reports/GetReportsUseCase';
import { ForbiddenError, NotFoundError, BadRequestError } from '../../../shared/error';

export interface DoctorReportQuery {
  reportType: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
  date?: string;
  startDate?: string;
  endDate?: string;
  year?: number;
  month?: number;
}

export class GetPatientReportForDoctorUseCase {
  constructor(
    private userRepo: IUserRepository,
    private reportsUseCase: GetReportsUseCase
  ) {}

  public async execute(
    doctorId: string,
    patientId: string,
    query: DoctorReportQuery
  ): Promise<ReportSummary & { patient: { id: string; name: string; email: string } }> {
    const doctor = await this.userRepo.findById(doctorId);
    if (!doctor) {
      throw new NotFoundError('Doctor not found.');
    }

    if (doctor.role !== 'doctor' && doctor.role !== 'admin') {
      throw new ForbiddenError('Access denied. Only doctors can view patient reports.');
    }

    const patient = await this.userRepo.findById(patientId);
    if (!patient) {
      throw new NotFoundError('Patient not found.');
    }

    // Ensure the patient is assigned to this doctor (admins bypass)
    if (patient.doctor_id !== doctorId && doctor.role !== 'admin') {
      throw new ForbiddenError('This patient is not assigned to you.');
    }

    let summary: ReportSummary;

    switch (query.reportType) {
      case 'daily': {
        const date = query.date || new Date().toISOString().split('T')[0];
        summary = await this.reportsUseCase.getDailyReport(patientId, date);
        break;
      }
      case 'weekly': {
        if (!query.startDate || !query.endDate) {
          throw new BadRequestError('startDate and endDate are required for weekly reports.');
        }
        summary = await this.reportsUseCase.getWeeklyReport(patientId, query.startDate, query.endDate);
        break;
      }
      case 'monthly': {
        const now = new Date();
        const year = query.year ?? now.getFullYear();
        const month = query.month ?? (now.getMonth() + 1);
        summary = await this.reportsUseCase.getMonthlyReport(patientId, year, month);
        break;
      }
      case 'yearly': {
        const year = query.year ?? new Date().getFullYear();
        summary = await this.reportsUseCase.getYearlyReport(patientId, year);
        break;
      }
      case 'custom': {
        if (!query.startDate || !query.endDate) {
          throw new BadRequestError('startDate and endDate are required for custom reports.');
        }
        summary = await this.reportsUseCase.getCustomReport(patientId, query.startDate, query.endDate);
        break;
      }
      default:
        throw new BadRequestError('Invalid reportType specified.');
    }

    return {
      ...summary,
      patient: {
        id: patient.id,
        name: patient.name,
        email: patient.email,
      },
    };
  }
}
