import { Repository } from 'typeorm';
import { AppDataSource } from '../../infrastructure/database';
import { UserEntity } from '../models/UserEntity';
import {
  IUserRepository,
  CreateUserData,
  UpdateUserData,
} from '../../application/interfaces/IUserRepository';

export class TypeOrmUserRepository implements IUserRepository {
  private repo: Repository<UserEntity>;

  constructor() {
    this.repo = AppDataSource.getRepository(UserEntity);
  }

  public async findById(id: string): Promise<UserEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  public async findByEmail(email: string): Promise<UserEntity | null> {
    return this.repo.findOne({ where: { email: email.toLowerCase().trim() } });
  }

  public async findAll(): Promise<UserEntity[]> {
    return this.repo.find();
  }

  public async findPatientsByDoctorId(doctorId: string): Promise<UserEntity[]> {
    return this.repo.find({
      where: { doctor_id: doctorId },
      order: { name: 'ASC' },
    });
  }

  public async create(data: CreateUserData): Promise<UserEntity> {
    const user = this.repo.create({
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      password_hash: data.password_hash,
      avatar_url: data.avatar_url || null,
      role: data.role || 'patient',
      doctor_id: data.doctor_id || null,
    });
    return this.repo.save(user);
  }

  public async update(id: string, data: UpdateUserData): Promise<UserEntity | null> {
    const user = await this.findById(id);
    if (!user) return null;

    if (data.name !== undefined) user.name = data.name.trim();
    if (data.email !== undefined) user.email = data.email.toLowerCase().trim();
    if (data.password_hash !== undefined) user.password_hash = data.password_hash;
    if (data.avatar_url !== undefined) user.avatar_url = data.avatar_url;
    if (data.role !== undefined) user.role = data.role;
    if (data.doctor_id !== undefined) user.doctor_id = data.doctor_id;

    return this.repo.save(user);
  }

  public async delete(id: string): Promise<boolean> {
    const result = await this.repo.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
