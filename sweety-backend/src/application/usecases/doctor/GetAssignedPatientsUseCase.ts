import { IUserRepository } from '../../interfaces/IUserRepository';
import { ForbiddenError, NotFoundError } from '../../../shared/error';

export interface AssignedPatientDto {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at: Date;
}

export class GetAssignedPatientsUseCase {
  constructor(private userRepo: IUserRepository) {}

  public async execute(doctorId: string): Promise<AssignedPatientDto[]> {
    const doctor = await this.userRepo.findById(doctorId);
    if (!doctor) {
      throw new NotFoundError('Doctor profile not found.');
    }

    if (doctor.role !== 'doctor' && doctor.role !== 'admin') {
      throw new ForbiddenError('Access denied. Only doctors can view assigned patients.');
    }

    const patients = await this.userRepo.findPatientsByDoctorId(doctorId);

    return patients.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      avatar_url: p.avatar_url,
      created_at: p.created_at,
    }));
  }
}
