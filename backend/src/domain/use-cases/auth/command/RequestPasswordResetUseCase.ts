import { IUserRepository } from '../../../repositories/IUserRepository';
import { IPasswordResetTokenRepository } from '../../../repositories/IPasswordResetTokenRepository';
import { IOneTimeTokenService } from '../../../services/IOneTimeTokenService';
import { IEmailService } from '../../../services/IEmailService';

export type RequestPasswordResetInput = { email: string };

export class RequestPasswordResetUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordResetTokenRepository: IPasswordResetTokenRepository,
    private readonly oneTimeTokenService: IOneTimeTokenService,
    private readonly emailService: IEmailService,
    private readonly frontendUrl: string,
  ) {}

  async execute(input: RequestPasswordResetInput): Promise<void> {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      return;
    }

    const generated = this.oneTimeTokenService.generate(15);
    await this.passwordResetTokenRepository.revokeActiveForUser(user.id);
    await this.passwordResetTokenRepository.create({
      userId: user.id,
      tokenHash: generated.hash,
      expiresAt: generated.expiresAt,
    });
    const resetUrl = `${this.frontendUrl.replace(/\/$/, '')}/reset-password?token=${generated.raw}`;
    await this.emailService.sendPasswordReset({
      email: user.email,
      username: user.username,
      resetUrl,
    });
  }
}
