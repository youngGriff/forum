import { Thread } from '../entities/Thread';
import { PublicUser } from '../entities/User';

export type ThreadWithAuthor = Thread & {
  author: PublicUser;
};
