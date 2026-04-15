import { ForumHomeCategory } from './ForumHomeCategory';
import { ForumHomeStats } from './ForumHomeStats';
import { ForumHomeThread } from './ForumHomeThread';

export type ForumHome = {
  pinnedCategories: ForumHomeCategory[];
  recentThreads: ForumHomeThread[];
  trendingThreads: ForumHomeThread[];
  stats: ForumHomeStats;
};
