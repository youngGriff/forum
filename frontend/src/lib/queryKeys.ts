export const queryKeys = {
  home: {
    forum: () => ['home', 'forum'] as const,
  },
  threads: {
    byCategory: (slug: string, page: number) => ['threads', slug, page] as const,
    all: (slug: string) => ['threads', slug] as const,
    search: (
      query: string,
      categoryId: string,
      authorUsername: string,
      dateFrom: string,
      dateTo: string,
      page: number,
    ) => ['threads', 'search', query, categoryId, authorUsername, dateFrom, dateTo, page] as const,
  },
  posts: {
    byThread: (threadId: string, page: number) => ['posts', threadId, page] as const,
    all: (threadId: string) => ['posts', threadId] as const,
    search: (
      query: string,
      categoryId: string,
      authorUsername: string,
      dateFrom: string,
      dateTo: string,
      page: number,
    ) => ['posts', 'search', query, categoryId, authorUsername, dateFrom, dateTo, page] as const,
  },
  notifications: {
    list: (page: number) => ['notifications', page] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
    preferences: () => ['notifications', 'preferences'] as const,
  },
  account: {
    profile: () => ['account', 'profile'] as const,
    savedPosts: (limit: number) => ['account', 'saved-posts', limit] as const,
    savedPostsAll: () => ['account', 'saved-posts'] as const,
    subscriptions: (limit: number) => ['account', 'subscriptions', limit] as const,
    subscriptionsAll: () => ['account', 'subscriptions'] as const,
  },
  users: {
    profile: (username: string) => ['users', 'profile', username] as const,
    activity: (username: string, type: string, categoryId: string, page: number) =>
      ['users', 'activity', username, type, categoryId, page] as const,
  },
  moderation: {
    audit: (
      action: string,
      categoryId: string,
      reportId: string,
      threadId: string,
      targetUserId: string,
      page: number,
      limit: number,
    ) =>
      [
        'moderation',
        'audit',
        action,
        categoryId,
        reportId,
        threadId,
        targetUserId,
        page,
        limit,
      ] as const,
  },
};
