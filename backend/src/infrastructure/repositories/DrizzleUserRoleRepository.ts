import { and, eq, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { userRoles } from '../db/schema';
import { IUserRoleRepository } from '../../domain/repositories/IUserRoleRepository';
import { Role, UserRole } from '../../domain/entities/UserRole';

export class DrizzleUserRoleRepository implements IUserRoleRepository {
  constructor(private readonly db: Db) {}

  async findByUserId(userId: string): Promise<UserRole[]> {
    return this.db.select().from(userRoles).where(eq(userRoles.userId, userId));
  }

  async assignRole(userId: string, role: Role, categoryId?: string | null): Promise<UserRole> {
    const rows = await this.db
      .insert(userRoles)
      .values({
        userId,
        role,
        categoryId: categoryId ?? null,
      })
      .returning();
    return rows[0];
  }

  async revokeRole(userId: string, role: Role, categoryId?: string | null): Promise<void> {
    if (categoryId == null) {
      await this.db
        .delete(userRoles)
        .where(
          and(eq(userRoles.userId, userId), eq(userRoles.role, role), isNull(userRoles.categoryId)),
        );
      return;
    }
    await this.db
      .delete(userRoles)
      .where(
        and(
          eq(userRoles.userId, userId),
          eq(userRoles.role, role),
          eq(userRoles.categoryId, categoryId),
        ),
      );
  }
}
