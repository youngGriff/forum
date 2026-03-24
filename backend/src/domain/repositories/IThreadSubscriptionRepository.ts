import { SubscribedThread } from '../types/SubscribedThread';

export interface IThreadSubscriptionRepository {
  subscribe(userId: string, threadId: string): Promise<void>;
  unsubscribe(userId: string, threadId: string): Promise<void>;
  isSubscribed(userId: string, threadId: string): Promise<boolean>;
  findSubscribedThreads(userId: string, limit: number): Promise<SubscribedThread[]>;
}
