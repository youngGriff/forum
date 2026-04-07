import { PublicUser } from '../entities/User.js';
import { PublicProfilePost } from './PublicProfilePost.js';
import { PublicProfileThread } from './PublicProfileThread.js';
import { UserReputationStats } from './UserReputationStats.js';

export type PublicUserProfile = {
  user: PublicUser & {
    createdAt: Date;
  };
  badges: {
    isAdmin: boolean;
    isModerator: boolean;
    moderatorCategoryCount: number;
  };
  recentThreads: PublicProfileThread[];
  recentPosts: PublicProfilePost[];
  stats: UserReputationStats;
};
