import { NotFoundError, ValidationError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IPasswordHasher } from '../../../services/IPasswordHasher';
import { IRefreshTokenRepository } from '../../../repositories/IRefreshTokenRepository';
import { ApplicationError } from '../../../ApplicationError';

export type ChangePasswordInput = {
  userId: string;
  currentPassword: string;
  newPassword: string;
};

export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
  ) {}

  async execute(input: ChangePasswordInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const isValid = await this.passwordHasher.compare(input.currentPassword, user.passwordHash);
    if (!isValid) {
      throw new ValidationError(
        ApplicationError.VALIDATION_ERROR,
        'Current password is incorrect',
      );
    }

    if (input.currentPassword === input.newPassword) {
      throw new ValidationError(
        ApplicationError.VALIDATION_ERROR,
        'New password must be different from the current password',
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.newPassword);
    await this.userRepository.updatePassword(user.id, passwordHash);
    await this.refreshTokenRepository.revokeAllForUser(user.id);
  }
}
