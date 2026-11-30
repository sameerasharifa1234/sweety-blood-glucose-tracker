import { Repository, MoreThan } from 'typeorm';
import { AppDataSource } from '../../infrastructure/database';
import { OtpTokenEntity } from '../models/OtpTokenEntity';
import { IOtpRepository } from '../../application/interfaces/IOtpRepository';

export class TypeOrmOtpRepository implements IOtpRepository {
  private repo: Repository<OtpTokenEntity>;

  constructor() {
    this.repo = AppDataSource.getRepository(OtpTokenEntity);
  }

  public async create(email: string, code: string, expiresAt: Date): Promise<OtpTokenEntity> {
    const otp = this.repo.create({
      email: email.toLowerCase().trim(),
      code,
      expires_at: expiresAt,
      is_used: false,
    });
    return this.repo.save(otp);
  }

  public async findValidOtp(email: string, code: string): Promise<OtpTokenEntity | null> {
    return this.repo.findOne({
      where: {
        email: email.toLowerCase().trim(),
        code: code.trim(),
        is_used: false,
        expires_at: MoreThan(new Date()),
      },
      order: { created_at: 'DESC' },
    });
  }

  public async markUsed(id: string): Promise<void> {
    await this.repo.update(id, { is_used: true });
  }

  public async invalidatePrevious(email: string): Promise<void> {
    await this.repo.update(
      { email: email.toLowerCase().trim(), is_used: false },
      { is_used: true }
    );
  }
}
