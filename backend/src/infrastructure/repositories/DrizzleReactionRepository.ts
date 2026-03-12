import { and, count, eq, inArray } from 'drizzle-orm';
import { Db } from '../db';
import { postReactions } from '../db/schema';
import { IReactionRepository } from '../../domain/repositories/IReactionRepository';
import { Reaction, ReactionType } from '../../domain/entities/Reaction';
import { ReactionSummary } from '../../domain/types/ReactionSummary';

const reactionTypes = [
  ReactionType.LIKE,
  ReactionType.HEART,
  ReactionType.FIRE,
  ReactionType.THINKING,
  ReactionType.LAUGH,
];

const createEmptySummary = (): ReactionSummary => ({
  counts: reactionTypes.reduce<Record<ReactionType, number>>(
    (acc, type) => {
      acc[type] = 0;
      return acc;
    },
    {} as Record<ReactionType, number>,
  ),
  userReaction: null,
});

export class DrizzleReactionRepository implements IReactionRepository {
  constructor(private readonly db: Db) {}

  async findByPostAndUser(postId: string, userId: string): Promise<Reaction | null> {
    const rows = await this.db
      .select()
      .from(postReactions)
      .where(and(eq(postReactions.postId, postId), eq(postReactions.userId, userId)))
      .limit(1);
    return rows[0] ?? null;
  }

  async upsert(postId: string, userId: string, type: ReactionType): Promise<Reaction> {
    const rows = await this.db
      .insert(postReactions)
      .values({ postId, userId, type })
      .onConflictDoUpdate({
        target: [postReactions.postId, postReactions.userId],
        set: { type },
      })
      .returning();

    return rows[0];
  }

  async delete(postId: string, userId: string): Promise<void> {
    await this.db
      .delete(postReactions)
      .where(and(eq(postReactions.postId, postId), eq(postReactions.userId, userId)));
  }

  async getSummary(postId: string, userId?: string): Promise<ReactionSummary> {
    const map = await this.getSummaryMany([postId], userId);
    return map.get(postId) ?? createEmptySummary();
  }

  async getSummaryMany(postIds: string[], userId?: string): Promise<Map<string, ReactionSummary>> {
    if (postIds.length === 0) return new Map();

    const [countRows, userRows] = await Promise.all([
      this.db
        .select({ postId: postReactions.postId, type: postReactions.type, count: count() })
        .from(postReactions)
        .where(inArray(postReactions.postId, postIds))
        .groupBy(postReactions.postId, postReactions.type),
      userId
        ? this.db
            .select({ postId: postReactions.postId, type: postReactions.type })
            .from(postReactions)
            .where(and(inArray(postReactions.postId, postIds), eq(postReactions.userId, userId)))
        : Promise.resolve([]),
    ]);

    const summaryMap = new Map<string, ReactionSummary>();
    for (const postId of postIds) {
      const summary = createEmptySummary();
      summaryMap.set(postId, summary);
    }

    for (const row of countRows) {
      const summary = summaryMap.get(row.postId) ?? createEmptySummary();
      summary.counts[row.type] = Number(row.count ?? 0);
      summaryMap.set(row.postId, summary);
    }

    if (userRows.length > 0) {
      for (const row of userRows) {
        const summary = summaryMap.get(row.postId) ?? createEmptySummary();
        summary.userReaction = row.type;
        summaryMap.set(row.postId, summary);
      }
    }

    return summaryMap;
  }
}
