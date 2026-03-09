import { and, eq, gt, isNull } from 'drizzle-orm';
import { Db } from '../db';
import { emailVerificationTokens } from '../db/schema';
import {
  CreateEmailVerificationTokenDTO,
  IEmailVerificationTokenRepository,
} from '../../domain/repositories/IEmailVerificationTokenRepository';
import { EmailVerificationToken } from '../../domain/entities/EmailVerificationToken';

export class DrizzleEmailVerificationTokenRepository implements IEmailVerificationTokenRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateEmailVerificationTokenDTO): Promise<EmailVerificationToken> {
    const rows = await this.db
      .insert(emailVerificationTokens)
      .values({
        userId: dto.userId,
        tokenHash: dto.tokenHash,
        expiresAt: dto.expiresAt,
      })
      .returning();
    return rows[0];
  }

  async consumeActive(tokenHash: string): Promise<EmailVerificationToken | null> {
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(emailVerificationTokens)
        .where(
          and(
            eq(emailVerificationTokens.tokenHash, tokenHash),
            isNull(emailVerificationTokens.usedAt),
            gt(emailVerificationTokens.expiresAt, new Date()),
          ),
        )
        .limit(1);

      const token = rows[0];
      if (!token) {
        return null;
      }

      const updated = await tx
        .update(emailVerificationTokens)
        .set({ usedAt: new Date() })
        .where(
          and(eq(emailVerificationTokens.id, token.id), isNull(emailVerificationTokens.usedAt)),
        )
        .returning();

      return updated[0] ?? null;
    });
  }

  async revokeActiveForUser(userId: string): Promise<void> {
    await this.db
      .update(emailVerificationTokens)
      .set({ usedAt: new Date() })
      .where(
        and(eq(emailVerificationTokens.userId, userId), isNull(emailVerificationTokens.usedAt)),
      );
  }
}
