import { IPermissionService } from '../../domain/services/IPermissionService';
import { UserRole } from '../../domain/entities/UserRole';
import { Post } from '../../domain/entities/Post';
import { Thread } from '../../domain/entities/Thread';

export class PermissionService implements IPermissionService {
  isAdmin(roles: UserRole[]): boolean {
    return roles.some((r) => r.role === 'admin' && r.categoryId === null);
  }

  isModeratorOf(roles: UserRole[], categoryId: string): boolean {
    if (this.isAdmin(roles)) return true;
    return roles.some((r) => r.role === 'moderator' && r.categoryId === categoryId);
  }

  canDeletePost(roles: UserRole[], post: Post, categoryId: string): boolean {
    if (this.isAdmin(roles)) return true;
    if (post.authorId) {
      // Author check is handled by caller (needs requesterId), moderators/admins here.
    }
    return this.isModeratorOf(roles, categoryId);
  }

  canEditPost(_roles: UserRole[], _post: Post): boolean {
    // Authors only, enforced in use-case based on requesterId.
    return false;
  }

  canLockThread(roles: UserRole[], categoryId: string): boolean {
    return this.isModeratorOf(roles, categoryId);
  }

  canPinThread(roles: UserRole[], categoryId: string): boolean {
    return this.isModeratorOf(roles, categoryId);
  }

  canBanUser(roles: UserRole[]): boolean {
    return this.isAdmin(roles);
  }

  canAssignModerator(roles: UserRole[]): boolean {
    return this.isAdmin(roles);
  }

  // Not in interface, used by moderation MVP.
  canDeleteThread(roles: UserRole[], thread: Thread): boolean {
    if (this.isAdmin(roles)) return true;
    return this.isModeratorOf(roles, thread.categoryId);
  }
}

