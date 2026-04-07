import { PublicUser } from '../entities/User.js';
import { Pagination } from './Pagination.js';
import { ActivityCategoryFilter } from './ActivityCategoryFilter.js';
import { PublicProfilePost } from './PublicProfilePost.js';
import { PublicProfileThread } from './PublicProfileThread.js';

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
