import { Response } from 'express';
import { AuthenticatedRequest } from '../../framework/types';
import { RegisterUserUseCase } from '../../application/usecases/auth/RegisterUserUseCase';
import { LoginUserUseCase } from '../../application/usecases/auth/LoginUserUseCase';
import { ForgotPasswordUseCase } from '../../application/usecases/auth/ForgotPasswordUseCase';
import { ResetPasswordUseCase } from '../../application/usecases/auth/ResetPasswordUseCase';

export class AuthController {
  constructor(
    private registerUseCase: RegisterUserUseCase,
    private loginUseCase: LoginUserUseCase,
    private forgotPasswordUseCase: ForgotPasswordUseCase,
    private resetPasswordUseCase: ResetPasswordUseCase
  ) {}

  public register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const result = await this.registerUseCase.execute(req.body);
    res.status(201).json({
      success: true,
      data: result,
    });
  };

  public login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const result = await this.loginUseCase.execute(req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  };

  public forgotPassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const result = await this.forgotPasswordUseCase.execute(req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  };

  public resetPassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const result = await this.resetPasswordUseCase.execute(req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  };
}
