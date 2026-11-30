import { IUserRepository } from '../../interfaces/IUserRepository';
import { NotFoundError } from '../../../shared/error';

export interface UserProfileDTO {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at: Date;
}

export class GetUserProfileUseCase {
  constructor(private userRepo: IUserRepository) { }

  public async execute(userId: string): Promise<UserProfileDTO> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found.');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar_url: user.avatar_url,
      created_at: user.created_at,
    };
  }
}
