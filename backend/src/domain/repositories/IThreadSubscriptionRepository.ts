export interface IThreadSubscriptionRepository {
  subscribe(userId: string, threadId: string): Promise<void>;
  unsubscribe(userId: string, threadId: string): Promise<void>;
  isSubscribed(userId: string, threadId: string): Promise<boolean>;
}
