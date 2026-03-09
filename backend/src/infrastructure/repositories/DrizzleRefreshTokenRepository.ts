import { and, eq, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { refreshTokens } from '../db/schema';
import {
  CreateRefreshTokenDTO,
  IRefreshTokenRepository,
} from '../../domain/repositories/IRefreshTokenRepository';
import { RefreshToken } from '../../domain/entities/RefreshToken';

export class DrizzleRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateRefreshTokenDTO): Promise<RefreshToken> {
    const rows = await this.db
      .insert(refreshTokens)
      .values({
        userId: dto.userId,
        tokenHash: dto.tokenHash,
        expiresAt: dto.expiresAt,
      })
      .returning();
    return rows[0];
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const rows = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    return rows[0] ?? null;
  }

  async revoke(tokenHash: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  }

  async rotate(oldTokenHash: string, nextToken: CreateRefreshTokenDTO): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.tokenHash, oldTokenHash));
      await tx.insert(refreshTokens).values({
        userId: nextToken.userId,
        tokenHash: nextToken.tokenHash,
        expiresAt: nextToken.expiresAt,
      });
    });
  }
}
