import crypto from 'crypto';
import { IUserRepository } from '../../interfaces/IUserRepository';
import { IOtpRepository } from '../../interfaces/IOtpRepository';
import { IEmailService } from '../../interfaces/IEmailService';
import { BadRequestError, NotFoundError } from '../../../shared/error';

export interface ForgotPasswordDTO {
  email: string;
}

export class ForgotPasswordUseCase {
  constructor(
    private userRepo: IUserRepository,
    private otpRepo: IOtpRepository,
    private emailService: IEmailService
  ) {}

  public async execute(dto: ForgotPasswordDTO): Promise<{ message: string }> {
    const { email } = dto;
    if (!email) {
      throw new BadRequestError('Email address is required.');
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      // In production, we can return generic message for security, or explicit for user clarity:
      throw new NotFoundError('No registered account found with this email.');
    }

    // Invalidate previous active OTPs for this email
    await this.otpRepo.invalidatePrevious(email);

    // Generate random 6-digit numeric OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.otpRepo.create(email, otp, expiresAt);
    await this.emailService.sendOtpEmail(email, otp, user.name);

    return {
      message: 'Verification code has been sent to your email.',
    };
  }
}
