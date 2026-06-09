import { PublicUser } from '../entities/User';

export type SubscribedThread = {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  updatedAt: Date;
  subscribedAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: PublicUser;
};
