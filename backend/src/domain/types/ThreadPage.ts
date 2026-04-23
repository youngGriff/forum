import { Category } from '../entities/Category';
import { Pagination } from './Pagination';
import { PostWithMeta } from './PostWithMeta';
import { ThreadWithAuthor } from './ThreadWithAuthor';

export type ThreadPage = {
  thread: ThreadWithAuthor & {
    isSubscribed: boolean;
    isMuted: boolean;
  };
  category: Category;
  posts: PostWithMeta[];
  pagination: Pagination & {
    total: number;
  };
};
