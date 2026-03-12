import { UserRole, Role } from '../entities/UserRole';

export interface IUserRoleRepository {
  findByUserId(userId: string): Promise<UserRole[]>;
  findModeratorIdsForCategory(categoryId: string): Promise<string[]>;
  assignRole(userId: string, role: Role, categoryId?: string | null): Promise<UserRole>;
  revokeRole(userId: string, role: Role, categoryId?: string | null): Promise<void>;
}
