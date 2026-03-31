import { Post } from '../entities/Post';
import { PublicUser } from '../entities/User';
import { PostQuote } from './PostQuote';
import { ReactionSummary } from './ReactionSummary';

export type PostWithMeta = Post & {
  author: PublicUser;
  quotes: PostQuote[];
  reactions: ReactionSummary;
  isSaved: boolean;
};
