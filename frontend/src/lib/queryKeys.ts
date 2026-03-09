export const queryKeys = {
  threads: {
    byCategory: (slug: string, page: number) => ['threads', slug, page] as const,
    all: (slug: string) => ['threads', slug] as const,
  },
  posts: {
    byThread: (threadId: string, page: number) => ['posts', threadId, page] as const,
    all: (threadId: string) => ['posts', threadId] as const,
  },
  notifications: {
    list: (page: number) => ['notifications', page] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
  },
};
