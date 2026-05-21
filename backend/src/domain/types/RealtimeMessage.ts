import { PostWithMeta } from './PostWithMeta';
import { NotificationType } from './NotificationPreferences';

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
        post: PostWithMeta;
      };
    }
  | {
      type: 'post.updated';
      payload: {
        threadId: string;
        post: PostWithMeta;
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
