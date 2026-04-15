import { IUserRepository } from '../../../repositories/IUserRepository';
import { IEmailVerificationTokenRepository } from '../../../repositories/IEmailVerificationTokenRepository';
import { IOneTimeTokenService } from '../../../services/IOneTimeTokenService';
import { IEmailService } from '../../../services/IEmailService';

export type ResendVerificationEmailInput = { email: string };

export class ResendVerificationEmailUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly emailVerificationTokenRepository: IEmailVerificationTokenRepository,
    private readonly oneTimeTokenService: IOneTimeTokenService,
    private readonly emailService: IEmailService,
    private readonly frontendUrl: string,
  ) {}

  async execute(input: ResendVerificationEmailInput): Promise<void> {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user || user.emailVerifiedAt) {
      return;
    }

    const generated = this.oneTimeTokenService.generate(60 * 24);
    await this.emailVerificationTokenRepository.revokeActiveForUser(user.id);
    await this.emailVerificationTokenRepository.create({
      userId: user.id,
      tokenHash: generated.hash,
      expiresAt: generated.expiresAt,
    });
    const verificationUrl = `${this.frontendUrl.replace(/\/$/, '')}/verify-email?token=${generated.raw}`;
    await this.emailService.sendEmailVerification({
      email: user.email,
      username: user.username,
      verificationUrl,
    });
  }
}
