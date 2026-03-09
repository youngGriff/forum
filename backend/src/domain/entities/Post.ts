export type Post = {
  id: string;
  content: string;
  threadId: string;
  authorId: string;
  quoteIds: string[];
  deletedAt: Date | null;
  deletedBy: string | null;
  deleteReason: string | null;
  createdAt: Date;
  updatedAt: Date;
};
