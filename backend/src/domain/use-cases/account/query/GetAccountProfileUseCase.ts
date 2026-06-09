import { NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { UserAvatarPayload } from '../../../entities/User';

export type AccountProfileResult = {
  user: {
    id: string;
    email: string;
    username: string;
    avatar: UserAvatarPayload | null;
    emailVerifiedAt: Date | null;
    createdAt: Date;
  };
  activeBan: {
    reason: string;
    expiresAt: Date | null;
  } | null;
  permissions: {
    isAdmin: boolean;
    moderatorCategoryIds: string[];
  };
};

export class GetAccountProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
    private readonly userRoleRepository: IUserRoleRepository,
  ) {}

  async execute(userId: string): Promise<AccountProfileResult> {
    const [user, activeBan, roles] = await Promise.all([
      this.userRepository.findById(userId),
      this.banRepository.findActiveByUserId(userId),
      this.userRoleRepository.findByUserId(userId),
    ]);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        emailVerifiedAt: user.emailVerifiedAt,
        createdAt: user.createdAt,
      },
      activeBan: activeBan
        ? {
            reason: activeBan.reason,
            expiresAt: activeBan.expiresAt,
          }
        : null,
      permissions: {
        isAdmin: roles.some((role) => role.role === 'admin' && role.categoryId === null),
        moderatorCategoryIds: Array.from(
          new Set(
            roles
              .filter((role) => role.role === 'moderator' && role.categoryId !== null)
              .map((role) => role.categoryId as string),
          ),
        ),
      },
    };
  }
}
