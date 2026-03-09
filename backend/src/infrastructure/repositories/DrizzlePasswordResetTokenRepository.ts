import { and, eq, gt, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { passwordResetTokens } from '../db/schema';
import {
  CreatePasswordResetTokenDTO,
  IPasswordResetTokenRepository,
} from '../../domain/repositories/IPasswordResetTokenRepository';
import { PasswordResetToken } from '../../domain/entities/PasswordResetToken';

export class DrizzlePasswordResetTokenRepository implements IPasswordResetTokenRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreatePasswordResetTokenDTO): Promise<PasswordResetToken> {
    const rows = await this.db
      .insert(passwordResetTokens)
      .values({
        userId: dto.userId,
        tokenHash: dto.tokenHash,
        expiresAt: dto.expiresAt,
      })
      .returning();
    return rows[0];
  }

  async consumeActive(tokenHash: string): Promise<PasswordResetToken | null> {
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(passwordResetTokens)
        .where(
          and(
            eq(passwordResetTokens.tokenHash, tokenHash),
            isNull(passwordResetTokens.usedAt),
            gt(passwordResetTokens.expiresAt, new Date()),
          ),
        )
        .limit(1);

      const token = rows[0];
      if (!token) {
        return null;
      }

      const updated = await tx
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(passwordResetTokens.id, token.id), isNull(passwordResetTokens.usedAt)))
        .returning();

      return updated[0] ?? null;
    });
  }

  async revokeActiveForUser(userId: string): Promise<void> {
    await this.db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  }
}
