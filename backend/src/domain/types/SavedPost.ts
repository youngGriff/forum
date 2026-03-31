import { PublicUser } from '../entities/User';

export type SavedPost = {
  id: string;
  threadId: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
  savedAt: Date;
  excerpt: string;
  thread: {
    id: string;
    title: string;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: PublicUser;
};
