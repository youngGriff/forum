import { PublicUser } from '../entities/User';
import { PostSearchRecord } from './PostSearchRecord';

export type PostSearchMatch = PostSearchRecord & {
  author: PublicUser;
};
