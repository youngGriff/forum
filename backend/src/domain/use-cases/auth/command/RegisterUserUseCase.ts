import { ConflictError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IPasswordHasher } from '../../../services/IPasswordHasher';
import { IEmailVerificationTokenRepository } from '../../../repositories/IEmailVerificationTokenRepository';
import { IOneTimeTokenService } from '../../../services/IOneTimeTokenService';
import { IEmailService } from '../../../services/IEmailService';
import { ApplicationError } from '../../../ApplicationError';

export type RegisterInput = {
  email: string;
  username: string;
  password: string;
};

export type RegisterResult = { emailSent: true };

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly emailVerificationTokenRepository: IEmailVerificationTokenRepository,
    private readonly oneTimeTokenService: IOneTimeTokenService,
    private readonly emailService: IEmailService,
    private readonly frontendUrl: string,
  ) {}

  async execute(input: RegisterInput): Promise<RegisterResult> {
    const existingByEmail = await this.userRepository.findByEmail(input.email);
    if (existingByEmail) {
      throw new ConflictError(ApplicationError.EMAIL_TAKEN, 'Email already taken');
    }
    const existingByUsername = await this.userRepository.findByUsername(input.username);
    if (existingByUsername) {
      throw new ConflictError(ApplicationError.USERNAME_TAKEN, 'Username already taken');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.userRepository.create({
      email: input.email,
      username: input.username,
      passwordHash,
    });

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

    return {
      emailSent: true,
    };
  }
}
