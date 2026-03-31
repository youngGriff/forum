export type PostSearchRecord = {
  id: string;
  threadId: string;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
  excerpt: string;
  rank: number;
  thread: {
    id: string;
    title: string;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  };
};
