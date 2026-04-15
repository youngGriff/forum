import { ConflictError, NotFoundError, ValidationError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { ApplicationError } from '../../../ApplicationError';

export type UpdateAccountProfileInput = {
  userId: string;
  username?: string;
};

export class UpdateAccountProfileUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(input: UpdateAccountProfileInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const username = input.username?.trim();

    const patch: { username?: string; } = {};

    if (username !== undefined) {
      if (username.length < 3 || username.length > 50) {
        throw new ValidationError(
          ApplicationError.VALIDATION_ERROR,
          'Username must be between 3 and 50 characters',
        );
      }

      if (username !== user.username) {
        const existingByUsername = await this.userRepository.findByUsername(username);
        if (existingByUsername && existingByUsername.id !== user.id) {
          throw new ConflictError(ApplicationError.USERNAME_TAKEN, 'Username already taken');
        }
        patch.username = username;
      }
    }

    if (Object.keys(patch).length === 0) {
      return;
    }

    await this.userRepository.updateProfile(user.id, patch);
  }
}
