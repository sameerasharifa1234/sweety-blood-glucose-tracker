import { OtpTokenEntity } from '../../adapters/models/OtpTokenEntity';

export interface IOtpRepository {
  create(email: string, code: string, expiresAt: Date): Promise<OtpTokenEntity>;
  findValidOtp(email: string, code: string): Promise<OtpTokenEntity | null>;
  markUsed(id: string): Promise<void>;
  invalidatePrevious(email: string): Promise<void>;
}
