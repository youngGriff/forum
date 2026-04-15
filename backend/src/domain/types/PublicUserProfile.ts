import { PublicUser } from '../entities/User';
import { PublicProfilePost } from './PublicProfilePost';
import { PublicProfileThread } from './PublicProfileThread';
import { UserReputationStats } from './UserReputationStats';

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
