import { UnauthorizedError } from '../../../errors';
import { IPasswordResetTokenRepository } from '../../../repositories/IPasswordResetTokenRepository';
import { IRefreshTokenRepository } from '../../../repositories/IRefreshTokenRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IOneTimeTokenService } from '../../../services/IOneTimeTokenService';
import { IPasswordHasher } from '../../../services/IPasswordHasher';
import { ApplicationError } from '../../../ApplicationError';

export type ResetPasswordInput = {
  token: string;
  password: string;
};

export class ResetPasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordResetTokenRepository: IPasswordResetTokenRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly oneTimeTokenService: IOneTimeTokenService,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const tokenHash = this.oneTimeTokenService.hash(input.token);
    const token = await this.passwordResetTokenRepository.consumeActive(tokenHash);
    if (!token) {
      throw new UnauthorizedError(
        ApplicationError.INVALID_TOKEN,
        'Reset token is invalid or expired',
      );
    }

    const user = await this.userRepository.findById(token.userId);
    if (!user) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid reset token');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    await this.userRepository.updatePassword(user.id, passwordHash);
    await this.refreshTokenRepository.revokeAllForUser(user.id);
    await this.passwordResetTokenRepository.revokeActiveForUser(user.id);
  }
}
