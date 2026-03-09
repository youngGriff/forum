import { Category } from '../entities/Category';
import { PostWithAuthor } from './PostWithAuthor';
import { ThreadWithAuthor } from './ThreadWithAuthor';

export type ThreadPage = {
  thread: ThreadWithAuthor;
  category: Category;
  posts: PostWithAuthor[];
};
