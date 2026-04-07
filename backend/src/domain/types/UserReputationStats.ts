import { ReactionType } from '../entities/Reaction.js';

export type UserReputationStats = {
  threadCount: number;
  postCount: number;
  reactionsReceived: number;
  karma: number;
  reactionBreakdown: Record<ReactionType, number>;
};
