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
  | 'post_deleted'
  | 'thread_deleted';

export type ModerationAuditMetadata = Record<string, unknown>;

export type ModerationAuditLog = {
  id: string;
  action: ModerationAuditAction;
  actorUserId: string;
  targetUserId: string | null;
  categoryId: string | null;
  threadId: string | null;
  postId: string | null;
  reportId: string | null;
  metadata: ModerationAuditMetadata;
  createdAt: Date;
};
