import { UserRole } from '../entities/UserRole';
import { Post } from '../entities/Post';

export interface IPermissionService {
  isAdmin(roles: UserRole[]): boolean;
  isModeratorOf(roles: UserRole[], categoryId: string): boolean;
  canDeletePost(roles: UserRole[], post: Post, categoryId: string): boolean;
  canEditPost(roles: UserRole[], post: Post): boolean;
  canLockThread(roles: UserRole[], categoryId: string): boolean;
  canPinThread(roles: UserRole[], categoryId: string): boolean;
  canBanUser(roles: UserRole[]): boolean;
  canAssignModerator(roles: UserRole[]): boolean;
}
