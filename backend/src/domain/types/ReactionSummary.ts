import { ReactionType } from '../entities/Reaction';

export type ReactionSummary = {
  counts: Record<ReactionType, number>;
  userReaction: ReactionType | null;
};
