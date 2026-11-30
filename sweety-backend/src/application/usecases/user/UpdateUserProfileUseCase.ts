import { IUserRepository } from '../../interfaces/IUserRepository';
import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/error';
import { UserProfileDTO } from './GetUserProfileUseCase';

export interface UpdateProfileDTO {
  name?: string;
  email?: string;
  avatar_url?: string | null;
}

export class UpdateUserProfileUseCase {
  constructor(private userRepo: IUserRepository) {}

  public async execute(userId: string, dto: UpdateProfileDTO): Promise<UserProfileDTO> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found.');
    }

    if (dto.email && dto.email.toLowerCase().trim() !== user.email.toLowerCase()) {
      const emailTaken = await this.userRepo.findByEmail(dto.email);
      if (emailTaken && emailTaken.id !== userId) {
        throw new ConflictError('This email is already in use by another account.');
      }
    }

    const updated = await this.userRepo.update(userId, {
      name: dto.name,
      email: dto.email,
      avatar_url: dto.avatar_url,
    });

    if (!updated) {
      throw new NotFoundError('User profile could not be updated.');
    }

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      avatar_url: updated.avatar_url,
      created_at: updated.created_at,
    };
  }
}
