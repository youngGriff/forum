import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { Db } from '../db';
import { bans } from '../db/schema';
import { IBanRepository, CreateBanDTO } from '../../domain/repositories/IBanRepository';
import { Ban } from '../../domain/entities/Ban';
import { BannedError } from '../../domain/errors';

export class DrizzleBanRepository implements IBanRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateBanDTO): Promise<Ban> {
    const rows = await this.db
      .insert(bans)
      .values({
        userId: dto.userId,
        bannedBy: dto.bannedBy,
        reason: dto.reason,
        expiresAt: dto.expiresAt ?? null,
      })
      .returning();
    return rows[0];
  }

  async revoke(banId: string, revokedBy: string): Promise<void> {
    await this.db.update(bans).set({ revokedAt: new Date(), revokedBy }).where(eq(bans.id, banId));
  }

  async findActiveByUserId(userId: string): Promise<Ban | null> {
    const rows = await this.db
      .select()
      .from(bans)
      .where(
        and(
          eq(bans.userId, userId),
          isNull(bans.revokedAt),
          or(isNull(bans.expiresAt), gt(bans.expiresAt, new Date())),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async findByUserId(userId: string): Promise<Ban[]> {
    return this.db.select().from(bans).where(eq(bans.userId, userId));
  }

  async assertCanWrite(userId: string): Promise<void> {
    const activeBan = await this.findActiveByUserId(userId);
    if (activeBan) {
      throw new BannedError(activeBan.reason, activeBan.expiresAt ?? null);
    }
  }
}
