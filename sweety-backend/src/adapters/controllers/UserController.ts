import { Response } from 'express';
import { AuthenticatedRequest } from '../../framework/types';
import { GetUserProfileUseCase } from '../../application/usecases/user/GetUserProfileUseCase';
import { UpdateUserProfileUseCase } from '../../application/usecases/user/UpdateUserProfileUseCase';
import { UploadAvatarUseCase } from '../../application/usecases/user/UploadAvatarUseCase';
import { UnauthorizedError } from '../../shared/error';

export class UserController {
  constructor(
    private getProfileUseCase: GetUserProfileUseCase,
    private updateProfileUseCase: UpdateUserProfileUseCase,
    private uploadAvatarUseCase: UploadAvatarUseCase
  ) {}

  public getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const profile = await this.getProfileUseCase.execute(req.user.id);
    res.status(200).json({
      success: true,
      data: profile,
    });
  };

  public updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const updated = await this.updateProfileUseCase.execute(req.user.id, req.body);
    res.status(200).json({
      success: true,
      data: updated,
    });
  };

  public uploadAvatar = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) throw new UnauthorizedError();
    const result = await this.uploadAvatarUseCase.execute({
      userId: req.user.id,
      image: req.body.image,
      contentType: req.body.contentType,
    });
    res.status(200).json({
      success: true,
      data: result,
    });
  };
}
