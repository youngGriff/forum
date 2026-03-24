import { Category } from '../entities/Category';
import { PostWithMeta } from './PostWithMeta';
import { ThreadWithAuthor } from './ThreadWithAuthor';

export type ThreadPage = {
  thread: ThreadWithAuthor & {
    isSubscribed: boolean;
  };
  category: Category;
  posts: PostWithMeta[];
};
