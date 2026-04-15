import { AppError, ValidationError } from '../../../errors';
import { PublicUser, User } from '../../../entities/User';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IPasswordHasher } from '../../../services/IPasswordHasher';
import { IRefreshTokenRepository } from '../../../repositories/IRefreshTokenRepository';
import { IRefreshTokenService } from '../../../services/IRefreshTokenService';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { ApplicationError } from '../../../ApplicationError';

export type LoginInput = {
  email: string;
  password: string;
};

export type LoginResult = {
  user: PublicUser;
  refreshToken: string;
  activeBan: { reason: string; expiresAt: Date | null } | null;
};

export class LoginUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly banRepository: IBanRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly refreshTokenService: IRefreshTokenService,
    private readonly refreshTokenTtlDays: number,
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Invalid email or password');
    }

    const isValid = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new ValidationError(ApplicationError.VALIDATION_ERROR, 'Invalid email or password');
    }
    if (!user.emailVerifiedAt) {
      throw new AppError(
        ApplicationError.EMAIL_NOT_VERIFIED,
        'Please verify your email before logging in',
      );
    }

    const activeBan = await this.banRepository.findActiveByUserId(user.id);

    const generated = this.refreshTokenService.generate(this.refreshTokenTtlDays);
    await this.refreshTokenRepository.create({
      userId: user.id,
      tokenHash: generated.hash,
      expiresAt: generated.expiresAt,
    });

    return {
      user: toPublicUser(user),
      refreshToken: generated.raw,
      activeBan: activeBan
        ? { reason: activeBan.reason, expiresAt: activeBan.expiresAt ?? null }
        : null,
    };
  }
}

const toPublicUser = (user: User): PublicUser => ({
  id: user.id,
  username: user.username,
  avatarUrl: user.avatarUrl,
});
