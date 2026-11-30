import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { IUserRepository } from '../../interfaces/IUserRepository';
import { config } from '../../../config';
import { BadRequestError, UnauthorizedError } from '../../../shared/error';
import { AuthResponse } from './RegisterUserUseCase';

export interface LoginDTO {
  email: string;
  password: string;
}

export class LoginUserUseCase {
  constructor(private userRepo: IUserRepository) { }

  public async execute(dto: LoginDTO): Promise<AuthResponse> {
    const { email, password } = dto;

    if (!email || !password) {
      throw new BadRequestError('Email and password are required.');
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password.');
    }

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
