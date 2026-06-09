import { and, asc, eq, ilike, inArray, isNull, sql } from 'drizzle-orm';
import { Db } from '../db';
import { files, users } from '../db/schema';
import { CreateUserDTO, IUserRepository } from '../../domain/repositories/IUserRepository';
import { PublicUser, User } from '../../domain/entities/User';
import { toUserAvatarPayload } from './userAvatarPayload';

export class DrizzleUserRepository implements IUserRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string): Promise<User | null> {
    const rows = await this.db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        passwordHash: users.passwordHash,
        avatarPublicUrl: files.publicUrl,
        avatarFileType: files.type,
        avatarFileId: users.avatarFileId,
        emailVerifiedAt: users.emailVerifiedAt,
        deletedAt: users.deletedAt,
        deletedBy: users.deletedBy,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .limit(1);
    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      email: row.email,
      username: row.username,
      passwordHash: row.passwordHash,
      avatar: toUserAvatarPayload(row.avatarFileType, row.avatarPublicUrl),
      avatarFileId: row.avatarFileId,
      emailVerifiedAt: row.emailVerifiedAt,
      deletedAt: row.deletedAt,
      deletedBy: row.deletedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    const rows = await this.db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        passwordHash: users.passwordHash,
        avatarPublicUrl: files.publicUrl,
        avatarFileType: files.type,
        avatarFileId: users.avatarFileId,
        emailVerifiedAt: users.emailVerifiedAt,
        deletedAt: users.deletedAt,
        deletedBy: users.deletedBy,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(eq(users.email, email), isNull(users.deletedAt)))
      .limit(1);
    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      email: row.email,
      username: row.username,
      passwordHash: row.passwordHash,
      avatar: toUserAvatarPayload(row.avatarFileType, row.avatarPublicUrl),
      avatarFileId: row.avatarFileId,
      emailVerifiedAt: row.emailVerifiedAt,
      deletedAt: row.deletedAt,
      deletedBy: row.deletedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async findByUsername(username: string): Promise<User | null> {
    const rows = await this.db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        passwordHash: users.passwordHash,
        avatarPublicUrl: files.publicUrl,
        avatarFileType: files.type,
        avatarFileId: users.avatarFileId,
        emailVerifiedAt: users.emailVerifiedAt,
        deletedAt: users.deletedAt,
        deletedBy: users.deletedBy,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(eq(users.username, username), isNull(users.deletedAt)))
      .limit(1);
    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      email: row.email,
      username: row.username,
      passwordHash: row.passwordHash,
      avatar: toUserAvatarPayload(row.avatarFileType, row.avatarPublicUrl),
      avatarFileId: row.avatarFileId,
      emailVerifiedAt: row.emailVerifiedAt,
      deletedAt: row.deletedAt,
      deletedBy: row.deletedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async findPublicByIds(ids: string[]): Promise<PublicUser[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.db
      .select({
        id: users.id,
        username: users.username,
        avatarPublicUrl: files.publicUrl,
        avatarFileType: files.type,
      })
      .from(users)
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(inArray(users.id, ids))
      .then((rows) =>
        rows.map((row) => ({
          id: row.id,
          username: row.username,
          avatar: toUserAvatarPayload(row.avatarFileType, row.avatarPublicUrl),
        })),
      );
  }

  async searchPublicByUsernamePrefix(query: string, limit: number): Promise<PublicUser[]> {
    return this.db
      .select({
        id: users.id,
        username: users.username,
        avatarPublicUrl: files.publicUrl,
        avatarFileType: files.type,
      })
      .from(users)
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(isNull(users.deletedAt), ilike(users.username, `${query}%`)))
      .orderBy(sql`char_length(${users.username})`, asc(users.username))
      .limit(limit)
      .then((rows) =>
        rows.map((row) => ({
          id: row.id,
          username: row.username,
          avatar: toUserAvatarPayload(row.avatarFileType, row.avatarPublicUrl),
        })),
      );
  }

  async findPublicByUsernames(usernames: string[]): Promise<PublicUser[]> {
    if (usernames.length === 0) {
      return [];
    }

    return this.db
      .select({
        id: users.id,
        username: users.username,
        avatarPublicUrl: files.publicUrl,
        avatarFileType: files.type,
      })
      .from(users)
      .leftJoin(files, and(eq(users.avatarFileId, files.id), isNull(files.deletedAt)))
      .where(and(inArray(users.username, usernames), isNull(users.deletedAt)))
      .then((rows) =>
        rows.map((row) => ({
          id: row.id,
          username: row.username,
          avatar: toUserAvatarPayload(row.avatarFileType, row.avatarPublicUrl),
        })),
      );
  }

  async create(dto: CreateUserDTO): Promise<User> {
    const rows = await this.db
      .insert(users)
      .values({
        email: dto.email,
        username: dto.username,
        passwordHash: dto.passwordHash,
        avatarFileId: dto.avatarFileId ?? null,
      })
      .returning();
    return {
      ...rows[0],
      avatar: null,
    };
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async updateProfile(
    userId: string,
    patch: { username?: string; avatarFileId?: string | null },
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
