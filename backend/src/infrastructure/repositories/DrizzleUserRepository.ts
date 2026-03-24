import { and, eq, inArray, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { users } from '../db/schema';
import { CreateUserDTO, IUserRepository } from '../../domain/repositories/IUserRepository';
import { PublicUser, User } from '../../domain/entities/User';

export class DrizzleUserRepository implements IUserRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string): Promise<User | null> {
    const rows = await this.db
      .select()
      .from(users)
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const rows = await this.db
      .select()
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const rows = await this.db
      .select()
      .from(users)
      .where(and(eq(users.username, username), isNull(users.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async findPublicByIds(ids: string[]): Promise<PublicUser[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.db
      .select({
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .where(inArray(users.id, ids));
  }

  async create(dto: CreateUserDTO): Promise<User> {
    const rows = await this.db
      .insert(users)
      .values({
        email: dto.email,
        username: dto.username,
        passwordHash: dto.passwordHash,
        avatarUrl: dto.avatarUrl ?? null,
      })
      .returning();
    return rows[0];
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async updateProfile(
    userId: string,
    patch: { username?: string; avatarUrl?: string | null },
  ): Promise<void> {
    await this.db
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async softDelete(userId: string, deletedBy: string): Promise<void> {
    await this.db
      .update(users)
      .set({ deletedAt: new Date(), deletedBy, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }
}
