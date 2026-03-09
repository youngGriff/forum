export type Thread = {
  id: string;
  title: string;
  categoryId: string;
  authorId: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};
