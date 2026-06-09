export type AvatarVariant = 'original' | 'preview' | 'small';

export type AvatarPayload = {
  fileType: number;
  variants: Record<string, string>;
};

export type PublicUser = {
  id: string;
  username: string;
  avatar: AvatarPayload | null;
};

export type Role = 'admin' | 'moderator';

export type ActiveBan = {
  reason: string;
  expiresAt: string | null;
};

export type ReactionType = 'like' | 'heart' | 'fire' | 'thinking' | 'laugh';
export type NotificationType =
  | 'new_post'
  | 'thread_locked'
  | 'quote'
  | 'mention'
  | 'moderation'
  | 'report_received'
  | 'report_resolved'
  | 'reaction';

export type ReactionSummary = {
  counts: Record<ReactionType, number>;
  userReaction: ReactionType | null;
};

export type UserPermissions = {
  isAdmin: boolean;
  moderatorCategoryIds: string[];
};

export type AuthResponse = {
  data: {
    user: PublicUser;
    activeBan: ActiveBan | null;
    permissions: UserPermissions;
  };
};

export type AccountProfileResponse = {
  data: {
    user: {
      id: string;
      email: string;
      username: string;
      avatar: AvatarPayload | null;
      emailVerifiedAt: string | null;
      createdAt: string;
    };
    activeBan: ActiveBan | null;
    permissions: UserPermissions;
  };
};

export type SubscribedThread = {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  updatedAt: string;
  subscribedAt: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: PublicUser;
};

export type AccountSubscriptionsResponse = {
  data: SubscribedThread[];
};

export type SavedPost = {
  id: string;
  threadId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  savedAt: string;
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

export type AccountSavedPostsResponse = {
  data: SavedPost[];
};

export type PublicProfileThread = {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
};

export type PublicProfilePost = {
  id: string;
  threadId: string;
  createdAt: string;
  updatedAt: string;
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

export type PublicUserProfileResponse = {
  data: {
    user: PublicUser & {
      createdAt: string;
    };
    badges: {
      isAdmin: boolean;
      isModerator: boolean;
      moderatorCategoryCount: number;
    };
    recentThreads: PublicProfileThread[];
    recentPosts: PublicProfilePost[];
    stats: {
      threadCount: number;
      postCount: number;
      reactionsReceived: number;
      karma: number;
      reactionBreakdown: Record<ReactionType, number>;
    };
  };
};

export type ActivityCategoryFilter = {
  id: string;
  name: string;
  slug: string;
};

export type PublicUserActivityType = 'threads' | 'posts';

export type PublicUserActivityResponse = {
  data: {
    user: PublicUser & {
      createdAt: string;
    };
    type: PublicUserActivityType;
    categories: ActivityCategoryFilter[];
    items: PublicProfileThread[] | PublicProfilePost[];
    pagination: PaginationMeta;
  };
  meta: {
    type: PublicUserActivityType;
    categoryId: string | null;
  };
};

export type MentionSuggestionResponse = {
  data: PublicUser[];
};

export type ChangePasswordResponse = {
  data: {
    changed: boolean;
  };
};

export type AvatarUploadResponse = {
  data: {
    avatar: AvatarPayload;
  };
};

export type ComposerImageUploadResponse = {
  data: {
    url: string;
    markdown: string;
    altText: string;
  };
};

export type RegisterResponse = {
  data: {
    emailSent: boolean;
  };
};

export type MessageResponse = {
  data: {
    sent: boolean;
    message: string;
  };
};

export type VerifyEmailResponse = {
  data: {
    verified: boolean;
  };
};

export type ResetPasswordResponse = {
  data: {
    reset: boolean;
  };
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  createdAt: string;
  isMuted?: boolean;
};

export type HomeCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  threadCount: number;
};

export type ThreadSummary = {
  id: string;
  title: string;
  categoryId: string;
  authorId: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  deletedAt: string | null;
  deletedBy: string | null;
  createdAt: string;
  updatedAt: string;
  author: PublicUser;
};

export type ThreadSearchResult = ThreadSummary & {
  category: {
    id: string;
    name: string;
    slug: string;
  };
};

export type HomeThread = {
  id: string;
  title: string;
  isPinned: boolean;
  isLocked: boolean;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  author: PublicUser;
};

export type ForumHomeResponse = {
  data: {
    pinnedCategories: HomeCategory[];
    recentThreads: HomeThread[];
    trendingThreads: HomeThread[];
    stats: {
      threadsToday: number;
      postsToday: number;
      activeCategoriesToday: number;
      totalCategories: number;
      generatedAt: string;
    };
  };
};

export type PostSearchResult = {
  id: string;
  threadId: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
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
  author: PublicUser;
};

export type ThreadDetails = ThreadSummary & {
  isSubscribed: boolean;
  isMuted: boolean;
};

export type PostQuote = {
  id: string;
  authorId: string;
  authorUsername: string;
  content: string;
};

export type PostItem = {
  id: string;
  content: string;
  threadId: string;
  authorId: string;
  quoteIds: string[];
  deletedAt: string | null;
  deletedBy: string | null;
  deleteReason: string | null;
  createdAt: string;
  updatedAt: string;
  author: PublicUser;
  quotes: PostQuote[];
  reactions: ReactionSummary;
  isSaved: boolean;
};

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export type Report = {
  id: string;
  reporterId: string;
  postId: string;
  reason: string;
  status: ReportStatus;
  resolvedBy: string | null;
  resolveNote: string | null;
  createdAt: string;
};

export type ReportListItem = Report & {
  category: { id: string; name: string; slug: string };
  thread: { id: string; title: string };
};

export type Ban = {
  id: string;
  userId: string;
  bannedBy: string;
  reason: string;
  expiresAt: string | null;
  createdAt: string;
  revokedAt: string | null;
  revokedBy: string | null;
};

export type ReportDetails = {
  report: Report;
  category: { id: string; name: string; slug: string };
  thread: { id: string; title: string; deletedAt: string | null; deletedBy: string | null };
  post: {
    id: string;
    authorId: string;
    content: string;
    deletedAt: string | null;
    deletedBy: string | null;
    deleteReason: string | null;
  };
  notes: (ReportNote & { author: PublicUser | null })[];
  duplicates: (DuplicateReportHint & { reporter: PublicUser | null })[];
  users: {
    reporter: PublicUser | null;
    postAuthor: PublicUser | null;
    resolvedBy: PublicUser | null;
  };
};

export type ReportNote = {
  id: string;
  reportId: string;
  authorUserId: string;
  note: string;
  createdAt: string;
};

export type DuplicateReportHint = {
  id: string;
  reporterId: string;
  status: ReportStatus;
  reason: string;
  createdAt: string;
};

export type ModerationAuditAction =
  | 'thread_locked'
  | 'thread_unlocked'
  | 'thread_pinned'
  | 'thread_unpinned'
  | 'user_banned'
  | 'user_unbanned'
  | 'role_assigned'
  | 'role_revoked'
  | 'report_resolved'
  | 'report_dismissed'
  | 'report_note_added'
  | 'post_deleted'
  | 'post_restored'
  | 'thread_deleted'
  | 'thread_restored';

export type ModerationAuditLogItem = {
  id: string;
  action: ModerationAuditAction;
  actorUserId: string;
  targetUserId: string | null;
  categoryId: string | null;
  threadId: string | null;
  postId: string | null;
  reportId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: PublicUser | null;
  targetUser: PublicUser | null;
  category: { id: string; name: string; slug: string } | null;
  thread: { id: string; title: string } | null;
  report: { id: string } | null;
};

export type Notification = {
  id: string;
  userId: string;
  type: NotificationType;
  payload: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
};

export type NotificationPreferences = {
  newPost: boolean;
  threadLocked: boolean;
  quote: boolean;
  mention: boolean;
  moderation: boolean;
  reportReceived: boolean;
  reportResolved: boolean;
  reaction: boolean;
};

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
};

export type PaginatedData<T> = {
  items: T[];
  pagination: PaginationMeta;
};

export type PaginatedResponse<T, TMeta = Record<string, never>> = {
  data: PaginatedData<T>;
  meta: TMeta;
};

export type NotificationListResponse = {
  data: PaginatedData<Notification>;
  meta: {
    unreadCount: number;
  };
};

export type NotificationPreferencesResponse = {
  data: NotificationPreferences;
};

export type ModerationAuditListResponse = {
  data: PaginatedData<ModerationAuditLogItem>;
  meta: Record<string, never>;
};

export type ThreadPageResponse = {
  data: {
    thread: ThreadDetails;
    category: Category;
    posts: PostItem[];
    pagination: PaginationMeta;
  };
  meta: Record<string, never>;
};

export type RealtimeMessage =
  | {
      type: 'notification.created';
      payload: {
        userId: string;
        notificationType: NotificationType;
      };
    }
  | {
      type: 'notification.count.updated';
      payload: {
        userId: string;
        count: number;
      };
    }
  | {
      type: 'post.created';
      payload: {
        threadId: string;
        post: PostItem;
      };
    }
  | {
      type: 'post.updated';
      payload: {
        threadId: string;
        post: PostItem;
      };
    }
  | {
      type: 'post.deleted';
      payload: {
        threadId: string;
        postId: string;
        deletedBy: string;
        reason?: string | null;
      };
    }
  | {
      type: 'thread.locked';
      payload: {
        threadId: string;
      };
    }
  | {
      type: 'thread.unlocked';
      payload: {
        threadId: string;
      };
    }
  | {
      type: 'thread.pinned';
      payload: {
        threadId: string;
      };
    }
  | {
      type: 'thread.unpinned';
      payload: {
        threadId: string;
      };
    }
  | {
      type: 'error.global';
      payload: {
        code: string;
        message: string;
      };
    }
  | {
      type: 'error.user';
      payload: {
        userId: string;
        code: string;
        message: string;
      };
    };

export type RealtimeClientMessage =
  | {
      type: 'thread.join';
      payload: {
        threadId: string;
      };
    }
  | {
      type: 'thread.leave';
      payload: {
        threadId: string;
      };
    };

export type ThreadSearchResponse = {
  data: PaginatedData<ThreadSearchResult>;
  meta: {
    query: string;
    category: { id: string; name: string; slug: string } | null;
    author: { id: string; username: string } | null;
    authorUsername: string | null;
    dateFrom: string | null;
    dateTo: string | null;
  };
};

export type PostSearchResponse = {
  data: PaginatedData<PostSearchResult>;
  meta: {
    query: string;
    category: { id: string; name: string; slug: string } | null;
    author: { id: string; username: string } | null;
    authorUsername: string | null;
    dateFrom: string | null;
    dateTo: string | null;
  };
};
