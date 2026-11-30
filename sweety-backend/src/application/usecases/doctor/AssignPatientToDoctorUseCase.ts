import { IUserRepository } from '../../interfaces/IUserRepository';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../../shared/error';

export class AssignPatientToDoctorUseCase {
  constructor(private userRepo: IUserRepository) {}

  public async execute(doctorId: string, patientEmailOrId: string): Promise<{ success: boolean; message: string }> {
    const doctor = await this.userRepo.findById(doctorId);
    if (!doctor) {
      throw new NotFoundError('Doctor not found.');
    }

    if (doctor.role !== 'doctor' && doctor.role !== 'admin') {
      throw new ForbiddenError('Access denied. Only doctors can assign patients.');
    }

    let patient = await this.userRepo.findById(patientEmailOrId);
    if (!patient) {
      patient = await this.userRepo.findByEmail(patientEmailOrId);
    }

    if (!patient) {
      throw new NotFoundError('Patient not found with the provided email or ID.');
    }

    if (patient.id === doctorId) {
      throw new BadRequestError('Doctor cannot assign themselves as a patient.');
    }

    await this.userRepo.update(patient.id, { doctor_id: doctorId });

    return {
      success: true,
      message: `Patient ${patient.name} (${patient.email}) assigned to doctor ${doctor.name} successfully.`,
    };
  }
}
