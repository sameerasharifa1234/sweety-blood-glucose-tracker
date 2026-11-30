import bcrypt from 'bcryptjs';
import { IUserRepository } from '../../interfaces/IUserRepository';
import { IOtpRepository } from '../../interfaces/IOtpRepository';
import { BadRequestError, NotFoundError } from '../../../shared/error';
import { validatePasswordPolicy } from '../../../shared/validators';

export interface ResetPasswordDTO {
  email: string;
  otp: string;
  newPassword: string;
}

export class ResetPasswordUseCase {
  constructor(
    private userRepo: IUserRepository,
    private otpRepo: IOtpRepository
  ) {}

  public async execute(dto: ResetPasswordDTO): Promise<{ message: string }> {
    const { email, otp, newPassword } = dto;

    if (!email || !otp || !newPassword) {
      throw new BadRequestError('Email, OTP code, and new password are required.');
    }

    const passwordValidation = validatePasswordPolicy(newPassword);
    if (!passwordValidation.isValid) {
      throw new BadRequestError(passwordValidation.error || 'New password does not meet required policy.');
    }

    const validOtp = await this.otpRepo.findValidOtp(email, otp);
    if (!validOtp) {
      throw new BadRequestError('Invalid or expired verification code.');
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new NotFoundError('User account not found.');
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(newPassword, salt);

    await this.userRepo.update(user.id, { password_hash });
    await this.otpRepo.markUsed(validOtp.id);

    return {
      message: 'Password has been successfully updated. You can now log in with your new password.',
    };
  }
}
