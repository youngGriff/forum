import { Thread } from '../entities/Thread';
import { PublicUser } from '../entities/User';

export type ThreadSearchResult = Thread & {
  author: PublicUser;
  category: {
    id: string;
    name: string;
    slug: string;
  };
};
