import { AppError, UnauthorizedError } from '../../../errors';
import { PublicUser, User } from '../../../entities/User';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IRefreshTokenRepository } from '../../../repositories/IRefreshTokenRepository';
import { IRefreshTokenService } from '../../../services/IRefreshTokenService';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { ApplicationError } from '../../../ApplicationError';

export type RefreshSessionInput = {
  refreshToken: string;
};

export type RefreshSessionResult = {
  user: PublicUser;
  refreshToken: string;
  activeBan: { reason: string; expiresAt: Date | null } | null;
};

export class RefreshSessionUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly banRepository: IBanRepository,
    private readonly refreshTokenService: IRefreshTokenService,
    private readonly refreshTokenTtlDays: number,
  ) {}

  async execute(input: RefreshSessionInput): Promise<RefreshSessionResult> {
    const tokenHash = this.refreshTokenService.hash(input.refreshToken);
    const stored = await this.refreshTokenRepository.findByTokenHash(tokenHash);
    if (!stored) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid refresh token');
    }
    if (stored.revokedAt) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid refresh token');
    }
    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedError(ApplicationError.INVALID_TOKEN, 'Invalid refresh token');
    }

    const user = await this.userRepository.findById(stored.userId);
    if (!user) {
      throw new UnauthorizedError(ApplicationError.UNAUTHORIZED, 'Invalid refresh token');
    }
    if (!user.emailVerifiedAt) {
      throw new AppError(
        ApplicationError.EMAIL_NOT_VERIFIED,
        'Please verify your email before logging in',
      );
    }

    const activeBan = await this.banRepository.findActiveByUserId(user.id);

    const generated = this.refreshTokenService.generate(this.refreshTokenTtlDays);
    await this.refreshTokenRepository.rotate(stored.tokenHash, {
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
