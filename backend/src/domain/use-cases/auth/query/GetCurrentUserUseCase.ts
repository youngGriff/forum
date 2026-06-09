import { NotFoundError } from '../../../errors';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { UserAvatarPayload } from '../../../entities/User';

export type CurrentUserResult = {
  user: {
    id: string;
    username: string;
    avatar: UserAvatarPayload | null;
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

export class GetCurrentUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly banRepository: IBanRepository,
    private readonly userRoleRepository: IUserRoleRepository,
  ) {}

  async execute(userId: string): Promise<CurrentUserResult> {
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
        username: user.username,
        avatar: user.avatar,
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
