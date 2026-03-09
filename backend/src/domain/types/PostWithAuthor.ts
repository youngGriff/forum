import { Post } from '../entities/Post';
import { PublicUser } from '../entities/User';

export type PostWithAuthor = Post & {
  author: PublicUser;
};
