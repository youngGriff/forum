import { PostWithMeta } from './PostWithMeta';
import { PublicUser } from '../entities/User';
import { ReactionType } from '../entities/Reaction';

export type WsMessage =
  | { type: 'new_post'; threadId: string; post?: PostWithMeta }
  | { type: 'thread_locked'; threadId: string }
  | { type: 'quote'; postId: string; threadId: string; quotedBy?: PublicUser; quotedById?: string }
  | {
      type: 'moderation';
      action: 'banned' | 'unbanned' | 'post_deleted';
      reason: string;
      expiresAt?: Date;
    }
  | {
      type: 'reaction';
      postId: string;
      threadId: string;
      reactorId: string;
      reactionType: ReactionType;
    }
  | {
      type: 'mention';
      postId: string;
      threadId: string;
      mentionedById: string;
    }
  | { type: 'report_received'; reportId: string }
  | { type: 'report_resolved'; reportId: string; outcome: 'resolved' | 'dismissed' }
  | { type: 'notification_count'; count: number };
