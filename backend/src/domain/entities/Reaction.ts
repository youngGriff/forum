export enum ReactionType {
  LIKE = 'like',
  HEART = 'heart',
  FIRE = 'fire',
  THINKING = 'thinking',
  LAUGH = 'laugh',
}

export type Reaction = {
  id: string;
  postId: string;
  userId: string;
  type: ReactionType;
  createdAt: Date;
};
