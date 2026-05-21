import { Reaction, ReactionType } from '../entities/Reaction';
import { ReactionSummary } from '../types/ReactionSummary';
import { UserReputationStats } from '../types/UserReputationStats';

export interface IReactionRepository {
  findByPostAndUser(postId: string, userId: string): Promise<Reaction | null>;
  upsert(postId: string, userId: string, type: ReactionType): Promise<Reaction>;
  delete(postId: string, userId: string): Promise<void>;
  getSummary(postId: string, userId?: string): Promise<ReactionSummary>;
  getSummaryMany(postIds: string[], userId?: string): Promise<Map<string, ReactionSummary>>;
  getReceivedStats(
    authorId: string,
  ): Promise<Pick<UserReputationStats, 'reactionsReceived' | 'karma' | 'reactionBreakdown'>>;
}
