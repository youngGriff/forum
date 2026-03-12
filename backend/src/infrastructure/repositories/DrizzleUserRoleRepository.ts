import { and, eq, isNull, or } from 'drizzle-orm';
import { Db } from '../db';
import { userRoles } from '../db/schema';
import { IUserRoleRepository } from '../../domain/repositories/IUserRoleRepository';
import { Role, UserRole } from '../../domain/entities/UserRole';

export class DrizzleUserRoleRepository implements IUserRoleRepository {
  constructor(private readonly db: Db) {}

  async findByUserId(userId: string): Promise<UserRole[]> {
    return this.db.select().from(userRoles).where(eq(userRoles.userId, userId));
  }

  async findModeratorIdsForCategory(categoryId: string): Promise<string[]> {
    const rows = await this.db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(
        or(
          and(eq(userRoles.role, 'moderator'), eq(userRoles.categoryId, categoryId)),
          and(eq(userRoles.role, 'admin'), isNull(userRoles.categoryId)),
        ),
      );

    return Array.from(new Set(rows.map((row) => row.userId)));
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
