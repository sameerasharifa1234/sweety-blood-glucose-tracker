import { IUserRepository } from '../../interfaces/IUserRepository';
import { IStorageService } from '../../interfaces/IStorageService';
import { NotFoundError, BadRequestError } from '../../../shared/error';

export interface UploadAvatarDTO {
  userId: string;
  image: string; // base64 string or data-uri
  contentType?: string;
}

export class UploadAvatarUseCase {
  constructor(
    private userRepo: IUserRepository,
    private storageService: IStorageService
  ) {}

  public async execute(dto: UploadAvatarDTO): Promise<{ avatar_url: string }> {
    const { userId, image, contentType } = dto;

    if (!image) {
      throw new BadRequestError('Image data is required.');
    }

    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found.');
    }

    const avatarUrl = await this.storageService.uploadAvatar(userId, image, contentType);

    await this.userRepo.update(userId, { avatar_url: avatarUrl });

    return { avatar_url: avatarUrl };
  }
}
