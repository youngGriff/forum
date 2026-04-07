import { PublicUser } from '../entities/User.js';

export type ForumHomeThread = {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: PublicUser;
};
