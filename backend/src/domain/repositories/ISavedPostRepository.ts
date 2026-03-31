import { SavedPost } from '../types/SavedPost';

export interface ISavedPostRepository {
  save(userId: string, postId: string): Promise<void>;
  unsave(userId: string, postId: string): Promise<void>;
  findSavedPostIds(userId: string, postIds: string[]): Promise<string[]>;
  findSavedPosts(userId: string, limit: number): Promise<SavedPost[]>;
}
