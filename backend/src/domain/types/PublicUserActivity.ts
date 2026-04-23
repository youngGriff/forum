import { PublicUser } from '../entities/User';
import { PaginatedResult } from './Pagination';
import { ActivityCategoryFilter } from './ActivityCategoryFilter';
import { PublicProfilePost } from './PublicProfilePost';
import { PublicProfileThread } from './PublicProfileThread';

export type PublicUserActivityType = 'threads' | 'posts';

export type PublicUserActivity = {
  user: PublicUser & {
    createdAt: Date;
  };
  type: PublicUserActivityType;
  categories: ActivityCategoryFilter[];
  items: PaginatedResult<PublicProfileThread> | PaginatedResult<PublicProfilePost>;
};
