import { UnauthorizedError } from '../../../errors';
import { IEmailVerificationTokenRepository } from '../../../repositories/IEmailVerificationTokenRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IOneTimeTokenService } from '../../../services/IOneTimeTokenService';
import { ApplicationError } from '../../../ApplicationError';

export type VerifyEmailInput = { token: string };

export class VerifyEmailUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly emailVerificationTokenRepository: IEmailVerificationTokenRepository,
    private readonly oneTimeTokenService: IOneTimeTokenService,
  ) {}

  async execute(input: VerifyEmailInput): Promise<void> {
    const tokenHash = this.oneTimeTokenService.hash(input.token);
    const token = await this.emailVerificationTokenRepository.consumeActive(tokenHash);
    if (!token) {
      throw new UnauthorizedError(
        ApplicationError.INVALID_TOKEN,
        'Verification token is invalid or expired',
      );
    }

    await this.userRepository.markEmailVerified(token.userId);
    await this.emailVerificationTokenRepository.revokeActiveForUser(token.userId);
  }
}
