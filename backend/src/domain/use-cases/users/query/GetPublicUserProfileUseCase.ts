import { NotFoundError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IReactionRepository } from '../../../repositories/IReactionRepository';
import { PublicUserProfile } from '../../../types/PublicUserProfile';

export class GetPublicUserProfileUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly postRepository: IPostRepository,
    private readonly reactionRepository: IReactionRepository,
  ) {}

  async execute(username: string): Promise<PublicUserProfile> {
    const user = await this.userRepository.findByUsername(username);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const [roles, recentThreads, recentPosts, threadCount, postCount, reactionStats] =
      await Promise.all([
        this.userRoleRepository.findByUserId(user.id),
        this.threadRepository.findRecentByAuthor(user.id, 5),
        this.postRepository.findRecentByAuthor(user.id, 8),
        this.threadRepository.countByAuthor(user.id),
        this.postRepository.countByAuthor(user.id),
        this.reactionRepository.getReceivedStats(user.id),
      ]);

    const moderatorCategoryCount = roles.filter((role) => role.role === 'moderator').length;

    return {
      user: {
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
      badges: {
        isAdmin: roles.some((role) => role.role === 'admin'),
        isModerator: moderatorCategoryCount > 0,
        moderatorCategoryCount,
      },
      recentThreads,
      recentPosts,
      stats: {
        threadCount,
        postCount,
        reactionsReceived: reactionStats.reactionsReceived,
        karma: reactionStats.karma,
        reactionBreakdown: reactionStats.reactionBreakdown,
      },
    };
  }
}
