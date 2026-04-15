import { PublicUser } from '../entities/User';
import { Pagination } from './Pagination';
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
  items: PublicProfileThread[] | PublicProfilePost[];
  pagination: Pagination & {
    total: number;
  };
};
