import { UserEntity } from '../../adapters/models/UserEntity';

export interface CreateUserData {
  name: string;
  email: string;
  password_hash: string;
  avatar_url?: string | null;
  role?: 'patient' | 'doctor' | 'admin';
  doctor_id?: string | null;
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  password_hash?: string;
  avatar_url?: string | null;
  role?: 'patient' | 'doctor' | 'admin';
  doctor_id?: string | null;
}

export interface IUserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findAll(): Promise<UserEntity[]>;
  findPatientsByDoctorId(doctorId: string): Promise<UserEntity[]>;
  create(data: CreateUserData): Promise<UserEntity>;
  update(id: string, data: UpdateUserData): Promise<UserEntity | null>;
  delete(id: string): Promise<boolean>;
}
