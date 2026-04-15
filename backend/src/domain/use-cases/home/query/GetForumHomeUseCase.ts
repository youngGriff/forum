import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { IPostRepository } from '../../../repositories/IPostRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { ForumHome } from '../../../types/ForumHome';

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export class GetForumHomeUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly threadRepository: IThreadRepository,
    private readonly postRepository: IPostRepository,
  ) {}

  async execute(): Promise<ForumHome> {
    const todayStart = startOfToday();
    const trendingSince = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7);

    const [
      pinnedCategories,
      recentThreads,
      trendingThreads,
      threadsToday,
      postsToday,
      activeCategoriesToday,
      totalCategories,
    ] = await Promise.all([
      this.categoryRepository.findFeatured(4),
      this.threadRepository.findRecent(6),
      this.threadRepository.findTrending({ limit: 6, since: trendingSince }),
      this.threadRepository.countCreatedSince(todayStart),
      this.postRepository.countCreatedSince(todayStart),
      this.threadRepository.countActiveCategoriesSince(todayStart),
      this.categoryRepository.countAll(),
    ]);

    return {
      pinnedCategories,
      recentThreads,
      trendingThreads,
      stats: {
        threadsToday,
        postsToday,
        activeCategoriesToday,
        totalCategories,
        generatedAt: new Date(),
      },
    };
  }
}
