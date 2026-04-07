export type PublicProfilePost = {
  id: string;
  threadId: string;
  createdAt: Date;
  updatedAt: Date;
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
};
