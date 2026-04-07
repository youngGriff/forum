import { ForumHomeCategory } from './ForumHomeCategory.js';
import { ForumHomeStats } from './ForumHomeStats.js';
import { ForumHomeThread } from './ForumHomeThread.js';

export type ForumHome = {
  pinnedCategories: ForumHomeCategory[];
  recentThreads: ForumHomeThread[];
  trendingThreads: ForumHomeThread[];
  stats: ForumHomeStats;
};
