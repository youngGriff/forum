import { ReactionType } from '../entities/Reaction';

export type UserReputationStats = {
  threadCount: number;
  postCount: number;
  reactionsReceived: number;
  karma: number;
  reactionBreakdown: Record<ReactionType, number>;
};
