import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { IUserRepository } from '../../interfaces/IUserRepository';
import { config } from '../../../config';
import { BadRequestError, ConflictError } from '../../../shared/error';
import { validatePasswordPolicy } from '../../../shared/validators';

export interface RegisterDTO {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    avatar_url: string | null;
  };
  token: string;
}

export class RegisterUserUseCase {
  constructor(private userRepo: IUserRepository) { }

  public async execute(dto: RegisterDTO): Promise<AuthResponse> {
    const { name, email, password } = dto;

    if (!name || !email || !password) {
      throw new BadRequestError('Name, email, and password are required.');
    }

    const passwordValidation = validatePasswordPolicy(password);
    if (!passwordValidation.isValid) {
      throw new BadRequestError(passwordValidation.error || 'Password does not meet required policy.');
    }

    const existingUser = await this.userRepo.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('An account with this email already exists.');
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const user = await this.userRepo.create({
      name,
      email,
      password_hash,
      avatar_url: null,
    });

    const token = jwt.sign(
      { id: user.id, email: user.email },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn as any }
    );

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar_url: user.avatar_url,
      },
      token,
    };
  }
}
